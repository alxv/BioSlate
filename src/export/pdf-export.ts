import { jsPDF } from "jspdf";
import "svg2pdf.js";
import { pxToMm } from "../document/constants";
import { TEXT_FONTS } from "../document/fonts";

const PDF_STYLES = [
  { key: "regular", style: "normal" },
  { key: "bold", style: "bold" },
  { key: "italic", style: "italic" },
  { key: "boldItalic", style: "bolditalic" },
] as const;

export async function exportPdf(svgMarkup: string, widthPx: number, heightPx: number, filename: string): Promise<void> {
  const widthMm = pxToMm(widthPx);
  const heightMm = pxToMm(heightPx);
  const host = window.document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-10000px";
  host.innerHTML = svgMarkup;
  window.document.body.append(host);

  const svg = host.querySelector("svg");
  if (!svg) {
    host.remove();
    throw new Error("PDF export could not find an SVG root.");
  }

  try {
    const pdf = new jsPDF({
      orientation: widthMm >= heightMm ? "landscape" : "portrait",
      unit: "mm",
      format: [widthMm, heightMm],
    });
    await embedTextFonts(pdf);
    pdf.setFont("Arimo", "normal");
    await pdf.svg(svg, { x: 0, y: 0, width: widthMm, height: heightMm });
    pdf.save(filename);
  } finally {
    host.remove();
  }
}

async function embedTextFonts(pdf: jsPDF): Promise<void> {
  for (const font of TEXT_FONTS) {
    for (const face of PDF_STYLES) {
      const vfsName = font.pdfFiles[face.key];
      const response = await fetch(`/fonts/${vfsName}`);
      if (!response.ok) {
        throw new Error(`Unable to load ${vfsName} for PDF export.`);
      }
      pdf.addFileToVFS(vfsName, arrayBufferToBase64(await response.arrayBuffer()));
      pdf.addFont(vfsName, font.id, face.style);
    }
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary);
}
