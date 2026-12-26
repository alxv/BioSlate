import Fuse from "fuse.js";
import type { BioIconMetadata, IconCategory } from "../types/bioslate";
import { sanitizeSvgMarkup } from "./sanitize";

const svgCache = new Map<string, Promise<string>>();

export async function loadIconIndex(): Promise<BioIconMetadata[]> {
  const response = await fetch("/assets/icons-index.json");
  if (!response.ok) {
    throw new Error("Unable to load the scientific icon index.");
  }
  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Icon index is not a list.");
  }
  return data as BioIconMetadata[];
}

export function createIconSearch(icons: BioIconMetadata[]): Fuse<BioIconMetadata> {
  return new Fuse(icons, {
    keys: ["name", "tags", "category"],
    threshold: 0.34,
    ignoreLocation: true,
  });
}

export function filterIcons(
  icons: BioIconMetadata[],
  fuse: Fuse<BioIconMetadata>,
  query: string,
  category: IconCategory | "All",
): BioIconMetadata[] {
  const searched = query.trim() ? fuse.search(query.trim()).map((result) => result.item) : icons;
  if (category === "All") {
    return searched;
  }
  return searched.filter((icon) => icon.category === category);
}

export function loadIconSvg(svgPath: string): Promise<string> {
  const cached = svgCache.get(svgPath);
  if (cached) {
    return cached;
  }

  const request = fetch(svgPath)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Unable to load icon SVG at ${svgPath}`);
      }
      return sanitizeSvgMarkup(await response.text());
    })
    .catch((error: unknown) => {
      svgCache.delete(svgPath);
      throw error;
    });

  svgCache.set(svgPath, request);
  return request;
}
