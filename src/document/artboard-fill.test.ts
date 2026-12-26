import { describe, expect, it } from "vitest";
import {
  artboardFillDefMarkup,
  artboardFillPaint,
  normalizeArtboardBackground,
} from "./artboard-fill";

describe("artboard fill", () => {
  it("keeps legacy hex backgrounds as solid fills", () => {
    expect(normalizeArtboardBackground("#F0E442")).toEqual({ type: "solid", color: "#f0e442" });
  });

  it("normalizes linear and radial gradients", () => {
    expect(normalizeArtboardBackground({ type: "linear", angle: 450, start: "#fff", end: "#56B4E9" })).toEqual({
      type: "linear",
      angle: 90,
      start: "#ffffff",
      end: "#56b4e9",
    });
    expect(normalizeArtboardBackground({ type: "radial", start: "#ffffff", end: "#dceceb" })).toEqual({
      type: "radial",
      start: "#ffffff",
      end: "#dceceb",
    });
  });

  it("paints gradients with an SVG fill reference", () => {
    const linear = normalizeArtboardBackground({ type: "linear", angle: 180, start: "#ffffff", end: "#d6eaf8" });
    expect(artboardFillPaint(linear, "artboard-background")).toBe("url(#artboard-background)");
    expect(artboardFillDefMarkup(linear)).toContain("<linearGradient");
    expect(artboardFillDefMarkup({ type: "solid", color: "#ffffff" })).toBe("");
  });
});
