import { memo } from "react";
import type { ArtboardBackground, BioIconMetadata, CanvasNode } from "../types/bioslate";
import { connectorPath, dashArray } from "../document/connectors";
import { fontStack } from "../document/fonts";
import { layoutText } from "../document/text-layout";
import { resolveTextStyle, textAnchorX } from "../document/text-style";
import { IconGraphic } from "./IconGraphic";
import { ShapeGraphic } from "./ShapeGraphic";
import { boxTransform } from "../document/flip";
import {
  artboardFillPaint,
  linearGradientVector,
  normalizeArtboardBackground,
} from "../document/artboard-fill";

interface SceneNodeProps {
  node: CanvasNode;
  icons: Map<string, BioIconMetadata>;
  selected: boolean;
  editing?: boolean;
}

export const SceneNode = memo(function SceneNode({ node, icons, selected, editing = false }: SceneNodeProps) {
  if (node.hidden) {
    return null;
  }

  if (node.type === "artboard") {
    const fill = normalizeArtboardBackground(node.background);
    const gradientId = `artboard-fill-${node.nodeId}`;
    return (
      <g>
        <ArtboardGradientDefs fill={fill} gradientId={gradientId} />
        <rect
          x={node.x}
          y={node.y}
          width={node.width}
          height={node.height}
          fill={artboardFillPaint(fill, gradientId)}
          stroke="#d6d3cd"
          strokeWidth={1}
        />
      </g>
    );
  }

  if (node.type === "pathway-connector") {
    return (
      <path
        data-testid="canvas-node-pathway-connector"
        d={connectorPath(node)}
        fill="none"
        stroke={selected ? "#0f6e6b" : node.strokeColor}
        strokeWidth={node.strokeWidth}
        strokeDasharray={dashArray(node.lineStyle, node.strokeWidth)}
        strokeLinecap="round"
        markerStart={node.startMarker === "none" ? undefined : `url(#marker-${node.startMarker})`}
        markerEnd={node.endMarker === "none" ? undefined : `url(#marker-${node.endMarker})`}
        opacity={node.opacity}
      />
    );
  }

  const transform = boxTransform(node);

  return (
    <g
      transform={transform}
      opacity={node.opacity}
      data-testid={`canvas-node-${node.type}`}
      data-icon-id={node.type === "bio-icon" ? node.iconId : undefined}
    >
      {node.type === "bio-icon" ? <IconNode node={node} icons={icons} /> : null}
      {node.type === "text" ? <TextGraphic node={node} editing={editing} /> : null}
      {node.type === "shape" ? <ShapeGraphic node={node} /> : null}
      {node.type === "image" ? <ImageGraphic node={node} /> : null}
      {node.type === "group" ? (
        <rect width={node.width} height={node.height} fill="transparent" stroke={selected ? "#0f6e6b" : "none"} strokeDasharray="4 3" />
      ) : null}
      {selected && node.type !== "group" ? (
        <rect
          x={-2}
          y={-2}
          width={node.width + 4}
          height={node.height + 4}
          fill="none"
          stroke="#0f6e6b"
          strokeWidth={1.25}
        />
      ) : null}
    </g>
  );
});

function TextGraphic({
  node,
  editing,
}: {
  node: Extract<CanvasNode, { type: "text" }>;
  editing: boolean;
}) {
  const style = resolveTextStyle(node);
  const layout = layoutText(node.text, node.width, node.fontSize, node.fontWeight, {
    fontFamily: style.fontFamily,
    fontStyle: style.fontStyle,
    padding: style.padding,
    lineHeight: style.lineHeight,
  });
  const x = textAnchorX(node, style.padding);
  const borderDash = dashArray(style.borderStyle, Math.max(style.borderWidth, 1));

  return (
    <g>
      <rect
        data-testid="text-box"
        width={node.width}
        height={node.height}
        rx={style.cornerRadius}
        ry={style.cornerRadius}
        fill={style.fill === "none" ? "transparent" : style.fill}
        stroke={style.borderWidth > 0 ? style.borderColor : "none"}
        strokeWidth={style.borderWidth}
        strokeDasharray={style.borderWidth > 0 ? borderDash : undefined}
        pointerEvents="all"
      />
      {editing ? null : (
        <text
          x={x}
          y={node.fontSize + style.padding}
          textAnchor={node.align === "center" ? "middle" : node.align === "right" ? "end" : "start"}
          fontFamily={fontStack(style.fontFamily)}
          fontSize={node.fontSize}
          fontWeight={node.fontWeight}
          fontStyle={style.fontStyle}
          textDecoration={style.underline ? "underline" : undefined}
          fill={node.color}
          pointerEvents="none"
          style={{ userSelect: "none" }}
        >
          {layout.lines.map((line, index) => (
            <tspan key={`${node.nodeId}-${index}`} x={x} dy={index === 0 ? 0 : node.fontSize * style.lineHeight}>
              {line}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
}

function ImageGraphic({ node }: { node: Extract<CanvasNode, { type: "image" }> }) {
  if (!node.src) {
    return <rect width={node.width} height={node.height} fill="#f3f4f6" />;
  }
  return <image href={node.src} width={node.width} height={node.height} preserveAspectRatio="none" />;
}

function IconNode({
  node,
  icons,
}: {
  node: Extract<CanvasNode, { type: "bio-icon" }>;
  icons: Map<string, BioIconMetadata>;
}) {
  const icon = icons.get(node.iconId);
  if (!icon) {
    return <rect width={node.width} height={node.height} fill="#f3f4f6" />;
  }

  return (
    <IconGraphic
      svgPath={icon.svgPath}
      width={node.width}
      height={node.height}
      fillOverride={node.fillOverride}
      strokeOverride={node.strokeOverride}
    />
  );
}

function ArtboardGradientDefs({ fill, gradientId }: { fill: ArtboardBackground; gradientId: string }) {
  if (fill.type === "linear") {
    const vector = linearGradientVector(fill.angle);
    return (
      <defs>
        <linearGradient id={gradientId} x1={vector.x1} y1={vector.y1} x2={vector.x2} y2={vector.y2}>
          <stop offset="0%" stopColor={fill.start} />
          <stop offset="100%" stopColor={fill.end} />
        </linearGradient>
      </defs>
    );
  }
  if (fill.type === "radial") {
    return (
      <defs>
        <radialGradient id={gradientId} cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor={fill.start} />
          <stop offset="100%" stopColor={fill.end} />
        </radialGradient>
      </defs>
    );
  }
  return null;
}
