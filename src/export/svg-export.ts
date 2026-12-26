import type { BioIconMetadata, BioslateDocument, CanvasNode, Rect } from "../types/bioslate";
import { connectorPath, dashArray } from "../document/connectors";
import { FIGURE_FOOTER } from "../document/constants";
import { fontStack } from "../document/fonts";
import { resolveTextStyle, textAnchorX } from "../document/text-style";
import { nodeBounds, unionRects } from "../document/geometry";
import { renderShapeMarkup } from "../document/shapes";
import { boxTransform } from "../document/flip";
import { layoutText } from "../document/text-layout";
import { applySvgColorOverrides, extractSvgInner, loadIconSvg } from "../icons/catalog-svg";
import { generateFigureCredits } from "./credits";
import {
  ARTBOARD_GRADIENT_ID,
  artboardFillDefMarkup,
  artboardFillPaint,
  normalizeArtboardBackground,
} from "../document/artboard-fill";

export interface ExportSvgOptions {
  includeFooter: boolean;
  artboardOnly: boolean;
}

export async function serializeDocumentSvg(
  document: BioslateDocument,
  icons: BioIconMetadata[],
  options: ExportSvgOptions,
): Promise<{ svg: string; bounds: Rect }> {
  const artboard = document.nodes.find((node) => node.type === "artboard");
  const visible = document.nodes.filter((node) => !node.hidden && node.type !== "artboard");
  const bounds =
    options.artboardOnly && artboard
      ? nodeBounds(artboard)
      : (unionRects(visible.map(nodeBounds)) ?? (artboard ? nodeBounds(artboard) : { x: 0, y: 0, width: 100, height: 100 }));

  const iconMap = new Map(icons.map((icon) => [icon.id, icon]));
  const ordered = [...document.nodes].sort((left, right) => left.zIndex - right.zIndex);
  const parts: string[] = [];

  const artboardFill = artboard ? normalizeArtboardBackground(artboard.background) : null;
  if (artboard && options.artboardOnly && artboardFill) {
    parts.push(
      `<rect x="0" y="0" width="${bounds.width}" height="${bounds.height}" fill="${artboardFillPaint(artboardFill)}" />`,
    );
  }

  for (const node of ordered) {
    if (node.hidden || node.type === "artboard") {
      continue;
    }
    parts.push(await renderNode(node, iconMap, bounds));
  }

  if (options.includeFooter) {
    parts.push(
      `<text x="${bounds.width - 8}" y="${bounds.height - 8}" text-anchor="end" font-family="Arimo, Arial, sans-serif" font-size="8" fill="#6b7280">${FIGURE_FOOTER}</text>`,
    );
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${bounds.width}" height="${bounds.height}" viewBox="0 0 ${bounds.width} ${bounds.height}">
  <title>${escapeXml(document.name)}</title>
  <desc>${escapeXml(generateFigureCredits(document.nodes))}</desc>
  <defs>${markerDefs()}${artboardFill ? artboardFillDefMarkup(artboardFill, ARTBOARD_GRADIENT_ID) : ""}</defs>
  ${parts.join("\n  ")}
</svg>`;

  return { svg, bounds };
}

async function renderNode(
  node: CanvasNode,
  iconMap: Map<string, BioIconMetadata>,
  bounds: Rect,
): Promise<string> {
  const transform = nodeTransform(node, bounds);

  if (node.type === "bio-icon") {
    const icon = iconMap.get(node.iconId);
    if (!icon) {
      return "";
    }
    const raw = await loadIconSvg(icon.svgPath);
    const colored = applySvgColorOverrides(raw, node.fillOverride, node.strokeOverride);
    const extracted = extractSvgInner(colored);
    return `<g transform="${transform}" opacity="${node.opacity}"><svg width="${node.width}" height="${node.height}" viewBox="${extracted.viewBox}" overflow="visible">${extracted.inner}</svg></g>`;
  }

  if (node.type === "text") {
    return renderTextNode(node, transform);
  }

  if (node.type === "shape") {
    return `<g transform="${transform}" opacity="${node.opacity}">${renderShapeMarkup(node)}</g>`;
  }

  if (node.type === "image") {
    return `<g transform="${transform}" opacity="${node.opacity}"><image href="${escapeXml(node.src)}" width="${node.width}" height="${node.height}" preserveAspectRatio="none" /></g>`;
  }

  if (node.type === "group") {
    return "";
  }

  if (node.type === "pathway-connector") {
    const shifted = node.points.map((point) => ({ x: point.x - bounds.x, y: point.y - bounds.y }));
    const path = connectorPath({ ...node, points: shifted });
    const dash = dashArray(node.lineStyle, node.strokeWidth);
    return `<path d="${path}" fill="none" stroke="${node.strokeColor}" stroke-width="${node.strokeWidth}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ""} marker-start="${markerUrl(node.startMarker)}" marker-end="${markerUrl(node.endMarker)}" opacity="${node.opacity}" />`;
  }

  return "";
}

function renderTextNode(node: Extract<CanvasNode, { type: "text" }>, transform: string): string {
  const style = resolveTextStyle(node);
  const anchor = node.align === "center" ? "middle" : node.align === "right" ? "end" : "start";
  const x = textAnchorX(node, style.padding);
  const lines = layoutText(node.text, node.width, node.fontSize, node.fontWeight, {
    fontFamily: style.fontFamily,
    fontStyle: style.fontStyle,
    padding: style.padding,
    lineHeight: style.lineHeight,
  }).lines;
  const tspans = lines
    .map(
      (line, index) =>
        `<tspan x="${x}" dy="${index === 0 ? 0 : node.fontSize * style.lineHeight}">${escapeXml(line)}</tspan>`,
    )
    .join("");
  const dash = dashArray(style.borderStyle, Math.max(style.borderWidth, 1));
  const box = `<rect width="${node.width}" height="${node.height}" rx="${style.cornerRadius}" ry="${style.cornerRadius}" fill="${style.fill}" stroke="${style.borderWidth > 0 ? style.borderColor : "none"}" stroke-width="${style.borderWidth}"${style.borderWidth > 0 && dash ? ` stroke-dasharray="${dash}"` : ""} />`;
  const decoration = style.underline ? ` text-decoration="underline"` : "";
  const text = `<text x="${x}" y="${node.fontSize + style.padding}" text-anchor="${anchor}" font-family="${fontStack(style.fontFamily)}" font-size="${node.fontSize}" font-weight="${node.fontWeight}" font-style="${style.fontStyle}"${decoration} fill="${node.color}">${tspans}</text>`;
  return `<g transform="${transform}" opacity="${node.opacity}">${box}${text}</g>`;
}

function nodeTransform(node: CanvasNode, bounds: Rect): string {
  if (node.type === "pathway-connector") {
    return "";
  }
  return boxTransform(node, bounds.x, bounds.y);
}

function markerUrl(marker: string): string {
  return marker === "none" ? "" : `url(#marker-${marker})`;
}

function markerDefs(): string {
  return `
    <marker id="marker-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" />
    </marker>
    <marker id="marker-t-bar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 9 1 L 9 9" stroke="context-stroke" stroke-width="1.8" />
    </marker>
    <marker id="marker-circle" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <circle cx="5" cy="5" r="3.2" fill="context-stroke" />
    </marker>`;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
