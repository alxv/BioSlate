import { describe, expect, it } from "vitest";
import { createEmptyDocument, createPanelLabelNode, createTextNode } from "./factory";
import { fittedTextWidth, layoutText, measureTextWidth } from "./text-layout";
import { parseProject, serializeProject } from "./serialize";
import { resolveTextStyle } from "./text-style";

describe("text box defaults", () => {
  it("creates a padded text box with no border", () => {
    const node = createTextNode({ x: 40, y: 40 }, 1);
    const style = resolveTextStyle(node);
    expect(style.fontFamily).toBe("Arimo");
    expect(style.padding).toBe(8);
    expect(style.borderWidth).toBe(0);
    expect(style.fill).toBe("none");
    expect(node.autoWidth).toBe(true);
    expect(node.width).toBeLessThan(180);
    expect(node.height).toBeGreaterThan(28);
  });

  it("fits a panel label to the letter with equal padding", () => {
    const node = createPanelLabelNode("A", { x: 24, y: 24 }, 1);
    const measured = measureTextWidth("A", 18, 700, { fontFamily: "Arimo" });
    expect(node.autoWidth).toBe(true);
    expect(node.width).toBe(fittedTextWidth("A", 18, 700, { fontFamily: "Arimo", fontStyle: "normal", padding: 8 }));
    expect(node.width).toBeGreaterThanOrEqual(measured + 16);
    expect(node.width).toBeLessThan(measured + 18);
  });

  it("fills missing text-box fields when loading an older project", () => {
    const document = createEmptyDocument();
    document.nodes.push({
      nodeId: "text-legacy",
      type: "text",
      x: 10,
      y: 10,
      width: 180,
      height: 28,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      zIndex: 1,
      name: "Label",
      text: "Legacy caption",
      fontSize: 14,
      fontWeight: 400,
      align: "left",
      color: "#1c1917",
    });

    const restored = parseProject(serializeProject(document));
    const text = restored.nodes.find((node) => node.nodeId === "text-legacy");
    expect(text?.type).toBe("text");
    if (text?.type === "text") {
      expect(text.fontFamily).toBe("Arimo");
      expect(text.borderWidth).toBe(0);
      expect(text.fill).toBe("none");
      expect(text.padding).toBe(4);
      expect(text.autoWidth).toBe(true);
      expect(text.width).toBeLessThan(180);
    }
  });
});

describe("text layout padding", () => {
  it("grows the box when padding increases", () => {
    const compact = layoutText("Kinase", 180, 14, 400, { padding: 4 });
    const roomy = layoutText("Kinase", 180, 14, 400, { padding: 12 });
    expect(roomy.height).toBeGreaterThan(compact.height);
  });
});
