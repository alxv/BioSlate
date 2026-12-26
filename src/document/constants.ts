import type { ArtboardPresetId, IconCategory } from "../types/bioslate";

export const SCHEMA_VERSION = 1 as const;
export const CSS_PX_PER_INCH = 96;
export const MM_PER_INCH = 25.4;
export const DEFAULT_ICON_SIZE = 96;
export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 8;
export const ZOOM_STEP = 1.2;
export const FIT_PADDING_PX = 48;
export const WHEEL_ZOOM_IN_FACTOR = 1.08;
export const WHEEL_ZOOM_OUT_FACTOR = 0.92;

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}
export const SNAP_DISTANCE_PX = 16;
export const NUDGE_STEP_PX = 1;
export const NUDGE_LARGE_STEP_PX = 10;
export const GRID_SPACING_MM = 5;
export const MIN_DRAW_DISTANCE_PX = 4;
export const DEFAULT_SHAPE_WIDTH = 120;
export const DEFAULT_SHAPE_HEIGHT = 80;
export const MIN_NODE_SIZE = 12;
export const TEXT_LINE_HEIGHT = 1.25;
export const TEXT_BOX_PADDING = 4;
export const HISTORY_LIMIT = 80;
export const AUTOSAVE_DELAY_MS = 400;
export const MAX_PNG_PIXELS = 36_000_000;
export const FIGURE_FOOTER = "Created with BioSlate (Open-Source)";
export const NATURE_COLUMN_WIDTH_MM = 89;
export const NATURE_COLUMN_GUTTER_MM = 5;

export const ICON_CATEGORIES: IconCategory[] = [
  "Cells",
  "Organelles",
  "Nucleic Acids",
  "Proteins & Receptors",
  "Lab Equipment",
  "Model Organisms",
  "Clinical & Anatomy",
  "Arrows & Pathways",
];

export const OKABE_ITO = [
  "#000000",
  "#E69F00",
  "#56B4E9",
  "#009E73",
  "#F0E442",
  "#0072B2",
  "#D55E00",
  "#CC79A7",
];

export const NATURE_CELL_PALETTE = [
  "#1F4E79",
  "#4F81BD",
  "#9BBB59",
  "#C0504D",
  "#8064A2",
  "#4BACC6",
  "#F79646",
  "#7F7F7F",
  "#D9D9D9",
  "#FFFFFF",
];

export const MIN_ARTBOARD_MM = 10;
export const MAX_ARTBOARD_MM = 1000;
export const DEFAULT_ARTBOARD_BACKGROUND = "#ffffff";

export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();
  const hex = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return `#${hex
      .split("")
      .map((digit) => `${digit}${digit}`)
      .join("")
      .toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return `#${hex.toLowerCase()}`;
  }
  return null;
}

export interface ArtboardPreset {
  id: ArtboardPresetId;
  label: string;
  width: number;
  height: number;
  group: string;
}

export function clampArtboardMm(value: number): number {
  if (!Number.isFinite(value)) {
    return MIN_ARTBOARD_MM;
  }
  return Math.min(MAX_ARTBOARD_MM, Math.max(MIN_ARTBOARD_MM, value));
}

export function mmToPx(mm: number): number {
  return (mm * CSS_PX_PER_INCH) / MM_PER_INCH;
}

export function pxToMm(px: number): number {
  return (px * MM_PER_INCH) / CSS_PX_PER_INCH;
}

export const ARTBOARD_PRESETS: ArtboardPreset[] = [
  {
    id: "nature-single",
    label: "Nature Single Column",
    width: mmToPx(89),
    height: mmToPx(89),
    group: "Nature",
  },
  {
    id: "nature-one-half",
    label: "Nature 1.5 Column",
    width: mmToPx(120),
    height: mmToPx(120),
    group: "Nature",
  },
  {
    id: "nature-double",
    label: "Nature Double Column",
    width: mmToPx(183),
    height: mmToPx(120),
    group: "Nature",
  },
  {
    id: "nature-full-page",
    label: "Nature Full Page",
    width: mmToPx(183),
    height: mmToPx(247),
    group: "Nature",
  },
  {
    id: "cell-single",
    label: "Cell Single Column",
    width: mmToPx(85),
    height: mmToPx(85),
    group: "Cell Press",
  },
  {
    id: "cell-one-half",
    label: "Cell 1.5 Column",
    width: mmToPx(114),
    height: mmToPx(90),
    group: "Cell Press",
  },
  {
    id: "cell-double",
    label: "Cell Double Column",
    width: mmToPx(174),
    height: mmToPx(120),
    group: "Cell Press",
  },
  {
    id: "cell-graphical-abstract",
    label: "Cell Graphical Abstract",
    width: 1200,
    height: 1200,
    group: "Cell Press",
  },
  {
    id: "science-single",
    label: "Science Single Column",
    width: mmToPx(55),
    height: mmToPx(55),
    group: "Science",
  },
  {
    id: "science-one-half",
    label: "Science 1.5 Column",
    width: mmToPx(115),
    height: mmToPx(90),
    group: "Science",
  },
  {
    id: "science-double",
    label: "Science Full Width",
    width: mmToPx(175),
    height: mmToPx(120),
    group: "Science",
  },
  {
    id: "slide-16-9",
    label: "16:9 Slide",
    width: 1920,
    height: 1080,
    group: "Slides",
  },
  {
    id: "slide-4-3",
    label: "4:3 Slide",
    width: 1440,
    height: 1080,
    group: "Slides",
  },
  {
    id: "a4-portrait",
    label: "A4 Portrait",
    width: mmToPx(210),
    height: mmToPx(297),
    group: "Print",
  },
  {
    id: "a4-landscape",
    label: "A4 Landscape",
    width: mmToPx(297),
    height: mmToPx(210),
    group: "Print",
  },
  {
    id: "custom",
    label: "Custom size",
    width: mmToPx(183),
    height: mmToPx(120),
    group: "Custom",
  },
];

export function getArtboardPreset(id: ArtboardPresetId): ArtboardPreset {
  const preset = ARTBOARD_PRESETS.find((item) => item.id === id);
  if (!preset) {
    throw new Error(`Unknown artboard preset: ${id}`);
  }
  return preset;
}
