import { create } from "zustand";
import type {
  ArtboardBackground,
  ArtboardPresetId,
  BioIconMetadata,
  BioslateDocument,
  CanvasNode,
  ConnectorAnchor,
  EditorTool,
  PathwayConnectorNode,
  Point,
  ShapeNode,
  TextNode,
  ViewportState,
} from "../types/bioslate";
import {
  HISTORY_LIMIT,
  SNAP_DISTANCE_PX,
  clampArtboardMm,
  getArtboardPreset,
  mmToPx,
  normalizeHexColor,
} from "../document/constants";
import { parseArtboardBackground, solidArtboardBackground } from "../document/artboard-fill";
import { alignNodes, distributeNodes, type AlignEdge, type DistributeAxis } from "../document/align";
import { canFlipNode } from "../document/flip";
import { reflowConnectors } from "../document/connectors";
import { expandGroupedIds, groupSelectedNodes, syncGroupBounds, ungroupSelectedNodes } from "../document/groups";
import { snapMovedNodes } from "../document/snap";
import { fittedTextWidth, isUnwrappedText, layoutText } from "../document/text-layout";
import { resolveTextStyle } from "../document/text-style";
import {
  createBioIconNode,
  createConnectorNode,
  createEmptyDocument,
  createImageNode,
  createPanelLabelNode,
  createShapeNode,
  createTextNode,
  withQuadraticRoute,
} from "../document/factory";
import { buildTemplateNodes } from "../document/templates";
import { loadRecentIconIds, rememberRecentIconId } from "../persist/icon-prefs";
import { moveLayer, type LayerDropPlacement } from "../document/layers";
import { cloneDocument, cloneDocumentForEdit } from "../document/serialize";

interface DocumentStore {
  document: BioslateDocument;
  selectedIds: string[];
  tool: EditorTool;
  past: BioslateDocument[];
  future: BioslateDocument[];
  clipboard: CanvasNode[];
  isReady: boolean;
  setReady: (isReady: boolean) => void;
  setTool: (tool: EditorTool) => void;
  setSelection: (ids: string[]) => void;
  setViewport: (viewport: ViewportState) => void;
  replaceDocument: (document: BioslateDocument, recordHistory?: boolean) => void;
  commit: (mutator: (document: BioslateDocument) => BioslateDocument) => void;
  applyLive: (mutator: (document: BioslateDocument) => BioslateDocument) => void;
  commitLive: (snapshot: BioslateDocument) => void;
  undo: () => void;
  redo: () => void;
  insertIcon: (icon: BioIconMetadata, center: Point) => void;
  insertImage: (image: { name: string; src: string; width: number; height: number }, center: Point) => void;
  insertText: (origin: Point) => void;
  insertPanelLabel: (label: string) => void;
  applyTemplate: (templateId: string) => void;
  insertShape: (shape: ShapeNode["shape"], origin: Point, size: Point) => void;
  insertConnector: (
    start: Point,
    end: Point,
    startNodeId?: string,
    endNodeId?: string,
    startAnchor?: ConnectorAnchor,
    endAnchor?: ConnectorAnchor,
  ) => void;
  updateNodes: (ids: string[], patch: Partial<CanvasNode>) => void;
  updateNodesLive: (ids: string[], patch: Partial<CanvasNode>) => void;
  toggleNodeLocked: (id: string) => void;
  toggleNodeHidden: (id: string) => void;
  moveNodes: (ids: string[], dx: number, dy: number) => void;
  dragNodes: (origins: CanvasNode[], dx: number, dy: number) => void;
  nudgeSelected: (dx: number, dy: number) => void;
  flipSelected: (axis: "x" | "y") => void;
  deleteSelected: () => void;
  clearArtboard: () => void;
  duplicateSelected: () => void;
  copySelected: () => void;
  pasteClipboard: () => void;
  alignSelected: (edge: AlignEdge) => void;
  distributeSelected: (axis: DistributeAxis) => void;
  reorderSelected: (direction: "forward" | "backward") => void;
  reorderLayer: (draggedId: string, targetId: string, placement: LayerDropPlacement) => void;
  groupSelected: () => void;
  ungroupSelected: () => void;
  applyArtboardPreset: (presetId: ArtboardPresetId) => void;
  setArtboardSizeMm: (widthMm: number, heightMm: number) => void;
  setArtboardBackground: (background: string) => void;
  setArtboardFill: (background: ArtboardBackground) => void;
  nextZIndex: () => number;
}

