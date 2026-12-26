import { describe, expect, it } from "vitest";
import { createEmptyDocument } from "./factory";
import { buildTemplateNodes } from "./templates";

describe("figure templates", () => {
  it("builds a two-panel layout with A and B labels", () => {
    const artboard = createEmptyDocument().nodes[0];
    if (artboard.type !== "artboard") {
      throw new Error("Expected an artboard.");
    }
    let zIndex = 2;
    const nodes = buildTemplateNodes("two-panel", artboard, () => {
      const current = zIndex;
      zIndex += 1;
      return current;
    });
    expect(nodes.some((node) => node.type === "text" && node.text === "A")).toBe(true);
    expect(nodes.some((node) => node.type === "text" && node.text === "B")).toBe(true);
    expect(nodes.filter((node) => node.type === "shape")).toHaveLength(2);
  });
});
