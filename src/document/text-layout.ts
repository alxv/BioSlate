import type { TextFontFamily } from "../types/bioslate";
import { MIN_NODE_SIZE, TEXT_BOX_PADDING, TEXT_LINE_HEIGHT } from "./constants";
import { fontStack, getTextFont } from "./fonts";

const TEXT_FIT_SLACK_PX = 0;

export interface TextLayout {
  lines: string[];
  height: number;
}

export interface TextLayoutOptions {
  fontFamily?: TextFontFamily;
  fontStyle?: "normal" | "italic";
  padding?: number;
  lineHeight?: number;
}

let measureContext: CanvasRenderingContext2D | null | undefined;

export function wrapText(
  text: string,
  width: number,
  fontSize: number,
  fontWeight: 400 | 700,
  options: TextLayoutOptions = {},
): string[] {
  const padding = options.padding ?? TEXT_BOX_PADDING;
  const maxWidth = Math.max(fontSize, width - padding * 2);
  return text.split("\n").flatMap((paragraph) => wrapParagraph(paragraph, maxWidth, fontSize, fontWeight, options));
}

export function layoutText(
  text: string,
  width: number,
  fontSize: number,
  fontWeight: 400 | 700,
  options: TextLayoutOptions = {},
): TextLayout {
  const padding = options.padding ?? TEXT_BOX_PADDING;
  const lineHeight = options.lineHeight ?? TEXT_LINE_HEIGHT;
  const lines = wrapText(text, width, fontSize, fontWeight, options);
  const height = Math.max(fontSize + padding * 2, lines.length * fontSize * lineHeight + padding * 2);
  return { lines, height };
}

export function estimateTextWidth(
  text: string,
  fontSize: number,
  fontWeight: 400 | 700,
  fontFamily?: TextFontFamily,
): number {
  const serif = getTextFont(fontFamily).kind === "serif";
  const regularFactor = serif ? 0.58 : 0.56;
  const boldFactor = serif ? 0.64 : 0.62;
  const factor = fontWeight === 700 ? boldFactor : regularFactor;
  return text.length * fontSize * factor;
}

export function measureTextWidth(
  text: string,
  fontSize: number,
  fontWeight: 400 | 700,
  options: TextLayoutOptions = {},
): number {
  if (text.length === 0) {
    return 0;
  }

  const context = textMeasureContext();
  if (context) {
    const fontStyle = options.fontStyle === "italic" ? "italic" : "normal";
    context.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontStack(options.fontFamily ?? "Arimo")}`;
    const width = context.measureText(text).width;
    if (Number.isFinite(width) && width > 0) {
      return width;
    }
  }

  return estimateTextWidth(text, fontSize, fontWeight, options.fontFamily);
}

export function fittedTextWidth(
  text: string,
  fontSize: number,
  fontWeight: 400 | 700,
  options: TextLayoutOptions = {},
): number {
  const padding = options.padding ?? TEXT_BOX_PADDING;
  const longestLine = text.split("\n").reduce((widest, line) => {
    return Math.max(widest, measureTextWidth(line, fontSize, fontWeight, options));
  }, 0);
  return Math.max(MIN_NODE_SIZE, Math.ceil(longestLine + padding * 2 + TEXT_FIT_SLACK_PX));
}

export function isUnwrappedText(
  text: string,
  width: number,
  fontSize: number,
  fontWeight: 400 | 700,
  options: TextLayoutOptions = {},
): boolean {
  return wrapText(text, width, fontSize, fontWeight, options).length === text.split("\n").length;
}

function wrapParagraph(
  paragraph: string,
  maxWidth: number,
  fontSize: number,
  fontWeight: 400 | 700,
  options: TextLayoutOptions,
): string[] {
  if (paragraph.length === 0) {
    return [""];
  }

  const words = paragraph.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureTextWidth(candidate, fontSize, fontWeight, options) <= maxWidth || current.length === 0) {
      current = candidate;
      continue;
    }
    lines.push(current);
    current = word;
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

function textMeasureContext(): CanvasRenderingContext2D | null {
  if (measureContext !== undefined) {
    return measureContext;
  }
  if (typeof document === "undefined") {
    measureContext = null;
    return null;
  }
  measureContext = document.createElement("canvas").getContext("2d");
  return measureContext;
}