function withHistory(
  state: DocumentStore,
  nextDocument: BioslateDocument,
): Pick<DocumentStore, "document" | "past" | "future"> {
  return {
    document: nextDocument,
    past: [...state.past, cloneDocument(state.document)].slice(-HISTORY_LIMIT),
    future: [],
  };
}

export const useDocumentStore = create<DocumentStore>((set, get) => ({
  document: createEmptyDocument(),
  selectedIds: [],
  tool: "select",
  past: [],
  future: [],
  clipboard: [],
  isReady: false,
  setReady: (isReady) => set({ isReady }),
  setTool: (tool) => set({ tool }),
  setSelection: (selectedIds) => set({ selectedIds }),
  setViewport: (viewport) =>
    set((state) => ({
      document: { ...state.document, viewport },
    })),
  replaceDocument: (document, recordHistory = true) =>
    set((state) =>
      recordHistory
        ? { ...withHistory(state, document), selectedIds: [] }
        : { document, selectedIds: [], past: [], future: [] },
    ),
  commit: (mutator) =>
    set((state) => {
      const next = mutator(cloneDocument(state.document));
      next.nodes = syncGroupBounds(reflowConnectors(next.nodes));
      return withHistory(state, next);
    }),
  applyLive: (mutator) =>
    set((state) => {
      const next = mutator(cloneDocumentForEdit(state.document));
      next.nodes = syncGroupBounds(reflowConnectors(next.nodes));
      return { document: next };
    }),
  commitLive: (snapshot) =>
    set((state) => ({
      past: [...state.past, cloneDocument(snapshot)].slice(-HISTORY_LIMIT),
      future: [],
    })),
  undo: () =>
    set((state) => {
      const previous = state.past[state.past.length - 1];
      if (!previous) {
        return state;
      }
      return {
        document: previous,
        past: state.past.slice(0, -1),
        future: [cloneDocument(state.document), ...state.future],
        selectedIds: [],
      };
    }),
  redo: () =>
    set((state) => {
      const next = state.future[0];
      if (!next) {
        return state;
      }
      return {
        document: next,
        past: [...state.past, cloneDocument(state.document)],
        future: state.future.slice(1),
        selectedIds: [],
      };
    }),
  insertIcon: (icon, center) =>
    get().commit((document) => {
      const node = createBioIconNode(icon, center, get().nextZIndex());
      document.nodes.push(node);
      try {
        rememberRecentIconId(loadRecentIconIds(), icon.id);
      } catch (error) {
        console.error("Unable to remember the recent icon", error);
      }
      set({ selectedIds: [node.nodeId] });
      return document;
    }),
  insertImage: (image, center) =>
    get().commit((document) => {
      const node = createImageNode(image, center, get().nextZIndex());
      document.nodes.push(node);
      set({ selectedIds: [node.nodeId] });
      return document;
    }),
  insertText: (origin) =>
    get().commit((document) => {
      const node = createTextNode(origin, get().nextZIndex());
      document.nodes.push(node);
      set({ selectedIds: [node.nodeId], tool: "select" });
      return document;
    }),
  insertPanelLabel: (label) =>
    get().commit((document) => {
      const artboard = document.nodes.find((node) => node.type === "artboard");
      const panelLabels = document.nodes.filter(
        (node): node is Extract<CanvasNode, { type: "text" }> => node.type === "text" && node.name.startsWith("Panel "),
      );
      const origin = artboard
        ? {
            x: artboard.x + artboard.width - 52 - panelLabels.length * 40,
            y: artboard.y + 12,
          }
        : { x: 24 + panelLabels.length * 40, y: 24 };
      const node = createPanelLabelNode(label, origin, get().nextZIndex());
      document.nodes.push(node);
      set({ selectedIds: [node.nodeId], tool: "select" });
      return document;
    }),
  applyTemplate: (templateId) =>
    get().commit((document) => {
      const artboard = document.nodes.find((node) => node.type === "artboard");
      if (!artboard || artboard.type !== "artboard") {
        return document;
      }
      let zIndex = get().nextZIndex();
      const nodes = buildTemplateNodes(templateId, artboard, () => {
        const current = zIndex;
        zIndex += 1;
        return current;
      });
      document.nodes.push(...nodes);
      set({ selectedIds: nodes.map((node) => node.nodeId), tool: "select" });
      return document;
    }),
  insertShape: (shape, origin, size) =>
    get().commit((document) => {
      const node = createShapeNode(shape, origin, size, get().nextZIndex());
      document.nodes.push(node);
      set({ selectedIds: [node.nodeId], tool: "select" });
      return document;
    }),
  insertConnector: (start, end, startNodeId, endNodeId, startAnchor, endAnchor) =>
    get().commit((document) => {
      const node = createConnectorNode(start, end, get().nextZIndex(), startNodeId, endNodeId);
      node.startAnchor = startAnchor;
      node.endAnchor = endAnchor;
      document.nodes.push(node);
      set({ selectedIds: [node.nodeId], tool: "select" });
      return document;
    }),
  updateNodes: (ids, patch) =>
    get().commit((document) => applyNodePatch(document, ids, patch)),
  updateNodesLive: (ids, patch) =>
    get().applyLive((document) => applyNodePatch(document, ids, patch)),
  toggleNodeLocked: (id) =>
    get().commit((document) => {
      document.nodes = document.nodes.map((node) => {
        if (node.nodeId !== id || node.type === "artboard") {
          return node;
        }
        return { ...node, locked: !node.locked };
      });
      return document;
    }),
  toggleNodeHidden: (id) =>
    get().commit((document) => {
      document.nodes = document.nodes.map((node) =>
        node.nodeId === id ? { ...node, hidden: !node.hidden } : node,
      );
      return document;
    }),
  moveNodes: (ids, dx, dy) =>
    get().applyLive((document) => translateNodes(document, expandGroupedIds(document.nodes, ids), dx, dy)),
  dragNodes: (origins, dx, dy) =>
    get().applyLive((document) => {
      const originById = new Map(origins.map((node) => [node.nodeId, node]));
      document.nodes = document.nodes.map((node) => placeNodeFromOrigin(node, originById.get(node.nodeId), dx, dy));
      document.nodes = snapMovedNodes(
        document.nodes,
        origins.map((node) => node.nodeId),
        SNAP_DISTANCE_PX / document.viewport.zoom,
      );
      return document;
    }),
  nudgeSelected: (dx, dy) =>
    get().commit((document) => {
      const movingIds = expandGroupedIds(document.nodes, get().selectedIds);
      document.nodes = document.nodes.map((node) => {
        if (!movingIds.includes(node.nodeId) || node.locked || node.type === "artboard") {
          return node;
        }
        return offsetNode(node, dx, dy);
      });
      return document;
    }),
  flipSelected: (axis) =>
    get().commit((document) => {
      const selected = new Set(get().selectedIds);
      document.nodes = document.nodes.map((node) => {
        if (!selected.has(node.nodeId) || node.locked || !canFlipNode(node)) {
          return node;
        }
        if (axis === "x") {
          return { ...node, flipX: !node.flipX };
        }
        return { ...node, flipY: !node.flipY };
      });
      return document;
    }),
  deleteSelected: () =>
    get().commit((document) => {
      const selected = new Set(expandGroupedIds(document.nodes, get().selectedIds));
      document.nodes = document.nodes.filter(
        (node) => node.type === "artboard" || !selected.has(node.nodeId),
      );
      document.nodes = document.nodes.map((node) => {
        if (node.type !== "group") {
          return node;
        }
        return { ...node, childIds: node.childIds.filter((childId) => !selected.has(childId)) };
      });
      document.nodes = document.nodes.filter((node) => node.type !== "group" || node.childIds.length > 0);
      document.nodes = document.nodes.map((node) => {
        if (node.type !== "pathway-connector") {
          return node;
        }
        return {
          ...node,
          startNodeId: node.startNodeId && selected.has(node.startNodeId) ? undefined : node.startNodeId,
          endNodeId: node.endNodeId && selected.has(node.endNodeId) ? undefined : node.endNodeId,
        };
      });
      set({ selectedIds: [] });
      return document;
    }),
  clearArtboard: () =>
    get().commit((document) => {
      document.nodes = document.nodes.filter((node) => node.type === "artboard");
      set({ selectedIds: [] });
      return document;
    }),
  copySelected: () => {
    const selected = get().document.nodes.filter(
      (node) => get().selectedIds.includes(node.nodeId) && node.type !== "artboard",
    );
    set({ clipboard: structuredClone(selected) });
  },
  pasteClipboard: () =>
    get().commit((document) => {
      const copies = cloneNodesForPaste(get().clipboard, get().nextZIndex);
      document.nodes.push(...copies);
      set({ selectedIds: copies.map((node) => node.nodeId) });
      return document;
    }),
  alignSelected: (edge) =>
    get().commit((document) => {
      document.nodes = alignNodes(document.nodes, get().selectedIds, edge);
      return document;
    }),
  distributeSelected: (axis) =>
    get().commit((document) => {
      document.nodes = distributeNodes(document.nodes, get().selectedIds, axis);
      return document;
    }),
  duplicateSelected: () =>
    get().commit((document) => {
      const selected = document.nodes.filter((node) => get().selectedIds.includes(node.nodeId));
      const copies = selected
        .filter((node) => node.type !== "artboard")
        .map((node) => {
          const copy = structuredClone(node);
          copy.nodeId = `${node.type}-${crypto.randomUUID()}`;
          if (copy.type === "pathway-connector") {
            copy.points = copy.points.map((point) => ({ x: point.x + 16, y: point.y + 16 }));
          } else {
            copy.x += 16;
            copy.y += 16;
          }
          copy.zIndex = get().nextZIndex();
          return copy;
        });
      document.nodes.push(...copies);
      set({ selectedIds: copies.map((node) => node.nodeId) });
      return document;
    }),
  reorderSelected: (direction) =>
    get().commit((document) => {
      const selectedId = get().selectedIds[0];
      const ordered = document.nodes
        .filter((node) => node.type !== "artboard")
        .sort((left, right) => left.zIndex - right.zIndex);
      const index = ordered.findIndex((node) => node.nodeId === selectedId);
      const swapIndex = direction === "forward" ? index + 1 : index - 1;
      const current = ordered[index];
      const swap = ordered[swapIndex];
      if (!current || !swap) {
        return document;
      }
      document.nodes = document.nodes.map((node) => {
        if (node.nodeId === current.nodeId) {
          return { ...node, zIndex: swap.zIndex };
        }
        if (node.nodeId === swap.nodeId) {
          return { ...node, zIndex: current.zIndex };
        }
        return node;
      });
      return document;
    }),
  reorderLayer: (draggedId, targetId, placement) => {
    const current = get().document;
    if (moveLayer(current.nodes, draggedId, targetId, placement) === current.nodes) {
      return;
    }
    get().commit((document) => {
      document.nodes = moveLayer(document.nodes, draggedId, targetId, placement);
      set({ selectedIds: [draggedId] });
      return document;
    });
  },
  groupSelected: () =>
    get().commit((document) => {
      document.nodes = groupSelectedNodes(document.nodes, get().selectedIds, get().nextZIndex());
      const group = document.nodes[document.nodes.length - 1];
      if (group?.type === "group") {
        set({ selectedIds: [group.nodeId] });
      }
      return document;
    }),
  ungroupSelected: () =>
    get().commit((document) => {
      const selectedGroups = document.nodes.filter(
        (node) => get().selectedIds.includes(node.nodeId) && node.type === "group",
      );
      document.nodes = ungroupSelectedNodes(document.nodes, get().selectedIds);
      set({ selectedIds: selectedGroups.flatMap((node) => (node.type === "group" ? node.childIds : [])) });
      return document;
    }),
  applyArtboardPreset: (presetId) =>
    get().commit((document) => {
      const preset = getArtboardPreset(presetId);
      document.nodes = document.nodes.map((node) => {
        if (node.type !== "artboard") {
          return node;
        }
        if (presetId === "custom") {
          return {
            ...node,
            name: preset.label,
            presetId,
          };
        }
        return {
          ...node,
          width: preset.width,
          height: preset.height,
          name: preset.label,
          presetId,
        };
      });
      return document;
    }),
  setArtboardSizeMm: (widthMm, heightMm) =>
    get().commit((document) => {
      const width = mmToPx(clampArtboardMm(widthMm));
      const height = mmToPx(clampArtboardMm(heightMm));
      document.nodes = document.nodes.map((node) => {
        if (node.type !== "artboard") {
          return node;
        }
        return {
          ...node,
          width,
          height,
          name: "Custom size",
          presetId: "custom",
        };
      });
      return document;
    }),
  setArtboardBackground: (background) => {
    const nextBackground = normalizeHexColor(background);
    if (!nextBackground) {
      return;
    }
    get().setArtboardFill(solidArtboardBackground(nextBackground));
  },
  setArtboardFill: (background) => {
    const nextFill = parseArtboardBackground(background);
    if (!nextFill) {
      return;
    }
    get().commit((document) => {
      document.nodes = document.nodes.map((node) =>
        node.type === "artboard" ? { ...node, background: nextFill } : node,
      );
      return document;
    });
  },
  nextZIndex: () => Math.max(0, ...get().document.nodes.map((node) => node.zIndex)) + 1,
}));

