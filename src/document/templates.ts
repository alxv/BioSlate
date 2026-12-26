import type { ArtboardNode, CanvasNode, TextNode } from "../types/bioslate";
import { createConnectorNode, createPanelLabelNode, createShapeNode, createTextNode } from "./factory";

export interface FigureTemplate {
  id: string;
  name: string;
  description: string;
}

export const FIGURE_TEMPLATES: FigureTemplate[] = [
  {
    id: "two-panel",
    name: "Two-panel figure",
    description: "A/B panels with titles for a journal column figure.",
  },
  {
    id: "pathway-row",
    name: "Pathway row",
    description: "Three labeled steps joined by activation arrows.",
  },
  {
    id: "graphical-abstract",
    name: "Graphical abstract",
    description: "Title, three columns, and a caption band.",
  },
];

export function buildTemplateNodes(
  templateId: string,
  artboard: ArtboardNode,
  nextZIndex: () => number,
): CanvasNode[] {
  if (templateId === "two-panel") {
    return buildTwoPanel(artboard, nextZIndex);
  }
  if (templateId === "pathway-row") {
    return buildPathwayRow(artboard, nextZIndex);
  }
  if (templateId === "graphical-abstract") {
    return buildGraphicalAbstract(artboard, nextZIndex);
  }
  throw new Error(`Unknown template: ${templateId}`);
}

function buildTwoPanel(artboard: ArtboardNode, nextZIndex: () => number): CanvasNode[] {
  const gap = 16;
  const panelWidth = (artboard.width - 48 - gap) / 2;
  const panelHeight = artboard.height - 72;
  const left = createShapeNode(
    "rounded-rectangle",
    { x: artboard.x + 16, y: artboard.y + 40 },
    { x: artboard.x + 16 + panelWidth, y: artboard.y + 40 + panelHeight },
    nextZIndex(),
  );
  const right = createShapeNode(
    "rounded-rectangle",
    { x: artboard.x + 16 + panelWidth + gap, y: artboard.y + 40 },
    { x: artboard.x + 16 + panelWidth + gap + panelWidth, y: artboard.y + 40 + panelHeight },
    nextZIndex(),
  );
  left.name = "Panel A frame";
  right.name = "Panel B frame";
  left.fill = "#f8faf9";
  right.fill = "#f8faf9";
  return [
    left,
    right,
    createPanelLabelNode("A", { x: artboard.x + 20, y: artboard.y + 12 }, nextZIndex()),
    createPanelLabelNode("B", { x: artboard.x + 24 + panelWidth + gap, y: artboard.y + 12 }, nextZIndex()),
    titledText("Condition A", { x: artboard.x + 60, y: artboard.y + 14 }, 140, nextZIndex()),
    titledText("Condition B", { x: artboard.x + 64 + panelWidth + gap, y: artboard.y + 14 }, 140, nextZIndex()),
  ];
}

function buildPathwayRow(artboard: ArtboardNode, nextZIndex: () => number): CanvasNode[] {
  const boxWidth = 110;
  const boxHeight = 64;
  const y = artboard.y + artboard.height / 2 - boxHeight / 2;
  const startX = artboard.x + 36;
  const gap = 56;
  const boxes = [0, 1, 2].map((index) => {
    const x = startX + index * (boxWidth + gap);
    const box = createShapeNode(
      "rounded-rectangle",
      { x, y },
      { x: x + boxWidth, y: y + boxHeight },
      nextZIndex(),
    );
    box.name = `Step ${index + 1}`;
    return box;
  });
  const labels = ["Stimulus", "Mediator", "Response"].map((label, index) =>
    titledText(label, { x: boxes[index].x + 12, y: y + 22 }, 86, nextZIndex()),
  );
  const arrows = [0, 1].map((index) => {
    const start = { x: boxes[index].x + boxWidth, y: y + boxHeight / 2 };
    const end = { x: boxes[index + 1].x, y: y + boxHeight / 2 };
    return createConnectorNode(start, end, nextZIndex());
  });
  return [...boxes, ...labels, ...arrows];
}

function buildGraphicalAbstract(artboard: ArtboardNode, nextZIndex: () => number): CanvasNode[] {
  const title = titledText("Graphical abstract", { x: artboard.x + 24, y: artboard.y + 16 }, artboard.width - 48, nextZIndex());
  title.fontSize = 20;
  title.fontWeight = 700;
  const columnWidth = (artboard.width - 64) / 3;
  const columns = [0, 1, 2].map((index) => {
    const x = artboard.x + 16 + index * (columnWidth + 16);
    const box = createShapeNode(
      "rounded-rectangle",
      { x, y: artboard.y + 64 },
      { x: x + columnWidth, y: artboard.y + artboard.height - 56 },
      nextZIndex(),
    );
    box.name = `Column ${index + 1}`;
    box.fill = "#f4f7f6";
    return box;
  });
  const captions = ["Input", "Process", "Outcome"].map((label, index) =>
    titledText(label, { x: columns[index].x + 12, y: artboard.y + 76 }, columnWidth - 24, nextZIndex()),
  );
  const footer = titledText("One-sentence takeaway", { x: artboard.x + 24, y: artboard.y + artboard.height - 40 }, artboard.width - 48, nextZIndex());
  return [title, ...columns, ...captions, footer];
}

function titledText(text: string, origin: { x: number; y: number }, width: number, zIndex: number): TextNode {
  const node = createTextNode(origin, zIndex);
  return {
    ...node,
    name: text,
    text,
    width,
    autoWidth: false,
  };
}
