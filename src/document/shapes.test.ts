import { describe, expect, it } from "vitest";
import { createShapeNode } from "./factory";
import { pointInNode } from "./geometry";
import { isStrokeShape, renderShapeMarkup, shapePolygon } from "./shapes";

describe("shape geometry", () => {
  it("builds a closed polygon for each filled polygon shape", () => {
    expect(shapePolygon("hexagon", 40, 30)?.length).toBe(6);
    expect(shapePolygon("star", 40, 40)?.length).toBe(10);
    expect(shapePolygon("right-arrow", 50, 24)?.length).toBe(7);
    expect(shapePolygon("rectangle", 40, 20)).toBeNull();
  });

  it("hits the body of a diamond and misses a corner of its bounding box", () => {
    const node = createShapeNode("diamond", { x: 10, y: 10 }, { x: 50, y: 50 }, 1);
    expect(pointInNode({ x: 30, y: 30 }, node)).toBe(true);
    expect(pointInNode({ x: 12, y: 12 }, node)).toBe(false);
  });

  it("treats arrows as stroke shapes", () => {
    expect(isStrokeShape("arrow")).toBe(true);
    expect(isStrokeShape("line")).toBe(true);
    expect(isStrokeShape("rectangle")).toBe(false);
  });

  it("exports a shape with no stroke", () => {
    const node = { ...createShapeNode("rectangle", { x: 0, y: 0 }, { x: 40, y: 20 }, 1), stroke: "none" };
    expect(renderShapeMarkup(node)).toContain('stroke="none"');
  });
});
