import type { TextBorderStyle, TextFontFamily, TextNode } from "../types/bioslate";
import { TEXT_BOX_PADDING, TEXT_LINE_HEIGHT } from "./constants";
import { DEFAULT_TEXT_FONT, isTextFontFamily } from "./fonts";

export const DEFAULT_TEXT_PADDING = 8;
export const DEFAULT_TEXT_BORDER_COLOR = "#1c1917";
export const DEFAULT_TEXT_FILL = "none";

export interface ResolvedTextStyle {
  fontFamily: TextFontFamily;
  fontStyle: "normal" | "italic";
  underline: boolean;
  fill: string;
  borderColor: string;
  borderWidth: number;
  borderStyle: TextBorderStyle;
  cornerRadius: number;
  padding: number;
  lineHeight: number;
}

export function resolveTextStyle(node: TextNode): ResolvedTextStyle {
  return {
    fontFamily: isTextFontFamily(node.fontFamily) ? node.fontFamily : DEFAULT_TEXT_FONT,
    fontStyle: node.fontStyle ?? "normal",
    underline: node.underline ?? false,
    fill: node.fill ?? DEFAULT_TEXT_FILL,
    borderColor: node.borderColor ?? DEFAULT_TEXT_BORDER_COLOR,
    borderWidth: node.borderWidth ?? 0,
    borderStyle: node.borderStyle ?? "solid",
    cornerRadius: node.cornerRadius ?? 0,
    padding: node.padding ?? TEXT_BOX_PADDING,
    lineHeight: node.lineHeight ?? TEXT_LINE_HEIGHT,
  };
}

export function textAnchorX(node: TextNode, padding: number): number {
  if (node.align === "center") {
    return node.width / 2;
  }
  if (node.align === "right") {
    return node.width - padding;
  }
  return padding;
}
