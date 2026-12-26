import { beforeEach, describe, expect, it } from "vitest";
import { createBioIconNode, createEmptyDocument } from "../document/factory";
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

describe("dragNodes", () => {
  beforeEach(() => {
    useDocumentStore.getState().replaceDocument(createEmptyDocument(), false);
  });

  it("places a dragged icon from its origin plus the pointer delta", () => {
    const icon = createBioIconNode(mitochondria, { x: 220, y: 180 }, 1);
    const document = createEmptyDocument();
    document.nodes.push(icon);
    useDocumentStore.getState().replaceDocument(document, false);

    useDocumentStore.getState().dragNodes([icon], 24, -12);
    const moved = useDocumentStore.getState().document.nodes.find((node) => node.nodeId === icon.nodeId);
    expect(moved?.type).toBe("bio-icon");
    if (moved?.type === "bio-icon") {
      expect(moved.x).toBeCloseTo(icon.x + 24);
      expect(moved.y).toBeCloseTo(icon.y - 12);
    }
  });

  it("returns the icon to the pointer path after leaving a snap target", () => {
    const document = createEmptyDocument();
    const artboard = document.nodes[0];
    if (artboard.type !== "artboard") {
      throw new Error("Expected an artboard.");
    }
    const icon = { ...createBioIconNode(mitochondria, { x: 220, y: 180 }, 1), x: artboard.x + 40, y: artboard.y + 40 };
    document.nodes.push(icon);
    useDocumentStore.getState().replaceDocument(document, false);

    useDocumentStore.getState().dragNodes([icon], -36, 0);
    useDocumentStore.getState().dragNodes([icon], 10, 0);
    const moved = useDocumentStore.getState().document.nodes.find((node) => node.nodeId === icon.nodeId);
    expect(moved?.type).toBe("bio-icon");
    if (moved?.type === "bio-icon") {
      expect(moved.x).toBeCloseTo(icon.x + 10);
    }
  });
});
