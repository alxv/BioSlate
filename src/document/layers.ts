import type { CanvasNode } from "../types/bioslate";

export type LayerDropPlacement = "before" | "after";

export function visualLayerOrder(nodes: CanvasNode[]): CanvasNode[] {
  return [...nodes].sort((left, right) => right.zIndex - left.zIndex);
}

export function moveLayer(
  nodes: CanvasNode[],
  draggedId: string,
  targetId: string,
  placement: LayerDropPlacement,
): CanvasNode[] {
  const dragged = nodes.find((node) => node.nodeId === draggedId);
  const target = nodes.find((node) => node.nodeId === targetId);
  if (!dragged || !target || dragged.nodeId === target.nodeId || dragged.type === "artboard") {
    return nodes;
  }

  const visual = visualLayerOrder(nodes).filter((node) => node.nodeId !== draggedId);
  const targetIndex = visual.findIndex((node) => node.nodeId === targetId);
  if (targetIndex < 0) {
    return nodes;
  }

  const artboardIndex = visual.findIndex((node) => node.type === "artboard");
  let insertIndex = placement === "after" ? targetIndex + 1 : targetIndex;
  if (target.type === "artboard") {
    insertIndex = artboardIndex < 0 ? visual.length : artboardIndex;
  } else if (artboardIndex >= 0 && insertIndex > artboardIndex) {
    insertIndex = artboardIndex;
  }

  visual.splice(insertIndex, 0, dragged);
  const zIndexById = new Map(visual.map((node, index) => [node.nodeId, visual.length - 1 - index]));
  return nodes.map((node) => ({ ...node, zIndex: zIndexById.get(node.nodeId) ?? node.zIndex }));
}
