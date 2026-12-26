import type { ArtboardNode, ArtboardPresetId } from "../types/bioslate";
import { NATURE_COLUMN_GUTTER_MM, NATURE_COLUMN_WIDTH_MM, mmToPx, pxToMm } from "./constants";

export interface ColumnBand {
  x: number;
  width: number;
  label: string;
}

export interface GutterBand {
  x: number;
  width: number;
  label: string;
}

export interface ColumnGuideLayout {
  columns: ColumnBand[];
  gutter: GutterBand | null;
  caption: string;
}

const COLUMN_PRESETS: ArtboardPresetId[] = ["nature-single", "nature-one-half", "nature-double", "nature-full-page"];

export function hasColumnGuides(presetId: ArtboardPresetId): boolean {
  return COLUMN_PRESETS.includes(presetId);
}

export function columnGuideLayout(artboard: ArtboardNode): ColumnGuideLayout | null {
  if (!hasColumnGuides(artboard.presetId)) {
    return null;
  }

  if (artboard.presetId === "nature-single") {
    return {
      columns: [{ x: 0, width: artboard.width, label: "Single column · 89 mm" }],
      gutter: null,
      caption: formatArtboardSize(artboard),
    };
  }

  if (artboard.presetId === "nature-one-half") {
    return {
      columns: [{ x: 0, width: artboard.width, label: "1.5 column · 120 mm" }],
      gutter: null,
      caption: formatArtboardSize(artboard),
    };
  }

  const columnWidth = mmToPx(NATURE_COLUMN_WIDTH_MM);
  const gutterWidth = mmToPx(NATURE_COLUMN_GUTTER_MM);
  return {
    columns: [
      { x: 0, width: columnWidth, label: "Column 1 · 89 mm" },
      { x: columnWidth + gutterWidth, width: columnWidth, label: "Column 2 · 89 mm" },
    ],
    gutter: { x: columnWidth, width: gutterWidth, label: "5 mm" },
    caption: formatArtboardSize(artboard),
  };
}

export function columnSnapXs(artboard: ArtboardNode): number[] {
  const layout = columnGuideLayout(artboard);
  if (!layout) {
    return [];
  }

  return layout.columns.flatMap((column) => [artboard.x + column.x, artboard.x + column.x + column.width]);
}

export function formatArtboardSize(artboard: Pick<ArtboardNode, "width" | "height">): string {
  return `${Math.round(pxToMm(artboard.width))} × ${Math.round(pxToMm(artboard.height))} mm`;
}
