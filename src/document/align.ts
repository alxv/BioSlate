import type { CanvasNode } from "../types/bioslate";
import { nodeBounds } from "./geometry";

export type AlignEdge = "left" | "center" | "right" | "top" | "middle" | "bottom";
export type DistributeAxis = "horizontal" | "vertical";

export function alignNodes(nodes: CanvasNode[], ids: string[], edge: AlignEdge): CanvasNode[] {
  const targets = movableNodes(nodes, ids);
  if (targets.length < 2) {
    return nodes;
  }

  const bounds = targets.map(nodeBounds);
  const left = Math.min(...bounds.map((rect) => rect.x));
  const right = Math.max(...bounds.map((rect) => rect.x + rect.width));
  const top = Math.min(...bounds.map((rect) => rect.y));
  const bottom = Math.max(...bounds.map((rect) => rect.y + rect.height));
  const center = (left + right) / 2;
  const middle = (top + bottom) / 2;

  return nodes.map((node) => {
    if (!ids.includes(node.nodeId) || node.type === "artboard" || node.type === "pathway-connector" || node.locked) {
      return node;
    }

    if (edge === "left") {
      return { ...node, x: left };
    }
    if (edge === "right") {
      return { ...node, x: right - node.width };
    }
    if (edge === "center") {
      return { ...node, x: center - node.width / 2 };
    }
    if (edge === "top") {
      return { ...node, y: top };
    }
    if (edge === "bottom") {
      return { ...node, y: bottom - node.height };
    }
    return { ...node, y: middle - node.height / 2 };
  });
}

export function distributeNodes(nodes: CanvasNode[], ids: string[], axis: DistributeAxis): CanvasNode[] {
  const targets = movableNodes(nodes, ids);
  if (targets.length < 3) {
    return nodes;
  }

  const sorted = [...targets].sort((left, right) =>
    axis === "horizontal" ? left.x - right.x : left.y - right.y,
  );
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) {
    return nodes;
  }

  const start = axis === "horizontal" ? first.x : first.y;
  const end = axis === "horizontal" ? last.x : last.y;
  const step = (end - start) / (sorted.length - 1);
  const nextPosition = new Map(sorted.map((node, index) => [node.nodeId, start + step * index]));

  return nodes.map((node) => {
    const position = nextPosition.get(node.nodeId);
    if (position === undefined || node.type === "artboard" || node.type === "pathway-connector") {
      return node;
    }
    return axis === "horizontal" ? { ...node, x: position } : { ...node, y: position };
  });
}

function movableNodes(nodes: CanvasNode[], ids: string[]): Array<Exclude<CanvasNode, { type: "artboard" | "pathway-connector" }>> {
  return nodes.filter(
    (node): node is Exclude<CanvasNode, { type: "artboard" | "pathway-connector" }> =>
      ids.includes(node.nodeId) && node.type !== "artboard" && node.type !== "pathway-connector" && !node.locked,
  );
}
