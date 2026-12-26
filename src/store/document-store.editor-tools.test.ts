import { beforeEach, describe, expect, it } from "vitest";
import { createEmptyDocument } from "../document/factory";
import { useDocumentStore } from "./document-store";

const sampleIcon = {
  id: "bioicons-mitochondria",
  name: "mitochondria",
  category: "Organelles" as const,
  tags: ["mito"],
  source: "Bioicons" as const,
  author: "jaiganesh",
  license: "CC0" as const,
  licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  svgPath: "/assets/icons/organelles/bioicons-mitochondria.svg",
  recolorable: true,
};

describe("editor tools", () => {
  beforeEach(() => {
    useDocumentStore.getState().replaceDocument(createEmptyDocument(), false);
  });

  it("flips and nudges a selected icon", () => {
    useDocumentStore.getState().insertIcon(sampleIcon, { x: 120, y: 90 });
    const inserted = useDocumentStore.getState().document.nodes.find((node) => node.type === "bio-icon");
    expect(inserted?.type).toBe("bio-icon");
    useDocumentStore.getState().flipSelected("x");
    useDocumentStore.getState().nudgeSelected(4, -2);
    const moved = useDocumentStore.getState().document.nodes.find((node) => node.type === "bio-icon");
    expect(moved).toMatchObject({ flipX: true, x: (inserted?.x ?? 0) + 4, y: (inserted?.y ?? 0) - 2 });
  });

  it("inserts an imported image and a panel label", () => {
    useDocumentStore.getState().insertImage(
      { name: "plot", src: "data:image/png;base64,abc", width: 80, height: 40 },
      { x: 100, y: 80 },
    );
    useDocumentStore.getState().insertPanelLabel("A");
    const nodes = useDocumentStore.getState().document.nodes;
    expect(nodes.some((node) => node.type === "image" && node.name === "plot")).toBe(true);
    expect(nodes.some((node) => node.type === "text" && node.text === "A")).toBe(true);
  });

  it("applies a starter template onto the artboard", () => {
    useDocumentStore.getState().applyTemplate("pathway-row");
    const nodes = useDocumentStore.getState().document.nodes;
    expect(nodes.some((node) => node.type === "text" && node.text === "Stimulus")).toBe(true);
    expect(nodes.filter((node) => node.type === "pathway-connector")).toHaveLength(2);
  });
});
