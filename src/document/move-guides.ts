import type { ArtboardNode, CanvasNode, Rect } from "../types/bioslate";
import { columnSnapXs } from "./column-guides";
import { pxToMm } from "./constants";
import { nodeBounds, unionRects } from "./geometry";

const ALIGN_EPSILON_PX = 0.6;
const GUIDE_PAD_PX = 8;

export interface SnapGuideLine {
  orientation: "vertical" | "horizontal";
  position: number;
  start: number;
  end: number;
}

export interface DistanceGuide {
  orientation: "horizontal" | "vertical";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
}

export interface ArtboardPositionGuide {
  moving: Rect;
  artboard: Rect;
  label: string;
}

export interface MoveGuides {
  snapLines: SnapGuideLine[];
  distances: DistanceGuide[];
  position: ArtboardPositionGuide | null;
}

export function computeMoveGuides(nodes: CanvasNode[], movingIds: string[]): MoveGuides {
  const movingNodes = nodes.filter(
    (node) => movingIds.includes(node.nodeId) && node.type !== "artboard" && node.type !== "pathway-connector" && !node.hidden,
  );
  const movingBounds = unionRects(movingNodes.map(nodeBounds));
  const artboard = nodes.find((node) => node.type === "artboard");
  if (!movingBounds || !artboard || artboard.type !== "artboard") {
    return { snapLines: [], distances: [], position: null };
  }

  const targets = nodes.filter(
    (node) =>
      !movingIds.includes(node.nodeId) &&
      !node.hidden &&
      node.type !== "pathway-connector" &&
      node.type !== "group",
  );

  return {
    snapLines: dedupeSnapLines([...collectSnapLines(movingBounds, targets), ...collectColumnSnapLines(movingBounds, artboard)]),
    distances: neighborDistanceGuides(
      movingBounds,
      targets.filter((node) => node.type !== "artboard"),
    ),
    position: {
      moving: movingBounds,
      artboard,
      label: `X ${formatMm(movingBounds.x - artboard.x)}   Y ${formatMm(movingBounds.y - artboard.y)}`,
    },
  };
}

function collectSnapLines(moving: Rect, targets: CanvasNode[]): SnapGuideLine[] {
  const lines: SnapGuideLine[] = [];
  const movingXs = xEdges(moving);
  const movingYs = yEdges(moving);

  for (const target of targets) {
    const bounds = nodeBounds(target);
    for (const movingX of movingXs) {
      for (const targetX of xEdges(bounds)) {
        if (Math.abs(movingX - targetX) <= ALIGN_EPSILON_PX) {
          lines.push({
            orientation: "vertical",
            position: targetX,
            start: Math.min(moving.y, bounds.y) - GUIDE_PAD_PX,
            end: Math.max(moving.y + moving.height, bounds.y + bounds.height) + GUIDE_PAD_PX,
          });
        }
      }
    }
    for (const movingY of movingYs) {
      for (const targetY of yEdges(bounds)) {
        if (Math.abs(movingY - targetY) <= ALIGN_EPSILON_PX) {
          lines.push({
            orientation: "horizontal",
            position: targetY,
            start: Math.min(moving.x, bounds.x) - GUIDE_PAD_PX,
            end: Math.max(moving.x + moving.width, bounds.x + bounds.width) + GUIDE_PAD_PX,
          });
        }
      }
    }
  }

  return dedupeSnapLines(lines);
}

function collectColumnSnapLines(moving: Rect, artboard: ArtboardNode): SnapGuideLine[] {
  const lines: SnapGuideLine[] = [];
  for (const movingX of xEdges(moving)) {
    for (const guideX of columnSnapXs(artboard)) {
      if (Math.abs(movingX - guideX) <= ALIGN_EPSILON_PX) {
        lines.push({
          orientation: "vertical",
          position: guideX,
          start: Math.min(moving.y, artboard.y) - GUIDE_PAD_PX,
          end: Math.max(moving.y + moving.height, artboard.y + artboard.height) + GUIDE_PAD_PX,
        });
      }
    }
  }
  return dedupeSnapLines(lines);
}

