import type { BioslateDocument, CanvasNode } from "../types/bioslate";
import { SCHEMA_VERSION } from "./constants";
import { normalizeArtboardBackground } from "./artboard-fill";
import { createEmptyDocument } from "./factory";
import { fittedTextWidth, isUnwrappedText, layoutText } from "./text-layout";
import { resolveTextStyle } from "./text-style";

export function serializeProject(document: BioslateDocument): string {
  return `${JSON.stringify(document, null, 2)}\n`;
}

export const INVALID_PROJECT_MESSAGE = "This file is not a valid BioSlate project.";

export function parseProject(raw: string): BioslateDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(INVALID_PROJECT_MESSAGE);
  }
  if (!isDocument(parsed)) {
    throw new Error(INVALID_PROJECT_MESSAGE);
  }
  return normalizeDocument(parsed);
}

export function projectFileErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return "Unable to open the project.";
}

function normalizeDocument(document: BioslateDocument): BioslateDocument {
  return {
    ...document,
    nodes: document.nodes.map((node) => {
      if (node.type === "artboard") {
        return {
          ...node,
          background: normalizeArtboardBackground(node.background),
        };
      }
      if (node.type === "image") {
        return {
          ...node,
          src: typeof node.src === "string" ? node.src : "",
          lockAspect: node.lockAspect !== false,
        };
      }
      if (node.type !== "text") {
        return node;
      }
      const style = resolveTextStyle(node);
      const options = {
        fontFamily: style.fontFamily,
        fontStyle: style.fontStyle,
        padding: style.padding,
        lineHeight: style.lineHeight,
      };
      const legacyPanelLabel = node.name.startsWith("Panel ") && node.width === 36 && node.align === "left";
      const autoWidth =
        legacyPanelLabel ||
        (node.autoWidth ??
          (node.align === "left" && isUnwrappedText(node.text, node.width, node.fontSize, node.fontWeight, options)));
      const width = autoWidth ? fittedTextWidth(node.text, node.fontSize, node.fontWeight, options) : node.width;
      const layout = layoutText(node.text, width, node.fontSize, node.fontWeight, options);
      return {
        ...node,
        ...style,
        autoWidth,
        width,
        height: Math.max(node.height, layout.height),
      };
    }),
  };
}

export function cloneDocument(document: BioslateDocument): BioslateDocument {
  return structuredClone(document);
}

export function cloneDocumentForEdit(document: BioslateDocument): BioslateDocument {
  return {
    ...document,
    nodes: document.nodes.slice(),
    artboards: document.artboards.slice(),
    viewport: { ...document.viewport },
  };
}

function isDocument(value: unknown): value is BioslateDocument {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<BioslateDocument>;
  return (
    candidate.schemaVersion === SCHEMA_VERSION &&
    typeof candidate.name === "string" &&
    Array.isArray(candidate.nodes) &&
    candidate.nodes.every(isCanvasNode) &&
    Array.isArray(candidate.artboards) &&
    Boolean(candidate.viewport)
  );
}

function isCanvasNode(value: unknown): value is CanvasNode {
  if (!value || typeof value !== "object") {
    return false;
  }
  const node = value as Partial<CanvasNode>;
  return typeof node.nodeId === "string" && typeof node.type === "string";
}

export function ensureDocument(value: BioslateDocument | null): BioslateDocument {
  return value ?? createEmptyDocument();
}