function cloneNodesForPaste(nodes: CanvasNode[], nextZIndex: () => number): CanvasNode[] {
  const idMap = new Map<string, string>();
  const copies = nodes.map((node) => {
    const copy = structuredClone(node);
    const nextId = `${node.type}-${crypto.randomUUID()}`;
    idMap.set(node.nodeId, nextId);
    copy.nodeId = nextId;
    copy.zIndex = nextZIndex();
    if (copy.type === "pathway-connector") {
      copy.points = copy.points.map((point) => ({ x: point.x + 16, y: point.y + 16 }));
    } else {
      copy.x += 16;
      copy.y += 16;
    }
    return copy;
  });

  return copies.map((copy) => {
    if (copy.type !== "pathway-connector") {
      return copy;
    }
    return {
      ...copy,
      startNodeId: copy.startNodeId ? idMap.get(copy.startNodeId) ?? copy.startNodeId : undefined,
      endNodeId: copy.endNodeId ? idMap.get(copy.endNodeId) ?? copy.endNodeId : undefined,
    };
  });
}

function translateNodes(
  document: BioslateDocument,
  movingIds: string[],
  dx: number,
  dy: number,
): BioslateDocument {
  document.nodes = document.nodes.map((node) => {
    if (!movingIds.includes(node.nodeId) || node.locked) {
      return node;
    }
    return offsetNode(node, dx, dy);
  });
  document.nodes = snapMovedNodes(document.nodes, movingIds, SNAP_DISTANCE_PX / document.viewport.zoom);
  return document;
}

