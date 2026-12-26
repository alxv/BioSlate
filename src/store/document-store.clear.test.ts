import { beforeEach, describe, expect, it } from "vitest";
import { createBioIconNode, createEmptyDocument, createShapeNode } from "../document/factory";
import { useDocumentStore } from "./document-store";

const mitochondria = {
  id: "bioicons-mitochondria",
  name: "mitochondria",
  category: "Organelles" as const,
  tags: ["mito"],
  source: "Bioicons" as const,
  author: "jaiganesh",
  license: "CC0" as const,
  licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  svgPath: "/mito.svg",
  recolorable: true,
};

describe("clearArtboard", () => {
  beforeEach(() => {
    useDocumentStore.getState().replaceDocument(createEmptyDocument(), false);
  });

  it("removes every object and keeps the artboard", () => {
    const document = createEmptyDocument();
    const artboard = document.nodes[0];
    if (artboard.type !== "artboard") {
      throw new Error("Expected an artboard.");
    }
    document.nodes.push(
      createBioIconNode(mitochondria, { x: 220, y: 180 }, 1),
      createShapeNode("rectangle", { x: 40, y: 40 }, { x: 80, y: 70 }, 2),
    );
    useDocumentStore.getState().replaceDocument(document, false);

    useDocumentStore.getState().clearArtboard();
    const next = useDocumentStore.getState().document;
    expect(next.nodes).toHaveLength(1);
    expect(next.nodes[0]).toMatchObject({ type: "artboard", nodeId: artboard.nodeId, presetId: artboard.presetId });
    expect(useDocumentStore.getState().selectedIds).toEqual([]);
  });

  it("restores cleared objects with undo", () => {
    const document = createEmptyDocument();
    document.nodes.push(createBioIconNode(mitochondria, { x: 220, y: 180 }, 1));
    useDocumentStore.getState().replaceDocument(document, false);

    useDocumentStore.getState().clearArtboard();
    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().document.nodes.some((node) => node.type === "bio-icon")).toBe(true);
  });
});
