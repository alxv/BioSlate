import { beforeEach, describe, expect, it } from "vitest";
import { createEmptyDocument, createShapeNode } from "../document/factory";
import { useDocumentStore } from "./document-store";

describe("layer lock", () => {
  beforeEach(() => {
    useDocumentStore.getState().replaceDocument(createEmptyDocument(), false);
  });

  it("locks and unlocks a layer even after it is locked", () => {
    const document = createEmptyDocument();
    const rectangle = createShapeNode("rectangle", { x: 20, y: 20 }, { x: 80, y: 60 }, 1);
    document.nodes.push(rectangle);
    useDocumentStore.getState().replaceDocument(document, false);

    useDocumentStore.getState().toggleNodeLocked(rectangle.nodeId);
    expect(useDocumentStore.getState().document.nodes.find((node) => node.nodeId === rectangle.nodeId)?.locked).toBe(
      true,
    );

    useDocumentStore.getState().updateNodes([rectangle.nodeId], { x: 40 });
    expect(useDocumentStore.getState().document.nodes.find((node) => node.nodeId === rectangle.nodeId)).toMatchObject({
      locked: true,
      x: 20,
    });

    useDocumentStore.getState().toggleNodeLocked(rectangle.nodeId);
    expect(useDocumentStore.getState().document.nodes.find((node) => node.nodeId === rectangle.nodeId)?.locked).toBe(
      false,
    );
  });

  it("keeps the artboard locked", () => {
    const artboard = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    expect(artboard?.locked).toBe(true);
    if (!artboard) {
      throw new Error("Expected an artboard.");
    }
    useDocumentStore.getState().toggleNodeLocked(artboard.nodeId);
    expect(useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard")?.locked).toBe(true);
  });
});