function placeNodeFromOrigin(
  node: CanvasNode,
  origin: CanvasNode | undefined,
  dx: number,
  dy: number,
): CanvasNode {
  if (!origin || node.locked) {
    return node;
  }
  return offsetNode(origin, dx, dy);
}

function offsetNode(node: CanvasNode, dx: number, dy: number): CanvasNode {
  if (node.type === "pathway-connector") {
    return {
      ...node,
      points: node.points.map((point) => ({ x: point.x + dx, y: point.y + dy })),
    };
  }
  return { ...node, x: node.x + dx, y: node.y + dy };
}

function applyNodePatch(
  document: BioslateDocument,
  ids: string[],
  patch: Partial<CanvasNode>,
): BioslateDocument {
  document.nodes = document.nodes.map((node) => {
    if (!ids.includes(node.nodeId) || node.locked) {
      return node;
    }
    const next = { ...node, ...patch, nodeId: node.nodeId, type: node.type } as CanvasNode;
    if (next.type === "text") {
      return layoutTextNode(node.type === "text" ? node : next, next, patch as Partial<TextNode>);
    }
    if (next.type === "pathway-connector" && (patch as Partial<PathwayConnectorNode>).route === "quadratic") {
      return withQuadraticRoute(next);
    }
    if (
      next.type === "pathway-connector" &&
      ((patch as Partial<PathwayConnectorNode>).route === "straight" ||
        (patch as Partial<PathwayConnectorNode>).route === "orthogonal")
    ) {
      const start = next.points[0];
      const end = next.points[next.points.length - 1];
      return { ...next, points: [start, end] };
    }
    return next;
  });
  return document;
}

