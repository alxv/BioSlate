import { sanitizeSvgMarkup } from "../icons/sanitize";

const MAX_IMPORT_BYTES = 4 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/svg+xml"]);

export interface ImportedImage {
  name: string;
  src: string;
  width: number;
  height: number;
}

export function isImportableImage(file: File): boolean {
  return ACCEPTED_TYPES.has(file.type) || /\.(png|jpe?g|svg)$/i.test(file.name);
}

export async function readImportedImage(file: File): Promise<ImportedImage> {
  if (!isImportableImage(file)) {
    throw new Error("Import a PNG, JPEG, or SVG file.");
  }
  if (file.size > MAX_IMPORT_BYTES) {
    throw new Error("Imported images must be 4 MB or smaller.");
  }

  const src = file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")
    ? svgToDataUrl(sanitizeSvgMarkup(await file.text()))
    : await readFileAsDataUrl(file);
  const size = await measureImage(src);
  return {
    name: file.name.replace(/\.[^.]+$/, "") || "Imported image",
    src,
    width: size.width,
    height: size.height,
  };
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("Unable to read the imported image."));
    };
    reader.onerror = () => reject(new Error("Unable to read the imported image."));
    reader.readAsDataURL(file);
  });
}

function measureImage(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve({
        width: Math.max(1, image.naturalWidth || 160),
        height: Math.max(1, image.naturalHeight || 120),
      });
    };
    image.onerror = () => reject(new Error("Unable to decode the imported image."));
    image.src = src;
  });
}
