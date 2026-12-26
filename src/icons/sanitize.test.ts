import { describe, expect, it } from "vitest";
import { applySvgColorOverrides, sanitizeSvgMarkup } from "./sanitize";

describe("sanitizeSvgMarkup", () => {
  it("strips script tags from SVG markup", () => {
    const dirty = `<svg viewBox="0 0 10 10"><script>alert(1)</script><rect width="10" height="10" fill="#000"/></svg>`;
    const clean = sanitizeSvgMarkup(dirty);
    expect(clean).not.toMatch(/<script/i);
    expect(clean).toContain("rect");
  });
});

describe("applySvgColorOverrides", () => {
  it("overrides fill without mutating none fills", () => {
    const svg = `<svg viewBox="0 0 10 10"><rect fill="#111"/><path fill="none" stroke="#111"/></svg>`;
    const next = applySvgColorOverrides(svg, "#0072B2", "#D55E00");
    expect(next).toContain('fill="#0072B2"');
    expect(next).toContain('fill="none"');
    expect(next).toContain('stroke="#D55E00"');
  });

  it("overrides inline style fills used by scientific SVGs", () => {
    const svg = `<svg viewBox="0 0 10 10"><path style="fill:#b1a6a3;stroke:#887b76"/></svg>`;
    const next = applySvgColorOverrides(svg, "#0072B2", "#1c1917");
    expect(next).toContain("fill:#0072B2");
    expect(next).toContain("stroke:#1c1917");
  });
});
