import { describe, expect, it } from "vitest";
import { fittedTextWidth, layoutText, measureTextWidth, wrapText } from "./text-layout";

describe("wrapText", () => {
  it("keeps a short caption on one line", () => {
    expect(wrapText("Kinase", 180, 14, 400)).toEqual(["Kinase"]);
  });

  it("wraps a long caption to the text box width", () => {
    const lines = wrapText("Mitochondrion ATP production pathway label that is quite long", 180, 18, 700);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ")).toContain("Mitochondrion");
  });

  it("preserves explicit line breaks", () => {
    expect(wrapText("ATP\nNADH", 180, 14, 400)).toEqual(["ATP", "NADH"]);
  });
});

describe("layoutText", () => {
  it("grows the box height when wrapped lines need more room", () => {
    const layout = layoutText("Mitochondrion ATP production pathway label that is quite long", 180, 18, 700);
    expect(layout.lines.length).toBeGreaterThan(1);
    expect(layout.height).toBeGreaterThan(28);
  });

  it("uses the requested line height", () => {
    const compact = layoutText("ATP\nNADH", 180, 14, 400, { lineHeight: 1 });
    const loose = layoutText("ATP\nNADH", 180, 14, 400, { lineHeight: 2 });
    expect(loose.height).toBeGreaterThan(compact.height);
  });
});

describe("fittedTextWidth", () => {
  it("adds equal padding around the measured text", () => {
    const padding = 8;
    const measured = measureTextWidth("First Title", 85, 400, { fontFamily: "Arimo" });
    const width = fittedTextWidth("First Title", 85, 400, { fontFamily: "Arimo", padding });
    expect(width).toBeGreaterThanOrEqual(measured + padding * 2);
    expect(width).toBeLessThan(measured + padding * 2 + 2);
  });

  it("grows when the font size increases", () => {
    const small = fittedTextWidth("First Title", 14, 400, { padding: 8 });
    const large = fittedTextWidth("First Title", 85, 400, { padding: 8 });
    expect(large).toBeGreaterThan(small);
  });
});
