import type { BioIconNode, CanvasNode, ImageNode, ShapeNode, TextNode } from "../types/bioslate";

export type FlippableNode = BioIconNode | ImageNode | TextNode | ShapeNode;

export function canFlipNode(node: CanvasNode): node is FlippableNode {
  return node.type === "bio-icon" || node.type === "image" || node.type === "text" || node.type === "shape";
}

export function boxTransform(
  node: Extract<CanvasNode, { x: number; y: number; width: number; height: number; rotation: number }> & {
    flipX?: boolean;
    flipY?: boolean;
  },
  offsetX = 0,
  offsetY = 0,
): string {
  const x = node.x - offsetX;
  const y = node.y - offsetY;
  const cx = node.width / 2;
  const cy = node.height / 2;
  const scaleX = node.flipX ? -1 : 1;
  const scaleY = node.flipY ? -1 : 1;
  return `translate(${x} ${y}) rotate(${node.rotation} ${cx} ${cy}) translate(${cx} ${cy}) scale(${scaleX} ${scaleY}) translate(${-cx} ${-cy})`;
}
