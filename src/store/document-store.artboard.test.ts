import { beforeEach, describe, expect, it } from "vitest";
import { mmToPx } from "../document/constants";
import { createEmptyDocument } from "../document/factory";
import { useDocumentStore } from "./document-store";

describe("artboard size changes", () => {
  beforeEach(() => {
    useDocumentStore.getState().replaceDocument(createEmptyDocument(), false);
    useDocumentStore.setState({
      past: [],
      future: [],
      selectedIds: [],
    });
  });

  it("applies a journal preset and keeps the artboard node", () => {
    const store = useDocumentStore.getState();
    const artboardId = store.document.nodes[0]?.nodeId;
    store.applyArtboardPreset("cell-double");
    const artboard = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    expect(artboard).toMatchObject({
      nodeId: artboardId,
      presetId: "cell-double",
      name: "Cell Double Column",
    });
    expect(artboard?.width).toBeCloseTo(mmToPx(174));
  });

  it("keeps the current size when switching to custom", () => {
    const store = useDocumentStore.getState();
    store.applyArtboardPreset("nature-single");
    const before = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    store.applyArtboardPreset("custom");
    const after = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    expect(after).toMatchObject({ presetId: "custom", name: "Custom size" });
    expect(after?.width).toBeCloseTo(before?.width ?? 0);
    expect(after?.height).toBeCloseTo(before?.height ?? 0);
  });

  it("sets a custom millimetre size and records undo", () => {
    const store = useDocumentStore.getState();
    store.setArtboardSizeMm(140, 90);
    const artboard = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    expect(artboard).toMatchObject({ presetId: "custom", name: "Custom size" });
    expect(artboard?.width).toBeCloseTo(mmToPx(140));
    expect(artboard?.height).toBeCloseTo(mmToPx(90));

    useDocumentStore.getState().undo();
    const restored = useDocumentStore.getState().document.nodes.find((node) => node.type === "artboard");
    expect(restored?.presetId).toBe("nature-double");
  });
});
