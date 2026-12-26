import { describe, expect, it } from "vitest";
import { createBioIconNode, createEmptyDocument } from "./factory";
import { computeMoveGuides } from "./move-guides";
import { pxToMm } from "./constants";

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

describe("move guides", () => {
  it("reports artboard X and Y distances for a moving object", () => {
    const document = createEmptyDocument();
    const artboard = document.nodes[0];
    if (artboard.type !== "artboard") {
      throw new Error("Expected an artboard.");
    }
    const icon = { ...createBioIconNode(mitochondria, { x: 200, y: 180 }, 1), x: artboard.x + 40, y: artboard.y + 24 };
    const guides = computeMoveGuides([artboard, icon], [icon.nodeId]);

    expect(guides.position?.label).toBe(`X ${pxToMm(40).toFixed(1)} mm   Y ${pxToMm(24).toFixed(1)} mm`);
    expect(guides.distances.some((guide) => guide.label.startsWith("X ") || guide.label.startsWith("Y "))).toBe(false);
  });

  it("draws a snap line when left edges align", () => {
    const document = createEmptyDocument();
    const artboard = document.nodes[0];
    const moving = { ...createBioIconNode(mitochondria, { x: 200, y: 180 }, 1), x: 160, y: 220 };
    const target = { ...createBioIconNode(mitochondria, { x: 200, y: 180 }, 2), x: 160, y: 80 };
    const guides = computeMoveGuides([artboard, moving, target], [moving.nodeId]);

    expect(guides.snapLines.some((line) => line.orientation === "vertical" && Math.abs(line.position - 160) < 0.01)).toBe(
      true,
    );
  });

  it("draws a snap line when an object aligns to a column guide", () => {
    const document = createEmptyDocument();
    const artboard = document.nodes[0];
    if (artboard.type !== "artboard") {
      throw new Error("Expected an artboard.");
    }
    const moving = { ...createBioIconNode(mitochondria, { x: 200, y: 180 }, 1), x: artboard.x, y: 180 };
    const guides = computeMoveGuides([artboard, moving], [moving.nodeId]);

    expect(guides.snapLines.some((line) => line.orientation === "vertical" && Math.abs(line.position - artboard.x) < 0.01)).toBe(
      true,
    );
  });

  it("measures the gap between neighboring objects", () => {
    const document = createEmptyDocument();
    const artboard = document.nodes[0];
    const left = { ...createBioIconNode(mitochondria, { x: 200, y: 180 }, 1), x: 120, y: 140, width: 40, height: 40 };
    const moving = { ...createBioIconNode(mitochondria, { x: 200, y: 180 }, 2), x: 190, y: 140, width: 40, height: 40 };
    const guides = computeMoveGuides([artboard, left, moving], [moving.nodeId]);

    expect(guides.distances.some((guide) => guide.label === `${pxToMm(30).toFixed(1)} mm`)).toBe(true);
  });
});
