import { beforeEach, describe, expect, it } from "vitest";
import { createEmptyDocument, createShapeNode, createTextNode } from "../document/factory";
import { visualLayerOrder } from "../document/layers";
import { useDocumentStore } from "./document-store";

describe("reorderLayer", () => {
  beforeEach(() => {
    useDocumentStore.getState().replaceDocument(createEmptyDocument(), false);
  });

  it("reorders layers and undoes the move", () => {
    const document = createEmptyDocument();
    const rectangle = createShapeNode("rectangle", { x: 20, y: 20 }, { x: 80, y: 60 }, 1);
    const label = createTextNode({ x: 30, y: 30 }, 2);
    document.nodes.push(rectangle, label);
    useDocumentStore.getState().replaceDocument(document, false);

    useDocumentStore.getState().reorderLayer(rectangle.nodeId, label.nodeId, "before");
    expect(visualLayerOrder(useDocumentStore.getState().document.nodes).map((node) => node.nodeId)).toEqual([
      rectangle.nodeId,
      label.nodeId,
      document.nodes[0]?.nodeId,
    ]);
    expect(useDocumentStore.getState().selectedIds).toEqual([rectangle.nodeId]);

    useDocumentStore.getState().undo();
    expect(visualLayerOrder(useDocumentStore.getState().document.nodes).map((node) => node.nodeId)).toEqual([
      label.nodeId,
      rectangle.nodeId,
      document.nodes[0]?.nodeId,
    ]);
  });
});
