import { useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent, type PointerEvent } from "react";
import type { BioIconMetadata, BioslateDocument, CanvasNode, PathwayConnectorNode, Point, ShapeNode } from "../types/bioslate";
import { MIN_DRAW_DISTANCE_PX, SNAP_DISTANCE_PX, WHEEL_ZOOM_IN_FACTOR, WHEEL_ZOOM_OUT_FACTOR } from "../document/constants";
import { fontStack } from "../document/fonts";
import { resolveTextStyle } from "../document/text-style";
import { nearestAnchor, nodesIntersectingRect } from "../document/geometry";
import { handlePoints, resizeBox, type ResizeHandle } from "../document/resize";
import { expandGroupedIds } from "../document/groups";
import { cloneDocument } from "../document/serialize";
import { isShapeKind, isStrokeShape } from "../document/shapes";
import { useDocumentStore } from "../store/document-store";
import { clientPoint, fitArtboardViewport, screenToWorld, zoomAtScreenPoint } from "./camera";
import { findSnapTarget, hitTestNode } from "./hit-test";
import { ColumnGuides } from "./ColumnGuides";
import { GridOverlay } from "./GridOverlay";
import { MoveGuides } from "./MoveGuides";
import { isImportableImage, readImportedImage } from "../document/image-import";
import { SceneNode } from "./SceneNode";
import { ShapeGraphic } from "./ShapeGraphic";
import { computeMoveGuides } from "../document/move-guides";

function isBoxNode(node: CanvasNode): node is Exclude<CanvasNode, { type: "pathway-connector" }> {
  return node.type !== "pathway-connector";
}

interface SvgCanvasProps {
  icons: BioIconMetadata[];
  showColumnGuides: boolean;
  showGrid: boolean;
}

type ShapeTool = ShapeNode["shape"];

type Interaction =
  | { kind: "pan"; start: Point; panX: number; panY: number }
  | { kind: "move"; start: Point; ids: string[] }
  | {
      kind: "resize";
      start: Point;
      nodeId: string;
      handle: ResizeHandle;
      origin: { x: number; y: number; width: number; height: number; rotation: number };
    }
  | { kind: "rotate"; nodeId: string; center: Point }
  | { kind: "marquee"; start: Point }
  | { kind: "connector"; start: Point; startNodeId?: string; startAnchor?: ReturnType<typeof nearestAnchor>["anchor"] }
  | { kind: "shape"; start: Point; shape: ShapeTool }
  | { kind: "control"; nodeId: string }
  | { kind: "connector-end"; nodeId: string; side: "start" | "end" };


