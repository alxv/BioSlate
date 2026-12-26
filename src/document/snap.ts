import type { CanvasNode, Rect } from "../types/bioslate";
import { columnSnapXs } from "./column-guides";
import { nodeBounds, unionRects } from "./geometry";

export function snapMovedNodes(nodes: CanvasNode[], ids: string[], threshold: number): CanvasNode[] {
  const moving = nodes.filter((node) => ids.includes(node.nodeId) && node.type !== "artboard" && node.type !== "pathway-connector");
  const movingBounds = unionRects(moving.map(nodeBounds));
  if (!movingBounds) {
    return nodes;
  }

  const targets = nodes.filter(
    (node) => !ids.includes(node.nodeId) && !node.hidden && node.type !== "pathway-connector",
  );
  const artboard = nodes.find((node) => node.type === "artboard");
  const guideXs = artboard?.type === "artboard" ? columnSnapXs(artboard) : [];
  const deltaX = nearestDelta(
    xEdges(movingBounds),
    [...targets.flatMap((node) => xEdges(nodeBounds(node))), ...guideXs],
    threshold,
  );
  const deltaY = nearestDelta(yEdges(movingBounds), targets.flatMap((node) => yEdges(nodeBounds(node))), threshold);

  if (deltaX === 0 && deltaY === 0) {
    return nodes;
  }

  return nodes.map((node) => {
    if (!ids.includes(node.nodeId) || node.locked) {
      return node;
    }
    if (node.type === "pathway-connector") {
      return {
        ...node,
        points: node.points.map((point) => ({ x: point.x + deltaX, y: point.y + deltaY })),
      };
    }
    return { ...node, x: node.x + deltaX, y: node.y + deltaY };
  });
}

function xEdges(rect: Rect): number[] {
  return [rect.x, rect.x + rect.width / 2, rect.x + rect.width];
}

function yEdges(rect: Rect): number[] {
  return [rect.y, rect.y + rect.height / 2, rect.y + rect.height];
}

function nearestDelta(moving: number[], targets: number[], threshold: number): number {
  let best = 0;
  let bestDistance = threshold + 1;

  for (const source of moving) {
    for (const target of targets) {
      const delta = target - source;
      const distance = Math.abs(delta);
      if (distance <= threshold && distance < bestDistance) {
        best = delta;
        bestDistance = distance;
      }
    }
  }

  return bestDistance <= threshold ? best : 0;
}
