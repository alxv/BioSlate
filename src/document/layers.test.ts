import { describe, expect, it } from "vitest";
import { createEmptyDocument, createShapeNode, createTextNode } from "./factory";
import { moveLayer, visualLayerOrder } from "./layers";

function stackedDocument() {
  const document = createEmptyDocument();
  const rectangle = createShapeNode("rectangle", { x: 20, y: 20 }, { x: 80, y: 60 }, 1);
  const ellipse = createShapeNode("ellipse", { x: 40, y: 40 }, { x: 90, y: 90 }, 2);
  const label = createTextNode({ x: 30, y: 30 }, 3);
  document.nodes.push(rectangle, ellipse, label);
  return { document, rectangle, ellipse, label, artboard: document.nodes[0] };
}

describe("layer reorder", () => {
  it("moves a layer above another layer in the visual list", () => {
    const { document, rectangle, ellipse, label, artboard } = stackedDocument();
    const next = moveLayer(document.nodes, rectangle.nodeId, label.nodeId, "before");
    expect(visualLayerOrder(next).map((node) => node.nodeId)).toEqual([
      rectangle.nodeId,
      label.nodeId,
      ellipse.nodeId,
      artboard.nodeId,
    ]);
  });

  it("moves a layer below another layer in the visual list", () => {
    const { document, rectangle, ellipse, label, artboard } = stackedDocument();
    const next = moveLayer(document.nodes, label.nodeId, rectangle.nodeId, "after");
    expect(visualLayerOrder(next).map((node) => node.nodeId)).toEqual([
      ellipse.nodeId,
      rectangle.nodeId,
      label.nodeId,
      artboard.nodeId,
    ]);
  });

  it("keeps the artboard at the back of the stack", () => {
    const { document, label, artboard } = stackedDocument();
    const next = moveLayer(document.nodes, label.nodeId, artboard.nodeId, "after");
    const ordered = visualLayerOrder(next);
    expect(ordered.at(-1)?.nodeId).toBe(artboard.nodeId);
    expect(ordered.at(-2)?.nodeId).toBe(label.nodeId);
  });

  it("does not drag the artboard", () => {
    const { document, label, artboard } = stackedDocument();
    expect(moveLayer(document.nodes, artboard.nodeId, label.nodeId, "before")).toBe(document.nodes);
  });
});
