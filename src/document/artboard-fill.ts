import type { ArtboardBackground } from "../types/bioslate";
import { DEFAULT_ARTBOARD_BACKGROUND, normalizeHexColor } from "./constants";

export const ARTBOARD_GRADIENT_ID = "artboard-background";
export const DEFAULT_LINEAR_ANGLE = 180;
export const LINEAR_ANGLE_PRESETS = [
  { angle: 90, label: "Right" },
  { angle: 180, label: "Down" },
  { angle: 135, label: "Diagonal" },
  { angle: 0, label: "Up" },
] as const;

export interface ArtboardGradientPreset {
  id: string;
  label: string;
  fill: ArtboardBackground;
}

export const ARTBOARD_GRADIENT_PRESETS: ArtboardGradientPreset[] = [
  { id: "sky", label: "Sky", fill: { type: "linear", angle: 180, start: "#ffffff", end: "#d6eaf8" } },
  { id: "paper", label: "Paper", fill: { type: "linear", angle: 180, start: "#fffdf8", end: "#efe8dc" } },
  { id: "mint", label: "Mint", fill: { type: "linear", angle: 135, start: "#ffffff", end: "#dceceb" } },
  { id: "dusk", label: "Dusk", fill: { type: "linear", angle: 180, start: "#f7f4ee", end: "#d6d1c7" } },
  { id: "spotlight", label: "Spotlight", fill: { type: "radial", start: "#ffffff", end: "#e7e4dc" } },
  { id: "cool-spot", label: "Cool spot", fill: { type: "radial", start: "#ffffff", end: "#d6eaf8" } },
];

export function solidArtboardBackground(color: string): ArtboardBackground {
  return { type: "solid", color: normalizeHexColor(color) ?? DEFAULT_ARTBOARD_BACKGROUND };
}

export function parseArtboardBackground(value: unknown): ArtboardBackground | null {
  if (typeof value === "string") {
    const color = normalizeHexColor(value);
    return color ? { type: "solid", color } : null;
  }
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<ArtboardBackground> & {
    type?: string;
    color?: string;
    start?: string;
    end?: string;
    angle?: number;
  };
  if (candidate.type === "linear") {
    const start = normalizeHexColor(String(candidate.start ?? ""));
    const end = normalizeHexColor(String(candidate.end ?? ""));
    if (!start || !end) {
      return null;
    }
    return { type: "linear", angle: normalizeAngle(candidate.angle), start, end };
  }
  if (candidate.type === "radial") {
    const start = normalizeHexColor(String(candidate.start ?? ""));
    const end = normalizeHexColor(String(candidate.end ?? ""));
    if (!start || !end) {
      return null;
    }
    return { type: "radial", start, end };
  }
  if (candidate.type === "solid") {
    const color = normalizeHexColor(String(candidate.color ?? ""));
    return color ? { type: "solid", color } : null;
  }
  return null;
}

export function normalizeArtboardBackground(value: unknown): ArtboardBackground {
  return parseArtboardBackground(value) ?? solidArtboardBackground(DEFAULT_ARTBOARD_BACKGROUND);
}

export function artboardFillPaint(fill: ArtboardBackground, gradientId = ARTBOARD_GRADIENT_ID): string {
  return fill.type === "solid" ? fill.color : `url(#${gradientId})`;
}

export function artboardFillDefMarkup(fill: ArtboardBackground, gradientId = ARTBOARD_GRADIENT_ID): string {
  if (fill.type === "linear") {
    const vector = linearGradientVector(fill.angle);
    return `<linearGradient id="${gradientId}" x1="${vector.x1}" y1="${vector.y1}" x2="${vector.x2}" y2="${vector.y2}"><stop offset="0%" stop-color="${fill.start}" /><stop offset="100%" stop-color="${fill.end}" /></linearGradient>`;
  }
  if (fill.type === "radial") {
    return `<radialGradient id="${gradientId}" cx="50%" cy="50%" r="70%"><stop offset="0%" stop-color="${fill.start}" /><stop offset="100%" stop-color="${fill.end}" /></radialGradient>`;
  }
  return "";
}

export function artboardFillCss(fill: ArtboardBackground): string {
  if (fill.type === "linear") {
    return `linear-gradient(${fill.angle}deg, ${fill.start}, ${fill.end})`;
  }
  if (fill.type === "radial") {
    return `radial-gradient(circle, ${fill.start}, ${fill.end})`;
  }
  return fill.color;
}

export function artboardPrimaryColor(fill: ArtboardBackground): string {
  return fill.type === "solid" ? fill.color : fill.start;
}

function normalizeAngle(value: unknown): number {
  const angle = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(angle)) {
    return DEFAULT_LINEAR_ANGLE;
  }
  return ((angle % 360) + 360) % 360;
}

export function linearGradientVector(angle: number): { x1: string; y1: string; x2: string; y2: string } {
  const radians = (angle * Math.PI) / 180;
  const dx = Math.sin(radians);
  const dy = -Math.cos(radians);
  return {
    x1: formatUnit(0.5 - dx * 0.5),
    y1: formatUnit(0.5 - dy * 0.5),
    x2: formatUnit(0.5 + dx * 0.5),
    y2: formatUnit(0.5 + dy * 0.5),
  };
}

function formatUnit(value: number): string {
  return value.toFixed(4);
}
