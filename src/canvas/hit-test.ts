import type { CanvasNode, Point } from "../types/bioslate";
import { connectorPath } from "../document/connectors";
import { parentGroup } from "../document/groups";
import { anchorPoint, distanceToSegment, nodeBounds, pointInNode, pointInRect } from "../document/geometry";

export function hitTestNode(nodes: CanvasNode[], point: Point): CanvasNode | null {
  const ordered = [...nodes]
    .filter((node) => !node.hidden && node.type !== "artboard")
    .sort((left, right) => right.zIndex - left.zIndex);

  for (const node of ordered) {
    if (node.type === "pathway-connector") {
      if (hitConnector(node, point)) {
        return node;
      }
      continue;
    }

    if (pointInNode(point, node)) {
      return parentGroup(nodes, node.nodeId) ?? node;
    }
  }

  return nodes.find((node) => node.type === "artboard" && pointInRect(point, nodeBounds(node))) ?? null;
}

export function findSnapTarget(
  nodes: CanvasNode[],
  point: Point,
  maxDistance: number,
): { node: CanvasNode; point: Point } | null {
  let best: { node: CanvasNode; point: Point; distance: number } | null = null;

  for (const node of nodes) {
    if (node.hidden || node.type === "artboard" || node.type === "pathway-connector" || node.type === "group") {
      continue;
    }
    const anchors = (["top", "bottom", "left", "right", "center"] as const).map((anchor) => anchorPoint(node, anchor));
    for (const anchor of anchors) {
      const distance = Math.hypot(anchor.x - point.x, anchor.y - point.y);
      if (distance <= maxDistance && (!best || distance < best.distance)) {
        best = { node, point: anchor, distance };
      }
    }
  }

  return best ? { node: best.node, point: best.point } : null;
}

function hitConnector(node: Extract<CanvasNode, { type: "pathway-connector" }>, point: Point): boolean {
  if (node.points.length < 2) {
    return false;
  }

  if (node.route === "quadratic" && node.points.length >= 3) {
    const samples = sampleQuadratic(node.points[0], node.points[1], node.points[node.points.length - 1], 16);
    return samples.some((sample, index) => {
      const next = samples[index + 1];
      return next ? distanceToSegment(point, sample, next) <= node.strokeWidth + 6 : false;
    });
  }

  if (node.route === "orthogonal") {
    const start = node.points[0];
    const end = node.points[node.points.length - 1];
    const elbowX = (start.x + end.x) / 2;
    const tolerance = node.strokeWidth + 6;
    return (
      distanceToSegment(point, start, { x: elbowX, y: start.y }) <= tolerance ||
      distanceToSegment(point, { x: elbowX, y: start.y }, { x: elbowX, y: end.y }) <= tolerance ||
      distanceToSegment(point, { x: elbowX, y: end.y }, end) <= tolerance
    );
  }

  return distanceToSegment(point, node.points[0], node.points[node.points.length - 1]) <= node.strokeWidth + 6;
}

function sampleQuadratic(start: Point, control: Point, end: Point, steps: number): Point[] {
  const samples: Point[] = [];
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const mt = 1 - t;
    samples.push({
      x: mt * mt * start.x + 2 * mt * t * control.x + t * t * end.x,
      y: mt * mt * start.y + 2 * mt * t * control.y + t * t * end.y,
    });
  }
  return samples;
}

export { connectorPath };
