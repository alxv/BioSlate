import type { CanvasNode, ConnectorAnchor, Point, Rect } from "../types/bioslate";
import { isStrokeShape, lineEnd, lineStart, shapePolygon } from "./shapes";

export { lineEnd, lineStart } from "./shapes";

export function nodeBounds(node: CanvasNode): Rect {
  if (node.type === "pathway-connector") {
    const xs = node.points.map((point) => point.x);
    const ys = node.points.map((point) => point.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    return {
      x: minX,
      y: minY,
      width: Math.max(...xs) - minX,
      height: Math.max(...ys) - minY,
    };
  }

  return { x: node.x, y: node.y, width: node.width, height: node.height };
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function pointInRect(point: Point, rect: Rect): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

export function unionRects(rects: Rect[]): Rect | null {
  if (rects.length === 0) {
    return null;
  }

  const minX = Math.min(...rects.map((rect) => rect.x));
  const minY = Math.min(...rects.map((rect) => rect.y));
  const maxX = Math.max(...rects.map((rect) => rect.x + rect.width));
  const maxY = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function nodeCenter(node: Exclude<CanvasNode, { type: "pathway-connector" }>): Point {
  return { x: node.x + node.width / 2, y: node.y + node.height / 2 };
}

export function rotatePoint(point: Point, center: Point, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return {
    x: center.x + dx * Math.cos(radians) - dy * Math.sin(radians),
    y: center.y + dx * Math.sin(radians) + dy * Math.cos(radians),
  };
}

export function unrotatePoint(point: Point, center: Point, degrees: number): Point {
  return rotatePoint(point, center, -degrees);
}

export function rotateDelta(dx: number, dy: number, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return {
    x: dx * Math.cos(radians) - dy * Math.sin(radians),
    y: dx * Math.sin(radians) + dy * Math.cos(radians),
  };
}

export function pointInNode(point: Point, node: CanvasNode): boolean {
  if (node.type === "pathway-connector") {
    return false;
  }

  const local = unrotatePoint(point, nodeCenter(node), node.rotation);
  if (node.type === "shape" && isStrokeShape(node.shape)) {
    return distanceToSegment({ x: local.x - node.x, y: local.y - node.y }, lineStart(node), lineEnd(node)) <= 6;
  }
  if (node.type === "shape") {
    const polygon = shapePolygon(node.shape, node.width, node.height, node.flipX, node.flipY);
    if (polygon) {
      return pointInPolygon({ x: local.x - node.x, y: local.y - node.y }, polygon);
    }
  }
  return pointInRect(local, nodeBounds(node));
}

export function nodesIntersectingRect(nodes: CanvasNode[], rect: Rect): CanvasNode[] {
  return nodes.filter((node) => {
    if (node.hidden || node.locked || node.type === "artboard") {
      return false;
    }
    return rectsIntersect(rect, nodeBounds(node));
  });
}

export function anchorPoint(node: CanvasNode, anchor: ConnectorAnchor): Point {
  const bounds = nodeBounds(node);
  const local = localAnchor(bounds, anchor);
  if (node.type === "pathway-connector") {
    return local;
  }
  return rotatePoint(local, nodeCenter(node), node.rotation);
}

export function nearestAnchor(node: CanvasNode, point: Point): { anchor: ConnectorAnchor; point: Point } {
  const anchors: ConnectorAnchor[] = ["top", "bottom", "left", "right", "center"];
  let best = { anchor: "center" as ConnectorAnchor, point: anchorPoint(node, "center") };
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const anchor of anchors) {
    const candidate = anchorPoint(node, anchor);
    const distance = Math.hypot(candidate.x - point.x, candidate.y - point.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { anchor, point: candidate };
    }
  }

  return best;
}

export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function distanceToSegment(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) {
    return Math.hypot(point.x - start.x, point.y - start.y);
  }

  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy));
}

export function trianglePoints(node: { width: number; height: number }): Point[] {
  return shapePolygon("triangle", node.width, node.height) ?? [];
}

export function pointInPolygon(point: Point, vertices: Point[]): boolean {
  let inside = false;
  for (let index = 0, previous = vertices.length - 1; index < vertices.length; previous = index, index += 1) {
    const current = vertices[index];
    const last = vertices[previous];
    const intersects =
      current.y > point.y !== last.y > point.y &&
      point.x < ((last.x - current.x) * (point.y - current.y)) / (last.y - current.y) + current.x;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

function localAnchor(bounds: Rect, anchor: ConnectorAnchor): Point {
  switch (anchor) {
    case "top":
      return { x: bounds.x + bounds.width / 2, y: bounds.y };
    case "bottom":
      return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height };
    case "left":
      return { x: bounds.x, y: bounds.y + bounds.height / 2 };
    case "right":
      return { x: bounds.x + bounds.width, y: bounds.y + bounds.height / 2 };
    case "center":
      return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  }
}