export function SvgCanvas({ icons, showColumnGuides, showGrid }: SvgCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const documentState = useDocumentStore((state) => state.document);
  const selectedIds = useDocumentStore((state) => state.selectedIds);
  const tool = useDocumentStore((state) => state.tool);
  const setSelection = useDocumentStore((state) => state.setSelection);
  const setViewport = useDocumentStore((state) => state.setViewport);
  const dragNodes = useDocumentStore((state) => state.dragNodes);
  const updateNodes = useDocumentStore((state) => state.updateNodes);
  const updateNodesLive = useDocumentStore((state) => state.updateNodesLive);
  const commitLive = useDocumentStore((state) => state.commitLive);
  const insertIcon = useDocumentStore((state) => state.insertIcon);
  const insertImage = useDocumentStore((state) => state.insertImage);
  const insertText = useDocumentStore((state) => state.insertText);
  const insertShape = useDocumentStore((state) => state.insertShape);
  const insertConnector = useDocumentStore((state) => state.insertConnector);
  const [interaction, setInteraction] = useState<Interaction | null>(null);
  const [draft, setDraft] = useState<{ start: Point; end: Point } | null>(null);
  const [spaceDown, setSpaceDown] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const gestureSnapshot = useRef<BioslateDocument | null>(null);
  const dragOrigins = useRef<CanvasNode[] | null>(null);
  const dragStart = useRef<Point | null>(null);
  const pendingPointer = useRef<Point | null>(null);
  const pendingApply = useRef<((point: Point) => void) | null>(null);
  const moveFrame = useRef<number | null>(null);
  const hasFittedViewport = useRef(false);

  const iconMap = useMemo(() => new Map(icons.map((icon) => [icon.id, icon])), [icons]);
  const orderedNodes = useMemo(
    () => [...documentState.nodes].sort((left, right) => left.zIndex - right.zIndex),
    [documentState.nodes],
  );
  const selectedNode = documentState.nodes.find(
    (node): node is Exclude<CanvasNode, { type: "pathway-connector" }> =>
      selectedIds.includes(node.nodeId) && isBoxNode(node),
  );
  const selectedConnector = documentState.nodes.find(
    (node): node is PathwayConnectorNode => selectedIds.includes(node.nodeId) && node.type === "pathway-connector",
  );
  const editingText = documentState.nodes.find(
    (node): node is Extract<CanvasNode, { type: "text" }> => node.nodeId === editingTextId && node.type === "text",
  );
  const artboard = documentState.nodes.find((node) => node.type === "artboard");
  const artboardPresetId = artboard?.type === "artboard" ? artboard.presetId : null;

  useEffect(() => {
    hasFittedViewport.current = false;
  }, [artboardPresetId, artboard?.width, artboard?.height]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !artboard || hasFittedViewport.current) {
      return;
    }

    const fitArtboard = () => {
      if (hasFittedViewport.current) {
        return;
      }
      const rect = svg.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40) {
        return;
      }
      setViewport(fitArtboardViewport(artboard, { width: rect.width, height: rect.height }));
      hasFittedViewport.current = true;
    };

    fitArtboard();
    const observer = new ResizeObserver(fitArtboard);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [artboard, setViewport]);

  function worldFromEvent(event: PointerEvent<SVGSVGElement> | DragEvent<SVGSVGElement> | MouseEvent<SVGSVGElement>): Point {
    const svg = svgRef.current;
    if (!svg) {
      return { x: 0, y: 0 };
    }
    return screenToWorld(clientPoint(event, svg), documentState.viewport);
  }

  function snapDistance(): number {
    return SNAP_DISTANCE_PX / documentState.viewport.zoom;
  }

  function handlePointerDown(event: PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    event.preventDefault();
    svg.focus();
    svg.setPointerCapture(event.pointerId);
    const world = worldFromEvent(event);
    const panMode = tool === "hand" || spaceDown || event.button === 1;

    if (panMode) {
      setInteraction({
        kind: "pan",
        start: clientPoint(event, svg),
        panX: documentState.viewport.panX,
        panY: documentState.viewport.panY,
      });
      return;
    }

    if (tool === "text") {
      insertText(world);
      const createdId = useDocumentStore.getState().selectedIds[0];
      if (createdId) {
        setEditingTextId(createdId);
      }
      return;
    }

    if (tool === "connector") {
      const snap = findSnapTarget(documentState.nodes, world, snapDistance());
      const start = snap?.point ?? world;
      const startAnchor = snap ? nearestAnchor(snap.node, snap.point).anchor : undefined;
      setInteraction({ kind: "connector", start, startNodeId: snap?.node.nodeId, startAnchor });
      setDraft({ start, end: start });
      return;
    }

    if (isShapeKind(tool)) {
      setInteraction({ kind: "shape", start: world, shape: tool });
      setDraft({ start: world, end: world });
      return;
    }

    const handle = (event.target as SVGElement).dataset.handle;
    if (handle && selectedConnector) {
      gestureSnapshot.current = cloneDocument(documentState);
      if (handle === "control") {
        setInteraction({ kind: "control", nodeId: selectedConnector.nodeId });
        return;
      }
      if (handle === "connector-start" || handle === "connector-end") {
        setInteraction({
          kind: "connector-end",
          nodeId: selectedConnector.nodeId,
          side: handle === "connector-start" ? "start" : "end",
        });
        return;
      }
    }

    if (handle && selectedNode && selectedNode.type !== "artboard" && selectedNode.type !== "group") {
      gestureSnapshot.current = cloneDocument(documentState);
      if (handle === "rotate") {
        setInteraction({
          kind: "rotate",
          nodeId: selectedNode.nodeId,
          center: { x: selectedNode.x + selectedNode.width / 2, y: selectedNode.y + selectedNode.height / 2 },
        });
        return;
      }
      setInteraction({
        kind: "resize",
        start: world,
        nodeId: selectedNode.nodeId,
        handle: handle as ResizeHandle,
        origin: {
          x: selectedNode.x,
          y: selectedNode.y,
          width: selectedNode.width,
          height: selectedNode.height,
          rotation: selectedNode.rotation,
        },
      });
      return;
    }

    const hit = hitTestNode(documentState.nodes, world);
    if (!hit || hit.type === "artboard") {
      setSelection(hit?.type === "artboard" ? [hit.nodeId] : []);
      setEditingTextId(null);
      setInteraction({ kind: "marquee", start: world });
      setDraft({ start: world, end: world });
      return;
    }

    const nextSelection = event.shiftKey
      ? Array.from(new Set([...selectedIds, hit.nodeId]))
      : selectedIds.includes(hit.nodeId)
        ? selectedIds
        : [hit.nodeId];
    setSelection(nextSelection);
    if (hit.type !== "text") {
      setEditingTextId(null);
    }
    if (!hit.locked) {
      gestureSnapshot.current = cloneDocument(documentState);
      dragStart.current = world;
      dragOrigins.current = captureDragOrigins(documentState.nodes, nextSelection);
      setInteraction({ kind: "move", start: world, ids: nextSelection });
    }
  }

  function scheduleLivePointer(world: Point, apply: (point: Point) => void) {
    pendingPointer.current = world;
    pendingApply.current = apply;
    if (moveFrame.current !== null) {
      return;
    }
    moveFrame.current = window.requestAnimationFrame(() => {
      moveFrame.current = null;
      const point = pendingPointer.current;
      const applyPending = pendingApply.current;
      if (point && applyPending) {
        applyPending(point);
      }
    });
  }

  function flushLivePointer() {
    if (moveFrame.current !== null) {
      window.cancelAnimationFrame(moveFrame.current);
      moveFrame.current = null;
    }
    const point = pendingPointer.current;
    const applyPending = pendingApply.current;
    pendingPointer.current = null;
    pendingApply.current = null;
    if (point && applyPending) {
      applyPending(point);
    }
  }

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!interaction || !svgRef.current) {
      return;
    }

    if (interaction.kind === "pan") {
      const current = clientPoint(event, svgRef.current);
      setViewport({
        ...documentState.viewport,
        panX: interaction.panX + (current.x - interaction.start.x),
        panY: interaction.panY + (current.y - interaction.start.y),
      });
      return;
    }

    const world = worldFromEvent(event);

    if (interaction.kind === "move") {
      scheduleLivePointer(world, (point) => {
        if (!dragStart.current || !dragOrigins.current) {
          return;
        }
        dragNodes(dragOrigins.current, point.x - dragStart.current.x, point.y - dragStart.current.y);
      });
      return;
    }

    if (interaction.kind === "resize") {
      const resizing = documentState.nodes.find((node) => node.nodeId === interaction.nodeId);
      const lockAspect = shouldLockAspect(resizing, event.shiftKey);
      scheduleLivePointer(world, (point) => {
        updateNodesLive(
          [interaction.nodeId],
          resizeBox(interaction.origin, interaction.handle, interaction.start, point, lockAspect),
        );
      });
      return;
    }

    if (interaction.kind === "rotate" && selectedNode) {
      scheduleLivePointer(world, (point) => {
        const angle = (Math.atan2(point.y - interaction.center.y, point.x - interaction.center.x) * 180) / Math.PI + 90;
        updateNodesLive([interaction.nodeId], { rotation: angle });
      });
      return;
    }

    if (interaction.kind === "control" && selectedConnector) {
      scheduleLivePointer(world, (point) => {
        const start = selectedConnector.points[0];
        const end = selectedConnector.points[selectedConnector.points.length - 1];
        updateNodesLive([interaction.nodeId], { points: [start, point, end] });
      });
      return;
    }

    if (interaction.kind === "connector-end" && selectedConnector) {
      scheduleLivePointer(world, (point) => {
        const points = [...selectedConnector.points];
        if (interaction.side === "start") {
          points[0] = point;
          updateNodesLive([interaction.nodeId], { points, startNodeId: undefined, startAnchor: undefined });
        } else {
          points[points.length - 1] = point;
          updateNodesLive([interaction.nodeId], { points, endNodeId: undefined, endAnchor: undefined });
        }
      });
      return;
    }

    if (interaction.kind === "connector" || interaction.kind === "shape" || interaction.kind === "marquee") {
      setDraft({ start: interaction.start, end: world });
    }
  }

  function handlePointerUp(event: PointerEvent<SVGSVGElement>) {
    if (!interaction) {
      return;
    }
    const world = worldFromEvent(event);

    if (
      interaction.kind === "move" ||
      interaction.kind === "resize" ||
      interaction.kind === "rotate" ||
      interaction.kind === "control" ||
      interaction.kind === "connector-end"
    ) {
      flushLivePointer();
    }

    if (interaction.kind === "connector") {
      finishConnector(interaction, world);
    }

    if (interaction.kind === "shape") {
      finishShape(interaction, world);
    }

    if (interaction.kind === "marquee") {
      finishMarquee(interaction.start, world);
    }

    if (interaction.kind === "connector-end" && selectedConnector) {
      reattachConnectorEnd(selectedConnector, interaction.side, world);
    }

    if (
      (interaction.kind === "move" ||
        interaction.kind === "resize" ||
        interaction.kind === "rotate" ||
        interaction.kind === "control" ||
        interaction.kind === "connector-end") &&
      gestureSnapshot.current
    ) {
      commitLive(gestureSnapshot.current);
      gestureSnapshot.current = null;
    }

    dragOrigins.current = null;
    dragStart.current = null;
    setInteraction(null);
    setDraft(null);
  }

  function finishConnector(
    interactionState: Extract<Interaction, { kind: "connector" }>,
    world: Point,
  ) {
    const snap = findSnapTarget(documentState.nodes, world, snapDistance());
    const end = snap?.point ?? world;
    const length = Math.hypot(end.x - interactionState.start.x, end.y - interactionState.start.y);
    if (length < MIN_DRAW_DISTANCE_PX / documentState.viewport.zoom) {
      return;
    }
    const endAnchor = snap ? nearestAnchor(snap.node, snap.point).anchor : undefined;
    insertConnector(
      interactionState.start,
      end,
      interactionState.startNodeId,
      snap?.node.nodeId,
      interactionState.startAnchor,
      endAnchor,
    );
  }

  function finishShape(interactionState: Extract<Interaction, { kind: "shape" }>, world: Point) {
    const length = Math.hypot(world.x - interactionState.start.x, world.y - interactionState.start.y);
    if (length < MIN_DRAW_DISTANCE_PX / documentState.viewport.zoom) {
      insertShape(interactionState.shape, interactionState.start, interactionState.start);
      return;
    }
    insertShape(interactionState.shape, interactionState.start, world);
  }

  function finishMarquee(start: Point, end: Point) {
    const rect = {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(end.x - start.x),
      height: Math.abs(end.y - start.y),
    };
    const clickSlop = MIN_DRAW_DISTANCE_PX / documentState.viewport.zoom;
    if (rect.width < clickSlop && rect.height < clickSlop) {
      return;
    }
    setSelection(nodesIntersectingRect(documentState.nodes, rect).map((node) => node.nodeId));
  }

  function reattachConnectorEnd(connector: PathwayConnectorNode, side: "start" | "end", world: Point) {
    const snap = findSnapTarget(documentState.nodes, world, snapDistance());
    const point = snap?.point ?? world;
    const anchor = snap ? nearestAnchor(snap.node, snap.point).anchor : undefined;
    const points = [...connector.points];
    if (side === "start") {
      points[0] = point;
      updateNodesLive([connector.nodeId], {
        points,
        startNodeId: snap?.node.nodeId,
        startAnchor: anchor,
      });
      return;
    }
    points[points.length - 1] = point;
    updateNodesLive([connector.nodeId], {
      points,
      endNodeId: snap?.node.nodeId,
      endAnchor: anchor,
    });
  }

  function handleDoubleClick(event: MouseEvent<SVGSVGElement>) {
    const hit = hitTestNode(documentState.nodes, worldFromEvent(event));
    if (hit?.type === "text" && !hit.locked) {
      setSelection([hit.nodeId]);
      setEditingTextId(hit.nodeId);
    }
  }

  function handleWheel(event: React.WheelEvent<SVGSVGElement>) {
    event.preventDefault();
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    const cursor = clientPoint(event, svg);
    const factor = event.deltaY > 0 ? WHEEL_ZOOM_OUT_FACTOR : WHEEL_ZOOM_IN_FACTOR;
    setViewport(zoomAtScreenPoint(documentState.viewport, documentState.viewport.zoom * factor, cursor));
  }

  function handleDrop(event: DragEvent<SVGSVGElement>) {
    event.preventDefault();
    const iconId = event.dataTransfer.getData("application/bioslate-icon");
    const icon = icons.find((item) => item.id === iconId);
    if (icon) {
      insertIcon(icon, worldFromEvent(event));
      return;
    }
    const file = event.dataTransfer.files[0];
    if (!file || !isImportableImage(file)) {
      return;
    }
    const center = worldFromEvent(event);
    readImportedImage(file)
      .then((image) => insertImage(image, center))
      .catch((error: unknown) => {
        console.error(error);
      });
  }

  return (
    <svg
      ref={svgRef}
      data-testid="bioslate-canvas"
      className="bioslate-canvas h-full w-full touch-none select-none bg-[#e7e4dc]"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      onWheel={handleWheel}
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
      onKeyDown={(event) => {
        if (event.code === "Space") {
          setSpaceDown(true);
        }
      }}
      onKeyUp={(event) => {
        if (event.code === "Space") {
          setSpaceDown(false);
        }
      }}
      tabIndex={0}
    >
      <defs>
        <marker id="marker-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" />
        </marker>
        <marker id="marker-t-bar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M 9 1 L 9 9" stroke="context-stroke" strokeWidth="1.8" />
        </marker>
        <marker id="marker-circle" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <circle cx="5" cy="5" r="3.2" fill="context-stroke" />
        </marker>
      </defs>
      <g transform={`translate(${documentState.viewport.panX} ${documentState.viewport.panY}) scale(${documentState.viewport.zoom})`}>
        {orderedNodes.map((node) => (
          <SceneNode
            key={node.nodeId}
            node={node}
            icons={iconMap}
            selected={selectedIds.includes(node.nodeId)}
            editing={editingTextId === node.nodeId}
          />
        ))}
        {showGrid && artboard?.type === "artboard" ? <GridOverlay artboard={artboard} /> : null}
        {showColumnGuides && artboard?.type === "artboard" ? <ColumnGuides artboard={artboard} /> : null}
        {interaction?.kind === "move" ? (
          <MoveGuides guides={computeMoveGuides(documentState.nodes, interaction.ids)} zoom={documentState.viewport.zoom} />
        ) : null}
        {selectedNode && selectedNode.type !== "artboard" && selectedNode.type !== "group" ? (
          <SelectionHandles node={selectedNode} />
        ) : null}
        {selectedConnector ? <ConnectorHandles node={selectedConnector} /> : null}
        {editingText ? <InlineTextEditor node={editingText} onChange={(text) => updateNodes([editingText.nodeId], { text })} onDone={() => setEditingTextId(null)} /> : null}
        {draft && interaction?.kind === "connector" ? (
          <line
            x1={draft.start.x}
            y1={draft.start.y}
            x2={draft.end.x}
            y2={draft.end.y}
            stroke="#0f6e6b"
            strokeDasharray="4 3"
          />
        ) : null}
        {draft && interaction?.kind === "shape" ? <ShapeDraft draft={draft} shape={interaction.shape} /> : null}
        {draft && interaction?.kind === "marquee" ? (
          <rect
            x={Math.min(draft.start.x, draft.end.x)}
            y={Math.min(draft.start.y, draft.end.y)}
            width={Math.abs(draft.end.x - draft.start.x)}
            height={Math.abs(draft.end.y - draft.start.y)}
            fill="rgba(15,110,107,0.08)"
            stroke="#0f6e6b"
            strokeDasharray="4 3"
          />
        ) : null}
      </g>
    </svg>
  );
}

