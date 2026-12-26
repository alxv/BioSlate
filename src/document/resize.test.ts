import { describe, expect, it } from "vitest";
import { resizeBox } from "./resize";

describe("resizeBox", () => {
  it("keeps the original aspect ratio when lockAspect is on", () => {
    const origin = { x: 0, y: 0, width: 100, height: 50, rotation: 0 };
    const next = resizeBox(origin, "e", { x: 100, y: 25 }, { x: 140, y: 25 }, true);
    expect(next.width).toBe(140);
    expect(next.height).toBe(70);
  });
});
