import { describe, expect, it } from "vitest";
import { createArtboard } from "./factory";
import { mmToPx } from "./constants";
import { columnGuideLayout, columnSnapXs, hasColumnGuides } from "./column-guides";

describe("column guides", () => {
  it("marks a single-column artboard as one 89 mm band", () => {
    const artboard = createArtboard("nature-single");
    const layout = columnGuideLayout(artboard);
    expect(layout?.columns).toHaveLength(1);
    expect(layout?.gutter).toBeNull();
    expect(layout?.columns[0]?.width).toBeCloseTo(mmToPx(89));
  });

  it("splits a double-column artboard into two 89 mm columns and a 5 mm gutter", () => {
    const artboard = createArtboard("nature-double");
    const layout = columnGuideLayout(artboard);
    expect(layout?.columns).toHaveLength(2);
    expect(layout?.columns[0]?.width).toBeCloseTo(mmToPx(89));
    expect(layout?.gutter?.width).toBeCloseTo(mmToPx(5));
    expect(layout?.columns[1]?.x).toBeCloseTo(mmToPx(94));
    expect((layout?.columns[1]?.x ?? 0) + (layout?.columns[1]?.width ?? 0)).toBeCloseTo(artboard.width);
  });

  it("exposes inner column edges as snap targets", () => {
    const artboard = createArtboard("nature-double");
    const snaps = columnSnapXs(artboard);
    expect(snaps.some((value) => Math.abs(value - (artboard.x + mmToPx(89))) < 0.01)).toBe(true);
    expect(snaps.some((value) => Math.abs(value - (artboard.x + mmToPx(94))) < 0.01)).toBe(true);
  });

  it("skips column guides for non-journal presets", () => {
    expect(hasColumnGuides("slide-16-9")).toBe(false);
    expect(columnGuideLayout(createArtboard("cell-graphical-abstract"))).toBeNull();
  });
});
