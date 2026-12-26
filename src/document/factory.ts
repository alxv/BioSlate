import type {
  ArtboardNode,
  ArtboardPresetId,
  BioIconMetadata,
  BioIconNode,
  BioslateDocument,
  ImageNode,
  PathwayConnectorNode,
  Point,
  ShapeNode,
  TextNode,
} from "../types/bioslate";
import {
  DEFAULT_ARTBOARD_BACKGROUND,
  DEFAULT_ICON_SIZE,
  DEFAULT_SHAPE_HEIGHT,
  DEFAULT_SHAPE_WIDTH,
  SCHEMA_VERSION,
  TEXT_LINE_HEIGHT,
  getArtboardPreset,
} from "./constants";
import { createNodeId } from "./ids";
import { midpoint } from "./geometry";
import { DEFAULT_TEXT_FONT } from "./fonts";
import { isStrokeShape, shapeLabel } from "./shapes";
import { fittedTextWidth, layoutText } from "./text-layout";
import { DEFAULT_TEXT_BORDER_COLOR, DEFAULT_TEXT_FILL, DEFAULT_TEXT_PADDING } from "./text-style";

const DEFAULT_ORIGIN = { x: 80, y: 80 };

export function createArtboard(presetId: ArtboardPresetId = "nature-double"): ArtboardNode {
  const preset = getArtboardPreset(presetId);
  return {
    nodeId: createNodeId("artboard"),
    type: "artboard",
    x: DEFAULT_ORIGIN.x,
    y: DEFAULT_ORIGIN.y,
    width: preset.width,
    height: preset.height,
    rotation: 0,
    opacity: 1,
    locked: true,
    hidden: false,
    zIndex: 0,
    name: preset.label,
    presetId,
    background: { type: "solid", color: DEFAULT_ARTBOARD_BACKGROUND },
  };
}

export function createEmptyDocument(): BioslateDocument {
  const artboard = createArtboard();
  return {
    schemaVersion: SCHEMA_VERSION,
    name: "Untitled figure",
    nodes: [artboard],
    artboards: [artboard.nodeId],
    viewport: { panX: 40, panY: 40, zoom: 0.85 },
  };
}

export function createBioIconNode(
  icon: BioIconMetadata,
  center: Point,
  zIndex: number,
): BioIconNode {
  return {
    nodeId: createNodeId("icon"),
    type: "bio-icon",
    iconId: icon.id,
    x: center.x - DEFAULT_ICON_SIZE / 2,
    y: center.y - DEFAULT_ICON_SIZE / 2,
    width: DEFAULT_ICON_SIZE,
    height: DEFAULT_ICON_SIZE,
    rotation: 0,
    attribution: {
      source: icon.source,
      author: icon.author,
      license: icon.license,
      licenseUrl: icon.licenseUrl,
    },
    opacity: 1,
    locked: false,
    hidden: false,
    zIndex,
    name: icon.name,
    lockAspect: true,
  };
}

export function createImageNode(
  image: { name: string; src: string; width: number; height: number },
  center: Point,
  zIndex: number,
): ImageNode {
  const maxSide = 220;
  const minSide = 96;
  const longest = Math.max(image.width, image.height);
  const scale = longest > maxSide ? maxSide / longest : longest < minSide ? minSide / longest : 1;
  const width = Math.max(24, image.width * scale);
  const height = Math.max(24, image.height * scale);
  return {
    nodeId: createNodeId("image"),
    type: "image",
    x: center.x - width / 2,
    y: center.y - height / 2,
    width,
    height,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    zIndex,
    name: image.name,
    src: image.src,
    lockAspect: true,
  };
}

