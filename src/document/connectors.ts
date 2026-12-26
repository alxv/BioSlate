import type { CanvasNode, PathwayConnectorNode, Point } from "../types/bioslate";
import { anchorPoint, midpoint } from "./geometry";

export function connectorPath(node: PathwayConnectorNode): string {
  const [start, ...rest] = node.points;
  if (!start || rest.length === 0) {
    return "";
  }

  const end = node.points[node.points.length - 1];
  if (node.route === "quadratic" && node.points.length >= 3) {
    const control = node.points[1];
    return `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`;
  }

  if (node.route === "orthogonal") {
    const elbowX = (start.x + end.x) / 2;
    return `M ${start.x} ${start.y} L ${elbowX} ${start.y} L ${elbowX} ${end.y} L ${end.x} ${end.y}`;
  }

  return `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
}

export function reflowConnectors(nodes: CanvasNode[]): CanvasNode[] {
  const byId = new Map(nodes.map((node) => [node.nodeId, node]));

  return nodes.map((node) => {
    if (node.type !== "pathway-connector") {
      return node;
    }

    const previousStart = node.points[0] ?? { x: 0, y: 0 };
    const previousEnd = node.points[node.points.length - 1] ?? previousStart;
    const start = resolveEndpoint(node, "start", byId);
    const end = resolveEndpoint(node, "end", byId);
    const points = nextConnectorPoints(node, previousStart, previousEnd, start, end);
    if (samePoints(node.points, points)) {
      return node;
    }
    return { ...node, points };
  });
}

export function dashArray(style: PathwayConnectorNode["lineStyle"], strokeWidth: number): string | undefined {
  if (style === "dashed") {
    return `${strokeWidth * 3} ${strokeWidth * 2}`;
  }
  if (style === "dotted") {
    return `${strokeWidth} ${strokeWidth * 1.6}`;
  }
  return undefined;
}

function nextConnectorPoints(
  node: PathwayConnectorNode,
  previousStart: Point,
  previousEnd: Point,
  start: Point,
  end: Point,
): Point[] {
  if (node.route !== "quadratic") {
    return [start, end];
  }

  const previousControl = node.points[1] ?? midpoint(previousStart, previousEnd);
  const previousMid = midpoint(previousStart, previousEnd);
  const nextMid = midpoint(start, end);
  return [
    start,
    {
      x: nextMid.x + (previousControl.x - previousMid.x),
      y: nextMid.y + (previousControl.y - previousMid.y),
    },
    end,
  ];
}

function samePoints(left: Point[], right: Point[]): boolean {
  return (
    left.length === right.length &&
    left.every((point, index) => point.x === right[index]?.x && point.y === right[index]?.y)
  );
}

function resolveEndpoint(
  connector: PathwayConnectorNode,
  side: "start" | "end",
  byId: Map<string, CanvasNode>,
): Point {
  const nodeId = side === "start" ? connector.startNodeId : connector.endNodeId;
  const anchor = side === "start" ? connector.startAnchor : connector.endAnchor;
  const fallback = side === "start" ? connector.points[0] : connector.points[connector.points.length - 1];

  if (!nodeId || !anchor) {
    return fallback ?? { x: 0, y: 0 };
  }

  const target = byId.get(nodeId);
  if (!target) {
    return fallback ?? { x: 0, y: 0 };
  }

  return anchorPoint(target, anchor);
}