function neighborDistanceGuides(moving: Rect, neighbors: CanvasNode[]): DistanceGuide[] {
  const guides: DistanceGuide[] = [];
  const left = nearestHorizontalNeighbor(moving, neighbors, "left");
  const right = nearestHorizontalNeighbor(moving, neighbors, "right");
  const above = nearestVerticalNeighbor(moving, neighbors, "above");
  const below = nearestVerticalNeighbor(moving, neighbors, "below");

  if (left) {
    const gap = moving.x - (left.x + left.width);
    if (gap > ALIGN_EPSILON_PX) {
      guides.push(horizontalDistance(left.x + left.width, moving.x, overlapMidY(moving, left), gap));
    }
  }
  if (right) {
    const gap = right.x - (moving.x + moving.width);
    if (gap > ALIGN_EPSILON_PX) {
      guides.push(horizontalDistance(moving.x + moving.width, right.x, overlapMidY(moving, right), gap));
    }
  }
  if (above) {
    const gap = moving.y - (above.y + above.height);
    if (gap > ALIGN_EPSILON_PX) {
      guides.push(verticalDistance(overlapMidX(moving, above), above.y + above.height, moving.y, gap));
    }
  }
  if (below) {
    const gap = below.y - (moving.y + moving.height);
    if (gap > ALIGN_EPSILON_PX) {
      guides.push(verticalDistance(overlapMidX(moving, below), moving.y + moving.height, below.y, gap));
    }
  }

  return guides;
}

function nearestHorizontalNeighbor(moving: Rect, neighbors: CanvasNode[], side: "left" | "right"): Rect | null {
  let best: Rect | null = null;
  let bestGap = Number.POSITIVE_INFINITY;
  for (const neighbor of neighbors) {
    const bounds = nodeBounds(neighbor);
    if (!rangesOverlap(moving.y, moving.y + moving.height, bounds.y, bounds.y + bounds.height)) {
      continue;
    }
    const gap = side === "left" ? moving.x - (bounds.x + bounds.width) : bounds.x - (moving.x + moving.width);
    if (gap >= -ALIGN_EPSILON_PX && gap < bestGap) {
      best = bounds;
      bestGap = gap;
    }
  }
  return best;
}

function nearestVerticalNeighbor(moving: Rect, neighbors: CanvasNode[], side: "above" | "below"): Rect | null {
  let best: Rect | null = null;
  let bestGap = Number.POSITIVE_INFINITY;
  for (const neighbor of neighbors) {
    const bounds = nodeBounds(neighbor);
    if (!rangesOverlap(moving.x, moving.x + moving.width, bounds.x, bounds.x + bounds.width)) {
      continue;
    }
    const gap = side === "above" ? moving.y - (bounds.y + bounds.height) : bounds.y - (moving.y + moving.height);
    if (gap >= -ALIGN_EPSILON_PX && gap < bestGap) {
      best = bounds;
      bestGap = gap;
    }
  }
  return best;
}

function horizontalDistance(x1: number, x2: number, y: number, distance: number): DistanceGuide {
  return { orientation: "horizontal", x1, y1: y, x2, y2: y, label: formatMm(distance) };
}

function verticalDistance(x: number, y1: number, y2: number, distance: number): DistanceGuide {
  return { orientation: "vertical", x1: x, y1, x2: x, y2, label: formatMm(distance) };
}

function formatMm(px: number): string {
  return `${pxToMm(Math.max(0, px)).toFixed(1)} mm`;
}

function xEdges(rect: Rect): number[] {
  return [rect.x, rect.x + rect.width / 2, rect.x + rect.width];
}

function yEdges(rect: Rect): number[] {
  return [rect.y, rect.y + rect.height / 2, rect.y + rect.height];
}

function rangesOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && endA > startB;
}

function overlapMidY(a: Rect, b: Rect): number {
  return (Math.max(a.y, b.y) + Math.min(a.y + a.height, b.y + b.height)) / 2;
}

function overlapMidX(a: Rect, b: Rect): number {
  return (Math.max(a.x, b.x) + Math.min(a.x + a.width, b.x + b.width)) / 2;
}

function dedupeSnapLines(lines: SnapGuideLine[]): SnapGuideLine[] {
  const merged = new Map<string, SnapGuideLine>();
  for (const line of lines) {
    const key = `${line.orientation}:${line.position.toFixed(2)}`;
    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, line);
      continue;
    }
    merged.set(key, {
      ...existing,
      start: Math.min(existing.start, line.start),
      end: Math.max(existing.end, line.end),
    });
  }
  return [...merged.values()];
}
