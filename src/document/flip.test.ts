import { describe, expect, it } from "vitest";
import { boxTransform, canFlipNode } from "./flip";
import { createEmptyDocument, createTextNode } from "./factory";

describe("flip helpers", () => {
  it("allows flipping icons, images, text, and shapes", () => {
    const document = createEmptyDocument();
    const artboard = document.nodes[0];
    const text = createTextNode({ x: 10, y: 10 }, 2);
    expect(canFlipNode(artboard)).toBe(false);
    expect(canFlipNode(text)).toBe(true);
  });

  it("adds a centered scale when an object is flipped", () => {
    const text = createTextNode({ x: 20, y: 30 }, 2);
    text.width = 40;
    text.height = 20;
    text.flipX = true;
    expect(boxTransform(text)).toContain("scale(-1 1)");
  });
});
