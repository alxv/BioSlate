import { describe, expect, it } from "vitest";
import { createBioIconNode, createEmptyDocument } from "./factory";
import { alignNodes, distributeNodes } from "./align";
import { mmToPx } from "./constants";
import { snapMovedNodes } from "./snap";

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

describe("alignNodes", () => {
  it("aligns selected icons to the left edge", () => {
    const document = createEmptyDocument();
    const first = createBioIconNode(mitochondria, { x: 120, y: 120 }, 1);
    const second = createBioIconNode(mitochondria, { x: 220, y: 180 }, 2);
    const aligned = alignNodes([document.nodes[0], first, second], [first.nodeId, second.nodeId], "left");
    const lefts = aligned.filter((node) => node.type === "bio-icon").map((node) => node.x);
    expect(lefts[0]).toBe(lefts[1]);
  });
});

describe("distributeNodes", () => {
  it("spaces three icons evenly on the horizontal axis", () => {
    const document = createEmptyDocument();
    const first = { ...createBioIconNode(mitochondria, { x: 100, y: 100 }, 1), x: 0 };
    const second = { ...createBioIconNode(mitochondria, { x: 100, y: 100 }, 2), x: 10 };
    const third = { ...createBioIconNode(mitochondria, { x: 100, y: 100 }, 3), x: 90 };
    const distributed = distributeNodes(
      [document.nodes[0], first, second, third],
      [first.nodeId, second.nodeId, third.nodeId],
      "horizontal",
    );
    const xs = distributed.filter((node) => node.type === "bio-icon").map((node) => node.x);
    expect(xs).toEqual([0, 45, 90]);
  });
});

describe("snapMovedNodes", () => {
  it("snaps a moved icon to the artboard left edge", () => {
    const document = createEmptyDocument();
    const artboard = document.nodes[0];
    const icon = { ...createBioIconNode(mitochondria, { x: 200, y: 200 }, 1), x: artboard.x + 3 };
    const snapped = snapMovedNodes([artboard, icon], [icon.nodeId], 8);
    const moved = snapped.find((node) => node.nodeId === icon.nodeId);
    expect(moved?.type).toBe("bio-icon");
    if (moved?.type === "bio-icon") {
      expect(moved.x).toBeCloseTo(artboard.x);
    }
  });

  it("snaps a moved icon to the double-column gutter edge", () => {
    const document = createEmptyDocument();
    const artboard = document.nodes[0];
    if (artboard.type !== "artboard") {
      throw new Error("Expected an artboard.");
    }
    const gutterLeft = artboard.x + mmToPx(89);
    const icon = { ...createBioIconNode(mitochondria, { x: 200, y: 200 }, 1), x: gutterLeft + 4 };
    const snapped = snapMovedNodes([artboard, icon], [icon.nodeId], 16);
    const moved = snapped.find((node) => node.nodeId === icon.nodeId);
    expect(moved?.type).toBe("bio-icon");
    if (moved?.type === "bio-icon") {
      expect(moved.x).toBeCloseTo(gutterLeft);
    }
  });

  it("does not snap a moved shape back to its attached connector", () => {
    const document = createEmptyDocument();
    const shape = { ...createBioIconNode(mitochondria, { x: 200, y: 200 }, 1), x: 120, y: 80 };
    const connector = {
      nodeId: "connector-1",
      type: "pathway-connector" as const,
      points: [
        { x: 40, y: 100 },
        { x: 120, y: 100 },
      ],
      lineStyle: "solid" as const,
      startMarker: "none" as const,
      endMarker: "arrow" as const,
      strokeColor: "#1c1917",
      strokeWidth: 2,
      route: "straight" as const,
      opacity: 1,
      locked: false,
      hidden: false,
      zIndex: 2,
      name: "Pathway connector",
      endNodeId: shape.nodeId,
      endAnchor: "left" as const,
    };
    const moved = { ...shape, x: 124 };
    const snapped = snapMovedNodes([document.nodes[0], moved, connector], [shape.nodeId], 8);
    const next = snapped.find((node) => node.nodeId === shape.nodeId);
    expect(next?.type).toBe("bio-icon");
    if (next?.type === "bio-icon") {
      expect(next.x).toBe(124);
    }
  });
});
