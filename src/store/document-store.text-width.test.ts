import { beforeEach, describe, expect, it } from "vitest";
import { createEmptyDocument, createTextNode } from "../document/factory";
import { fittedTextWidth } from "../document/text-layout";
import { useDocumentStore } from "./document-store";

describe("text box width", () => {
  beforeEach(() => {
    useDocumentStore.getState().replaceDocument(createEmptyDocument(), false);
  });

  it("grows an auto-width text box when the font size increases", () => {
    const label = createTextNode({ x: 40, y: 40 }, 1);
    const document = createEmptyDocument();
    document.nodes.push(label);
    useDocumentStore.getState().replaceDocument(document, false);

    const startWidth = label.width;
    useDocumentStore.getState().updateNodes([label.nodeId], { text: "First Title", fontSize: 85 });
    const updated = useDocumentStore.getState().document.nodes.find((node) => node.nodeId === label.nodeId);

    expect(updated?.type).toBe("text");
    if (updated?.type === "text") {
      expect(updated.autoWidth).toBe(true);
      expect(updated.width).toBeGreaterThan(startWidth);
      expect(updated.width).toBe(
        fittedTextWidth("First Title", 85, 400, { fontFamily: "Arimo", fontStyle: "normal", padding: 8 }),
      );
    }
  });

  it("keeps a manually resized text box at the chosen width", () => {
    const label = createTextNode({ x: 40, y: 40 }, 1);
    const document = createEmptyDocument();
    document.nodes.push(label);
    useDocumentStore.getState().replaceDocument(document, false);

    useDocumentStore.getState().updateNodes([label.nodeId], { width: 240 });
    useDocumentStore.getState().updateNodes([label.nodeId], { text: "First Title" });
    const updated = useDocumentStore.getState().document.nodes.find((node) => node.nodeId === label.nodeId);

    expect(updated?.type).toBe("text");
    if (updated?.type === "text") {
      expect(updated.autoWidth).toBe(false);
      expect(updated.width).toBe(240);
    }
  });
});
