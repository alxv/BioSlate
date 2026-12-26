import { beforeEach, describe, expect, it } from "vitest";
import { createEmptyDocument } from "../document/factory";
import { useDocumentStore } from "./document-store";

describe("artboard background", () => {
  beforeEach(() => {
    useDocumentStore.getState().replaceDocument(createEmptyDocument(), false);
  });

  it("updates the artboard color and undoes the change", () => {
    useDocumentStore.getState().setArtboardBackground("#F0E442");
    const artboard = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    expect(artboard).toMatchObject({ type: "artboard", background: { type: "solid", color: "#f0e442" } });

    useDocumentStore.getState().undo();
    const restored = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    expect(restored).toMatchObject({ type: "artboard", background: { type: "solid", color: "#ffffff" } });
  });

  it("applies a linear gradient fill", () => {
    useDocumentStore.getState().setArtboardFill({
      type: "linear",
      angle: 180,
      start: "#ffffff",
      end: "#d6eaf8",
    });
    const artboard = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    expect(artboard).toMatchObject({
      background: { type: "linear", angle: 180, start: "#ffffff", end: "#d6eaf8" },
    });
  });

  it("ignores invalid color values", () => {
    useDocumentStore.getState().setArtboardBackground("not-a-color");
    const artboard = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    expect(artboard).toMatchObject({ background: { type: "solid", color: "#ffffff" } });
    expect(useDocumentStore.getState().past).toHaveLength(0);
  });
});
