import type { Point } from "../types/bioslate";
import { MIN_NODE_SIZE } from "./constants";
import { rotateDelta } from "./geometry";

export type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export interface BoxState {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export function resizeBox(
  origin: BoxState,
  handle: ResizeHandle,
  start: Point,
  current: Point,
  lockAspect = false,
): BoxState {
  const delta = rotateDelta(current.x - start.x, current.y - start.y, -origin.rotation);
  let { x, y, width, height } = origin;

  if (handle.includes("e")) {
    width = Math.max(MIN_NODE_SIZE, origin.width + delta.x);
  }
  if (handle.includes("s")) {
    height = Math.max(MIN_NODE_SIZE, origin.height + delta.y);
  }
  if (handle.includes("w")) {
    const nextWidth = Math.max(MIN_NODE_SIZE, origin.width - delta.x);
    x = origin.x + (origin.width - nextWidth);
    width = nextWidth;
  }
  if (handle.includes("n")) {
    const nextHeight = Math.max(MIN_NODE_SIZE, origin.height - delta.y);
    y = origin.y + (origin.height - nextHeight);
    height = nextHeight;
  }

  if (!lockAspect || origin.width <= 0 || origin.height <= 0) {
    return { x, y, width, height, rotation: origin.rotation };
  }

  const ratio = origin.width / origin.height;
  if (handle === "n" || handle === "s") {
    width = Math.max(MIN_NODE_SIZE, height * ratio);
    x = origin.x + (origin.width - width) / 2;
  } else if (handle === "e" || handle === "w") {
    height = Math.max(MIN_NODE_SIZE, width / ratio);
    y = origin.y + (origin.height - height) / 2;
  } else {
    const widthScale = width / origin.width;
    const heightScale = height / origin.height;
    if (Math.abs(widthScale - 1) >= Math.abs(heightScale - 1)) {
      height = Math.max(MIN_NODE_SIZE, width / ratio);
    } else {
      width = Math.max(MIN_NODE_SIZE, height * ratio);
    }
    if (handle.includes("w")) {
      x = origin.x + origin.width - width;
    }
    if (handle.includes("n")) {
      y = origin.y + origin.height - height;
    }
  }

  return { x, y, width, height, rotation: origin.rotation };
}

export function handlePoints(node: BoxState): Array<{ id: ResizeHandle; x: number; y: number }> {
  return [
    { id: "nw", x: 0, y: 0 },
    { id: "n", x: node.width / 2, y: 0 },
    { id: "ne", x: node.width, y: 0 },
    { id: "e", x: node.width, y: node.height / 2 },
    { id: "se", x: node.width, y: node.height },
    { id: "s", x: node.width / 2, y: node.height },
    { id: "sw", x: 0, y: node.height },
    { id: "w", x: 0, y: node.height / 2 },
  ];
}
