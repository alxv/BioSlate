import type { Point, ShapeKind, ShapeNode } from "../types/bioslate";

export const SHAPE_KINDS: ShapeKind[] = [
  "line",
  "arrow",
  "rectangle",
  "rounded-rectangle",
  "ellipse",
  "triangle",
  "diamond",
  "pentagon",
  "hexagon",
  "star",
  "plus",
  "parallelogram",
  "right-arrow",
];

export const SHAPE_GROUPS: Array<{ label: string; shapes: ShapeKind[] }> = [
  { label: "Lines", shapes: ["line", "arrow"] },
  { label: "Rectangles", shapes: ["rectangle", "rounded-rectangle"] },
  {
    label: "Basic shapes",
    shapes: ["ellipse", "triangle", "diamond", "pentagon", "hexagon", "star", "plus", "parallelogram", "right-arrow"],
  },
];

const SHAPE_LABELS: Record<ShapeKind, string> = {
  line: "Line",
  arrow: "Arrow",
  rectangle: "Rectangle",
  "rounded-rectangle": "Rounded rectangle",
  ellipse: "Ellipse",
  triangle: "Triangle",
  diamond: "Diamond",
  pentagon: "Pentagon",
  hexagon: "Hexagon",
  star: "Star",
  plus: "Plus",
  parallelogram: "Parallelogram",
  "right-arrow": "Block arrow",
};

export function isShapeKind(value: string): value is ShapeKind {
  return SHAPE_KINDS.includes(value as ShapeKind);
}

export function isStrokeShape(shape: ShapeKind): boolean {
  return shape === "line" || shape === "arrow";
}

export function shapeLabel(shape: ShapeKind): string {
  return SHAPE_LABELS[shape];
}

export function roundedRectRadius(width: number, height: number): number {
  return Math.min(width, height) * 0.18;
}

export function shapePolygon(
  shape: ShapeKind,
  width: number,
  height: number,
  flipX = false,
  flipY = false,
): Point[] | null {
  const points = localPolygon(shape, width, height);
  if (!points) {
    return null;
  }
  return points.map((point) => ({
    x: flipX ? width - point.x : point.x,
    y: flipY ? height - point.y : point.y,
  }));
}

export function polygonAttribute(points: Point[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(" ");
}

export function renderShapeMarkup(node: ShapeNode): string {
  if (node.shape === "ellipse") {
    return `<ellipse cx="${node.width / 2}" cy="${node.height / 2}" rx="${node.width / 2}" ry="${node.height / 2}" fill="${node.fill}" stroke="${node.stroke}" stroke-width="${node.strokeWidth}" />`;
  }
  if (isStrokeShape(node.shape)) {
    const start = lineStart(node);
    const end = lineEnd(node);
    const marker = node.shape === "arrow" ? ` marker-end="url(#marker-arrow)"` : "";
    return `<line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" stroke="${node.stroke}" stroke-width="${node.strokeWidth}" stroke-linecap="round"${marker} />`;
  }
  const polygon = shapePolygon(node.shape, node.width, node.height, node.flipX, node.flipY);
  if (polygon) {
    return `<polygon points="${polygonAttribute(polygon)}" fill="${node.fill}" stroke="${node.stroke}" stroke-width="${node.strokeWidth}" />`;
  }
  const radius = node.shape === "rounded-rectangle" ? roundedRectRadius(node.width, node.height) : 0;
  return `<rect width="${node.width}" height="${node.height}" rx="${radius}" ry="${radius}" fill="${node.fill}" stroke="${node.stroke}" stroke-width="${node.strokeWidth}" />`;
}

export function lineStart(node: { width: number; height: number; flipX?: boolean; flipY?: boolean }): Point {
  return { x: node.flipX ? node.width : 0, y: node.flipY ? node.height : 0 };
}

export function lineEnd(node: { width: number; height: number; flipX?: boolean; flipY?: boolean }): Point {
  return { x: node.flipX ? 0 : node.width, y: node.flipY ? 0 : node.height };
}

function localPolygon(shape: ShapeKind, width: number, height: number): Point[] | null {
  if (shape === "triangle") {
    return [
      { x: width / 2, y: 0 },
      { x: width, y: height },
      { x: 0, y: height },
    ];
  }
  if (shape === "diamond") {
    return [
      { x: width / 2, y: 0 },
      { x: width, y: height / 2 },
      { x: width / 2, y: height },
      { x: 0, y: height / 2 },
    ];
  }
  if (shape === "pentagon") {
    return regularPolygon(5, width, height);
  }
  if (shape === "hexagon") {
    return [
      { x: width * 0.25, y: 0 },
      { x: width * 0.75, y: 0 },
      { x: width, y: height / 2 },
      { x: width * 0.75, y: height },
      { x: width * 0.25, y: height },
      { x: 0, y: height / 2 },
    ];
  }
  if (shape === "star") {
    return starPoints(width, height);
  }
  if (shape === "plus") {
    return [
      { x: width * 0.35, y: 0 },
      { x: width * 0.65, y: 0 },
      { x: width * 0.65, y: height * 0.35 },
      { x: width, y: height * 0.35 },
      { x: width, y: height * 0.65 },
      { x: width * 0.65, y: height * 0.65 },
      { x: width * 0.65, y: height },
      { x: width * 0.35, y: height },
      { x: width * 0.35, y: height * 0.65 },
      { x: 0, y: height * 0.65 },
      { x: 0, y: height * 0.35 },
      { x: width * 0.35, y: height * 0.35 },
    ];
  }
  if (shape === "parallelogram") {
    return [
      { x: width * 0.22, y: 0 },
      { x: width, y: 0 },
      { x: width * 0.78, y: height },
      { x: 0, y: height },
    ];
  }
  if (shape === "right-arrow") {
    return [
      { x: 0, y: height * 0.3 },
      { x: width * 0.55, y: height * 0.3 },
      { x: width * 0.55, y: 0 },
      { x: width, y: height / 2 },
      { x: width * 0.55, y: height },
      { x: width * 0.55, y: height * 0.7 },
      { x: 0, y: height * 0.7 },
    ];
  }
  return null;
}

function regularPolygon(sides: number, width: number, height: number): Point[] {
  const centerX = width / 2;
  const centerY = height / 2;
  return Array.from({ length: sides }, (_, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / sides;
    return {
      x: centerX + (width / 2) * Math.cos(angle),
      y: centerY + (height / 2) * Math.sin(angle),
    };
  });
}

function starPoints(width: number, height: number): Point[] {
  const centerX = width / 2;
  const centerY = height / 2;
  return Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const radius = index % 2 === 0 ? 1 : 0.4;
    return {
      x: centerX + (width / 2) * radius * Math.cos(angle),
      y: centerY + (height / 2) * radius * Math.sin(angle),
    };
  });
}
