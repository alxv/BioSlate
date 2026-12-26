import type { CanvasNode, GroupNode } from "../types/bioslate";
import { unionRects, nodeBounds } from "./geometry";
import { createNodeId } from "./ids";

export function groupSelectedNodes(nodes: CanvasNode[], ids: string[], zIndex: number): CanvasNode[] {
  const children = nodes.filter(
    (node) => ids.includes(node.nodeId) && node.type !== "artboard" && node.type !== "pathway-connector",
  );
  if (children.length < 2) {
    return nodes;
  }

  const bounds = unionRects(children.map(nodeBounds));
  if (!bounds) {
    return nodes;
  }

  const group: GroupNode = {
    nodeId: createNodeId("group"),
    type: "group",
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    zIndex,
    name: "Group",
    childIds: children.map((child) => child.nodeId),
  };

  return [...nodes, group];
}

export function ungroupSelectedNodes(nodes: CanvasNode[], ids: string[]): CanvasNode[] {
  const groupIds = new Set(
    nodes.filter((node) => ids.includes(node.nodeId) && node.type === "group").map((node) => node.nodeId),
  );
  return nodes.filter((node) => !groupIds.has(node.nodeId));
}

export function expandGroupedIds(nodes: CanvasNode[], ids: string[]): string[] {
  const expanded = new Set(ids);
  for (const node of nodes) {
    if (node.type === "group" && ids.includes(node.nodeId)) {
      for (const childId of node.childIds) {
        expanded.add(childId);
      }
    }
  }
  return [...expanded];
}

export function parentGroup(nodes: CanvasNode[], nodeId: string): GroupNode | undefined {
  return nodes.find((node): node is GroupNode => node.type === "group" && node.childIds.includes(nodeId));
}

export function syncGroupBounds(nodes: CanvasNode[]): CanvasNode[] {
  const byId = new Map(nodes.map((node) => [node.nodeId, node]));
  return nodes.map((node) => {
    if (node.type !== "group") {
      return node;
    }
    const children = node.childIds
      .map((childId) => byId.get(childId))
      .filter((child): child is CanvasNode => Boolean(child));
    const bounds = unionRects(children.map(nodeBounds));
    if (!bounds) {
      return node;
    }
    if (node.x === bounds.x && node.y === bounds.y && node.width === bounds.width && node.height === bounds.height) {
      return node;
    }
    return { ...node, x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
  });
}
