import DOMPurify from "dompurify";

const FORBIDDEN_TAGS = ["script", "foreignObject"];

export function sanitizeSvgMarkup(svg: string): string {
  const sanitized = DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: FORBIDDEN_TAGS,
    FORBID_ATTR: ["onload", "onclick", "onerror"],
  });

  if (/<script[\s>]/i.test(sanitized)) {
    throw new Error("Sanitized SVG still contains a script tag.");
  }

  return sanitized;
}

export function applySvgColorOverrides(
  svg: string,
  fillOverride?: string,
  strokeOverride?: string,
): string {
  if (!fillOverride && !strokeOverride) {
    return svg;
  }

  const parser = new DOMParser();
  const document = parser.parseFromString(svg, "image/svg+xml");
  const root = document.documentElement;
  if (root.querySelector("parsererror")) {
    throw new Error("Unable to parse SVG for color override.");
  }

  const elements = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const element of elements) {
    if (fillOverride) {
      const fill = element.getAttribute("fill");
      if (fill !== "none") {
        element.setAttribute("fill", fillOverride);
      }
      rewriteStyleColor(element, "fill", fillOverride);
    }
    if (strokeOverride) {
      const stroke = element.getAttribute("stroke");
      if (stroke && stroke !== "none") {
        element.setAttribute("stroke", strokeOverride);
      }
      rewriteStyleColor(element, "stroke", strokeOverride);
    }
  }

  return root.outerHTML;
}

function rewriteStyleColor(element: Element, property: "fill" | "stroke", color: string): void {
  const style = element.getAttribute("style");
  if (!style) {
    return;
  }

  const next = style.replace(new RegExp(`${property}\\s*:\\s*([^;]+)`, "i"), (match, value: string) => {
    return value.trim() === "none" ? match : `${property}:${color}`;
  });
  element.setAttribute("style", next);
}

export function extractSvgInner(svg: string): { viewBox: string; inner: string } {
  const parser = new DOMParser();
  const document = parser.parseFromString(svg, "image/svg+xml");
  const root = document.documentElement;
  const viewBox = root.getAttribute("viewBox") ?? "0 0 64 64";
  return { viewBox, inner: root.innerHTML };
}