function InlineTextEditor({
  node,
  onChange,
  onDone,
}: {
  node: Extract<CanvasNode, { type: "text" }>;
  onChange: (text: string) => void;
  onDone: () => void;
}) {
  const style = resolveTextStyle(node);
  return (
    <foreignObject x={node.x} y={node.y} width={node.width} height={Math.max(node.height, 48)}>
      <textarea
        data-testid="inline-text-editor"
        value={node.text}
        autoFocus
        onChange={(event) => onChange(event.target.value)}
        onBlur={onDone}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onDone();
          }
        }}
        onPointerDown={(event) => event.stopPropagation()}
        style={{
          width: "100%",
          height: "100%",
          resize: "none",
          border: "1px solid #0f6e6b",
          padding: style.padding,
          boxSizing: "border-box",
          fontFamily: fontStack(style.fontFamily),
          fontSize: node.fontSize,
          fontWeight: node.fontWeight,
          fontStyle: style.fontStyle,
          textDecoration: style.underline ? "underline" : "none",
          textAlign: node.align,
          lineHeight: style.lineHeight,
          color: node.color,
          background: style.fill === "none" ? "rgba(255,255,255,0.92)" : style.fill,
          userSelect: "text",
        }}
      />
    </foreignObject>
  );
}

function shouldLockAspect(node: CanvasNode | undefined, shiftKey: boolean): boolean {
  if (shiftKey) {
    return true;
  }
  if (!node) {
    return false;
  }
  if (node.type === "bio-icon" || node.type === "image") {
    return node.lockAspect !== false;
  }
  if (node.type === "shape" || node.type === "text") {
    return Boolean(node.lockAspect);
  }
  return false;
}

