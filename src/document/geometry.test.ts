import { describe, expect, it } from "vitest";
import { createShapeNode } from "./factory";
import { anchorPoint, nodesIntersectingRect, pointInNode } from "./geometry";

describe("pointInNode", () => {
  it("hits a rotated rectangle inside its rotated body", () => {
    const node = { ...createShapeNode("rectangle", { x: 0, y: 0 }, { x: 40, y: 20 }, 1), rotation: 90 };
    expect(pointInNode({ x: 20, y: 10 }, node)).toBe(true);
    expect(pointInNode({ x: 20, y: -8 }, node)).toBe(true);
    expect(pointInNode({ x: 50, y: 10 }, node)).toBe(false);
  });
});

describe("anchorPoint", () => {
  it("rotates the right anchor with the node", () => {
    const node = { ...createShapeNode("rectangle", { x: 0, y: 0 }, { x: 40, y: 20 }, 1), rotation: 90 };
    const right = anchorPoint(node, "right");
    expect(right.x).toBeCloseTo(20);
    expect(right.y).toBeCloseTo(30);
  });
});

describe("nodesIntersectingRect", () => {
  it("returns unlocked nodes inside a marquee", () => {
    const first = createShapeNode("rectangle", { x: 10, y: 10 }, { x: 40, y: 40 }, 1);
    const second = createShapeNode("ellipse", { x: 80, y: 80 }, { x: 110, y: 110 }, 2);
    const hits = nodesIntersectingRect([first, second], { x: 0, y: 0, width: 50, height: 50 });
    expect(hits.map((node) => node.nodeId)).toEqual([first.nodeId]);
  });
});
