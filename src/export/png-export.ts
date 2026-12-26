import { CSS_PX_PER_INCH, MAX_PNG_PIXELS } from "../document/constants";
import { downloadBlob } from "../persist/storage";

export async function exportPng(
  svg: string,
  width: number,
  height: number,
  dpi: 300 | 600,
  background: "white" | "transparent",
  filename: string,
): Promise<void> {
  const scale = dpi / CSS_PX_PER_INCH;
  const pixelWidth = Math.round(width * scale);
  const pixelHeight = Math.round(height * scale);
  if (pixelWidth * pixelHeight > MAX_PNG_PIXELS) {
    throw new Error(
      `PNG export at ${dpi} DPI would be ${pixelWidth}×${pixelHeight}px, which exceeds the browser memory budget.`,
    );
  }

  const canvas = window.document.createElement("canvas");
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Unable to create an offscreen canvas for PNG export.");
  }

  if (background === "white") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, pixelWidth, pixelHeight);
  }

  const image = await loadSvgImage(svg);
  context.drawImage(image, 0, 0, pixelWidth, pixelHeight);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (!result) {
        reject(new Error("PNG encoding failed."));
        return;
      }
      resolve(result);
    }, "image/png");
  });

  downloadBlob(filename, blob);
}

function loadSvgImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unable to rasterize the SVG for PNG export."));
    };
    image.src = url;
  });
}