export function createPanelLabelNode(label: string, origin: Point, zIndex: number): TextNode {
  const node = createTextNode(origin, zIndex);
  const panelLabel: TextNode = {
    ...node,
    name: `Panel ${label}`,
    text: label,
    fontSize: 18,
    fontWeight: 700,
    autoWidth: true,
  };
  const width = fittedTextWidth(panelLabel.text, panelLabel.fontSize, panelLabel.fontWeight, {
    fontFamily: panelLabel.fontFamily,
    fontStyle: panelLabel.fontStyle,
    padding: panelLabel.padding,
  });
  return {
    ...panelLabel,
    width,
    height: layoutText(panelLabel.text, width, panelLabel.fontSize, panelLabel.fontWeight, {
      fontFamily: panelLabel.fontFamily,
      fontStyle: panelLabel.fontStyle,
      padding: panelLabel.padding,
      lineHeight: panelLabel.lineHeight,
    }).height,
  };
}

export function createTextNode(origin: Point, zIndex: number): TextNode {
  const node: TextNode = {
    nodeId: createNodeId("text"),
    type: "text",
    x: origin.x,
    y: origin.y,
    width: 180,
    height: 28,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    zIndex,
    name: "Label",
    text: "Label",
    fontSize: 14,
    fontWeight: 400,
    fontStyle: "normal",
    fontFamily: DEFAULT_TEXT_FONT,
    underline: false,
    align: "left",
    color: "#1c1917",
    fill: DEFAULT_TEXT_FILL,
    borderColor: DEFAULT_TEXT_BORDER_COLOR,
    borderWidth: 0,
    borderStyle: "solid",
    cornerRadius: 0,
    padding: DEFAULT_TEXT_PADDING,
    lineHeight: TEXT_LINE_HEIGHT,
    autoWidth: true,
  };
  const width = fittedTextWidth(node.text, node.fontSize, node.fontWeight, {
    fontFamily: node.fontFamily,
    fontStyle: node.fontStyle,
    padding: node.padding,
  });
  return {
    ...node,
    width,
    height: layoutText(node.text, width, node.fontSize, node.fontWeight, {
      fontFamily: node.fontFamily,
      fontStyle: node.fontStyle,
      padding: node.padding,
      lineHeight: node.lineHeight,
    }).height,
  };
}

export function createShapeNode(
  shape: ShapeNode["shape"],
  origin: Point,
  size: Point,
  zIndex: number,
): ShapeNode {
  const width = Math.abs(size.x - origin.x);
  const height = Math.abs(size.y - origin.y);
  const useDefaultSize = width < 1 && height < 1;

  return {
    nodeId: createNodeId("shape"),
    type: "shape",
    shape,
    x: useDefaultSize ? origin.x : Math.min(origin.x, size.x),
    y: useDefaultSize ? origin.y : Math.min(origin.y, size.y),
    width: useDefaultSize ? DEFAULT_SHAPE_WIDTH : Math.max(8, width),
    height: useDefaultSize ? DEFAULT_SHAPE_HEIGHT : Math.max(8, height),
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    zIndex,
    name: shapeLabel(shape),
    fill: isStrokeShape(shape) ? "none" : "#d9e8e7",
    stroke: "#0f6e6b",
    strokeWidth: 1.5,
    flipX: size.x < origin.x,
    flipY: size.y < origin.y,
  };
}

export function createConnectorNode(
  start: Point,
  end: Point,
  zIndex: number,
  startNodeId?: string,
  endNodeId?: string,
): PathwayConnectorNode {
  return {
    nodeId: createNodeId("connector"),
    type: "pathway-connector",
    startNodeId,
    endNodeId,
    points: [start, end],
    lineStyle: "solid",
    startMarker: "none",
    endMarker: "arrow",
    strokeColor: "#1c1917",
    strokeWidth: 2,
    route: "straight",
    opacity: 1,
    locked: false,
    hidden: false,
    zIndex,
    name: "Pathway connector",
  };
}

export function withQuadraticRoute(node: PathwayConnectorNode): PathwayConnectorNode {
  const start = node.points[0];
  const end = node.points[node.points.length - 1];
  return {
    ...node,
    route: "quadratic",
    points: [start, midpoint(start, end), end],
  };
}