function captureDragOrigins(nodes: CanvasNode[], ids: string[]): CanvasNode[] {
  const movingIds = new Set(expandGroupedIds(nodes, ids));
  return nodes.filter((node) => movingIds.has(node.nodeId)).map((node) => structuredClone(node));
}

function ShapeDraft({ draft, shape }: { draft: { start: Point; end: Point }; shape: ShapeTool }) {
  const x = Math.min(draft.start.x, draft.end.x);
  const y = Math.min(draft.start.y, draft.end.y);
  const width = Math.max(1, Math.abs(draft.end.x - draft.start.x));
  const height = Math.max(1, Math.abs(draft.end.y - draft.start.y));

  return (
    <g transform={`translate(${x} ${y})`}>
      <ShapeGraphic
        preview
        node={{
          shape,
          width,
          height,
          fill: isStrokeShape(shape) ? "none" : "rgba(15,110,107,0.08)",
          stroke: "#0f6e6b",
          strokeWidth: 1.5,
          flipX: draft.end.x < draft.start.x,
          flipY: draft.end.y < draft.start.y,
        }}
      />
    </g>
  );
}

function SelectionHandles({ node }: { node: Exclude<CanvasNode, { type: "pathway-connector" }> }) {
  const transform = `translate(${node.x} ${node.y}) rotate(${node.rotation} ${node.width / 2} ${node.height / 2})`;

  return (
    <g transform={transform}>
      {handlePoints(node).map((handle) => (
        <rect
          key={handle.id}
          data-handle={handle.id}
          x={handle.x - 5}
          y={handle.y - 5}
          width={10}
          height={10}
          fill="#ffffff"
          stroke="#0f6e6b"
        />
      ))}
      <circle data-handle="rotate" cx={node.width / 2} cy={-18} r={6} fill="#ffffff" stroke="#0f6e6b" />
    </g>
  );
}

function ConnectorHandles({ node }: { node: PathwayConnectorNode }) {
  const start = node.points[0];
  const end = node.points[node.points.length - 1];
  const control = node.route === "quadratic" ? node.points[1] : null;

  return (
    <g>
      <circle data-handle="connector-start" cx={start.x} cy={start.y} r={6} fill="#ffffff" stroke="#0f6e6b" />
      <circle data-handle="connector-end" cx={end.x} cy={end.y} r={6} fill="#ffffff" stroke="#0f6e6b" />
      {control ? <circle data-handle="control" cx={control.x} cy={control.y} r={6} fill="#dceceb" stroke="#0f6e6b" /> : null}
    </g>
  );
}
