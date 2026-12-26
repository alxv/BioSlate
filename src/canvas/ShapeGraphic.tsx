import type { ShapeKind } from "../types/bioslate";
import { isStrokeShape, lineEnd, lineStart, polygonAttribute, roundedRectRadius, shapePolygon } from "../document/shapes";

export interface ShapeGraphicNode {
  shape: ShapeKind;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  flipX?: boolean;
  flipY?: boolean;
}

interface ShapeGraphicProps {
  node: ShapeGraphicNode;
  preview?: boolean;
  markerId?: string;
}

export function ShapeGraphic({ node, preview = false, markerId = "marker-arrow" }: ShapeGraphicProps) {
  const strokeDasharray = preview ? "4 3" : undefined;

  if (node.shape === "ellipse") {
    return (
      <ellipse
        cx={node.width / 2}
        cy={node.height / 2}
        rx={node.width / 2}
        ry={node.height / 2}
        fill={node.fill}
        stroke={node.stroke}
        strokeWidth={node.strokeWidth}
        strokeDasharray={strokeDasharray}
      />
    );
  }

  if (isStrokeShape(node.shape)) {
    const start = lineStart(node);
    const end = lineEnd(node);
    return (
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke={node.stroke}
        strokeWidth={node.strokeWidth}
        strokeLinecap="round"
        strokeDasharray={strokeDasharray}
        markerEnd={node.shape === "arrow" ? `url(#${markerId})` : undefined}
      />
    );
  }

  const polygon = shapePolygon(node.shape, node.width, node.height, node.flipX, node.flipY);
  if (polygon) {
    return (
      <polygon
        points={polygonAttribute(polygon)}
        fill={node.fill}
        stroke={node.stroke}
        strokeWidth={node.strokeWidth}
        strokeDasharray={strokeDasharray}
      />
    );
  }

  const radius = node.shape === "rounded-rectangle" ? roundedRectRadius(node.width, node.height) : 0;
  return (
    <rect
      width={node.width}
      height={node.height}
      rx={radius}
      ry={radius}
      fill={node.fill}
      stroke={node.stroke}
      strokeWidth={node.strokeWidth}
      strokeDasharray={strokeDasharray}
    />
  );
}
