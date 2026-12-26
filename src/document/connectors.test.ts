import { describe, expect, it } from "vitest";
import { createConnectorNode, createShapeNode } from "./factory";
import { connectorPath, reflowConnectors } from "./connectors";

describe("reflowConnectors", () => {
  it("moves attached endpoints when a connected shape moves", () => {
    const start = createShapeNode("rectangle", { x: 0, y: 0 }, { x: 40, y: 20 }, 1);
    const end = { ...createShapeNode("rectangle", { x: 120, y: 0 }, { x: 160, y: 20 }, 2), x: 160, y: 40 };
    const connector = {
      ...createConnectorNode({ x: 40, y: 10 }, { x: 120, y: 10 }, 3, start.nodeId, end.nodeId),
      startAnchor: "right" as const,
      endAnchor: "left" as const,
    };

    const reflowed = reflowConnectors([start, end, connector]);
    const next = reflowed.find((node) => node.nodeId === connector.nodeId);
    expect(next?.type).toBe("pathway-connector");
    if (next?.type === "pathway-connector") {
      expect(next.points[0]).toEqual({ x: 40, y: 10 });
      expect(next.points[1]).toEqual({ x: 160, y: 50 });
    }
  });

  it("keeps a dragged quadratic control offset after endpoints move", () => {
    const start = createShapeNode("rectangle", { x: 0, y: 0 }, { x: 40, y: 20 }, 1);
    const end = createShapeNode("rectangle", { x: 120, y: 0 }, { x: 160, y: 20 }, 2);
    const connector = {
      ...createConnectorNode({ x: 40, y: 10 }, { x: 120, y: 10 }, 3, start.nodeId, end.nodeId),
      startAnchor: "right" as const,
      endAnchor: "left" as const,
      route: "quadratic" as const,
      points: [
        { x: 40, y: 10 },
        { x: 80, y: 40 },
        { x: 120, y: 10 },
      ],
    };
    const movedEnd = { ...end, y: 40 };

    const reflowed = reflowConnectors([start, movedEnd, connector]);
    const next = reflowed.find((node) => node.nodeId === connector.nodeId);
    expect(next?.type).toBe("pathway-connector");
    if (next?.type === "pathway-connector") {
      expect(next.points[1].y).toBeGreaterThan(40);
    }
  });
});

describe("connectorPath", () => {
  it("builds an orthogonal elbow path", () => {
    const connector = {
      ...createConnectorNode({ x: 0, y: 0 }, { x: 40, y: 20 }, 1),
      route: "orthogonal" as const,
      points: [
        { x: 0, y: 0 },
        { x: 40, y: 20 },
      ],
    };
    expect(connectorPath(connector)).toBe("M 0 0 L 20 0 L 20 20 L 40 20");
  });
});