function layoutTextNode(previous: TextNode, next: TextNode, patch: Partial<TextNode>): TextNode {
  const style = resolveTextStyle(next);
  const options = {
    fontFamily: style.fontFamily,
    fontStyle: style.fontStyle,
    padding: style.padding,
    lineHeight: style.lineHeight,
  };
  const autoWidth = nextAutoWidth(previous, next, patch, options);
  const width = autoWidth
    ? fittedTextWidth(next.text, next.fontSize, next.fontWeight, options)
    : next.width;
  const layout = layoutText(next.text, width, next.fontSize, next.fontWeight, options);
  const shouldRename =
    patch.text !== undefined && (previous.name === "Label" || previous.name === previous.text);
  const metricsChanged =
    patch.text !== undefined ||
    patch.width !== undefined ||
    patch.fontSize !== undefined ||
    patch.fontWeight !== undefined ||
    patch.fontFamily !== undefined ||
    patch.fontStyle !== undefined ||
    patch.padding !== undefined ||
    patch.lineHeight !== undefined ||
    patch.align !== undefined;
  const fittedHeight = autoWidth && patch.height === undefined ? layout.height : Math.max(next.height, layout.height);
  return {
    ...next,
    autoWidth,
    width,
    height: metricsChanged ? fittedHeight : next.height,
    name: shouldRename ? next.text.slice(0, 40) || "Label" : next.name,
  };
}

function nextAutoWidth(
  previous: TextNode,
  next: TextNode,
  patch: Partial<TextNode>,
  options: { fontFamily: TextNode["fontFamily"]; fontStyle: "normal" | "italic"; padding: number; lineHeight: number },
): boolean {
  if (patch.width !== undefined || next.align !== "left") {
    return false;
  }
  if (patch.align === "left" || patch.autoWidth === true) {
    return true;
  }
  if (patch.autoWidth === false || next.autoWidth === false) {
    return false;
  }
  if (next.autoWidth === true) {
    return true;
  }
  return isUnwrappedText(previous.text, previous.width, previous.fontSize, previous.fontWeight, options);
}

export { clampZoom } from "../document/constants";
