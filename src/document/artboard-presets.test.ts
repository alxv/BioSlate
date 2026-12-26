import { describe, expect, it } from "vitest";
import { ARTBOARD_PRESETS, clampArtboardMm, getArtboardPreset, mmToPx } from "./constants";
import { createArtboard } from "./factory";
import { columnGuideLayout, hasColumnGuides } from "./column-guides";

describe("artboard presets", () => {
  it("includes journal, slide, print, and custom sizes", () => {
    const ids = ARTBOARD_PRESETS.map((preset) => preset.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "nature-single",
        "nature-one-half",
        "nature-double",
        "nature-full-page",
        "cell-single",
        "cell-one-half",
        "cell-double",
        "cell-graphical-abstract",
        "science-single",
        "science-one-half",
        "science-double",
        "slide-16-9",
        "slide-4-3",
        "a4-portrait",
        "a4-landscape",
        "custom",
      ]),
    );
  });

  it("sizes Nature 1.5-column and full-page artboards in millimetres", () => {
    expect(getArtboardPreset("nature-one-half").width).toBeCloseTo(mmToPx(120));
    expect(getArtboardPreset("nature-full-page").height).toBeCloseTo(mmToPx(247));
  });

  it("clamps custom millimetre sizes to a usable range", () => {
    expect(clampArtboardMm(4)).toBe(10);
    expect(clampArtboardMm(1200)).toBe(1000);
    expect(clampArtboardMm(Number.NaN)).toBe(10);
  });

  it("shows a 120 mm guide on a Nature 1.5-column artboard", () => {
    const artboard = createArtboard("nature-one-half");
    const layout = columnGuideLayout(artboard);
    expect(hasColumnGuides("nature-one-half")).toBe(true);
    expect(layout?.columns).toHaveLength(1);
    expect(layout?.columns[0]?.width).toBeCloseTo(mmToPx(120));
  });

  it("keeps double-column guides on a Nature full-page artboard", () => {
    const layout = columnGuideLayout(createArtboard("nature-full-page"));
    expect(layout?.columns).toHaveLength(2);
    expect(layout?.gutter?.width).toBeCloseTo(mmToPx(5));
  });
});
