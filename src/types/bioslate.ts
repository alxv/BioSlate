export interface BioIconMetadata {
  id: string;
  name: string;
  category: IconCategory;
  tags: string[];
  source: "Bioicons" | "NIH BioArt" | "SciDraw" | "Servier Medical Art" | "Community";
  author: string;
  license: "CC0" | "CC-BY-4.0" | "CC-BY-3.0" | "MIT";
  licenseUrl: string;
  svgPath: string;
  recolorable: boolean;
}

export type IconCategory =
  | "Cells"
  | "Organelles"
  | "Nucleic Acids"
  | "Proteins & Receptors"
  | "Lab Equipment"
  | "Model Organisms"
  | "Clinical & Anatomy"
  | "Arrows & Pathways";

export interface BioIconNode {
  nodeId: string;
  type: "bio-icon";
  iconId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  fillOverride?: string;
  strokeOverride?: string;
  attribution: Pick<BioIconMetadata, "source" | "author" | "license" | "licenseUrl">;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  zIndex: number;
  name: string;
  flipX?: boolean;
  flipY?: boolean;
  lockAspect?: boolean;
}

export type ConnectorMarker = "none" | "arrow" | "t-bar" | "circle";
export type ConnectorAnchor = "top" | "bottom" | "left" | "right" | "center";
export type ConnectorRoute = "straight" | "quadratic" | "orthogonal";
export type TextFontFamily = "Arimo" | "Tinos" | "Source Sans 3" | "Merriweather" | "IBM Plex Sans";
export type TextBorderStyle = "solid" | "dashed" | "dotted";

export interface PathwayConnectorNode {
  nodeId: string;
  type: "pathway-connector";
  startNodeId?: string;
  endNodeId?: string;
  points: Array<{ x: number; y: number }>;
  lineStyle: "solid" | "dashed" | "dotted";
  startMarker: ConnectorMarker;
  endMarker: ConnectorMarker;
  strokeColor: string;
  strokeWidth: number;
  startAnchor?: ConnectorAnchor;
  endAnchor?: ConnectorAnchor;
  route: ConnectorRoute;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  zIndex: number;
  name: string;
}

export type ArtboardBackground =
  | { type: "solid"; color: string }
  | { type: "linear"; angle: number; start: string; end: string }
  | { type: "radial"; start: string; end: string };

export interface ArtboardNode {
  nodeId: string;
  type: "artboard";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  zIndex: number;
  name: string;
  presetId: ArtboardPresetId;
  background: ArtboardBackground | string;
}

export interface TextNode {
  nodeId: string;
  type: "text";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  zIndex: number;
  name: string;
  text: string;
  fontSize: number;
  fontWeight: 400 | 700;
  fontStyle?: "normal" | "italic";
  fontFamily?: TextFontFamily;
  underline?: boolean;
  align: "left" | "center" | "right";
  color: string;
  fill?: string;
  borderColor?: string;
  borderWidth?: number;
  borderStyle?: TextBorderStyle;
  cornerRadius?: number;
  padding?: number;
  lineHeight?: number;
  autoWidth?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  lockAspect?: boolean;
}

export interface ImageNode {
  nodeId: string;
  type: "image";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  zIndex: number;
  name: string;
  src: string;
  flipX?: boolean;
  flipY?: boolean;
  lockAspect?: boolean;
}

export type ShapeKind =
  | "rectangle"
  | "rounded-rectangle"
  | "ellipse"
  | "triangle"
  | "diamond"
  | "pentagon"
  | "hexagon"
  | "star"
  | "plus"
  | "parallelogram"
  | "right-arrow"
  | "line"
  | "arrow";

export interface ShapeNode {
  nodeId: string;
  type: "shape";
  shape: ShapeKind;
  flipX?: boolean;
  flipY?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  zIndex: number;
  name: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  lockAspect?: boolean;
}

export interface GroupNode {
  nodeId: string;
  type: "group";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  zIndex: number;
  name: string;
  childIds: string[];
}

export type CanvasNode =
  | ArtboardNode
  | BioIconNode
  | PathwayConnectorNode
  | TextNode
  | ShapeNode
  | ImageNode
  | GroupNode;

export type ArtboardPresetId =
  | "nature-single"
  | "nature-one-half"
  | "nature-double"
  | "nature-full-page"
  | "cell-single"
  | "cell-one-half"
  | "cell-double"
  | "cell-graphical-abstract"
  | "science-single"
  | "science-one-half"
  | "science-double"
  | "slide-16-9"
  | "slide-4-3"
  | "a4-portrait"
  | "a4-landscape"
  | "custom";

export interface ViewportState {
  panX: number;
  panY: number;
  zoom: number;
}

export interface BioslateDocument {
  schemaVersion: 1;
  name: string;
  nodes: CanvasNode[];
  artboards: string[];
  viewport: ViewportState;
}

export type EditorTool = "select" | "hand" | "text" | "connector" | ShapeKind;

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}
