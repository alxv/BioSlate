import { useState } from "react";
import type { BioIconMetadata } from "../types/bioslate";
import { generateFigureCredits } from "../export/credits";
import { exportPdf } from "../export/pdf-export";
import { exportPng } from "../export/png-export";
import { serializeDocumentSvg } from "../export/svg-export";
import { downloadTextFile } from "../persist/storage";
import { useDocumentStore } from "../store/document-store";

interface ExportModalProps {
  icons: BioIconMetadata[];
  onClose: () => void;
}

export function ExportModal({ icons, onClose }: ExportModalProps) {
  const documentState = useDocumentStore((state) => state.document);
  const [dpi, setDpi] = useState<300 | 600>(300);
  const [background, setBackground] = useState<"white" | "transparent">("white");
  const [includeFooter, setIncludeFooter] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const credits = generateFigureCredits(documentState.nodes);

  async function exportSvg() {
    const { svg } = await serializeDocumentSvg(documentState, icons, { includeFooter, artboardOnly: true });
    downloadTextFile(`${slug(documentState.name)}.svg`, svg, "image/svg+xml");
  }

  async function exportRaster() {
    const { svg, bounds } = await serializeDocumentSvg(documentState, icons, { includeFooter, artboardOnly: true });
    await exportPng(svg, bounds.width, bounds.height, dpi, background, `${slug(documentState.name)}-${dpi}dpi.png`);
  }

  async function exportVectorPdf() {
    const { svg, bounds } = await serializeDocumentSvg(documentState, icons, { includeFooter, artboardOnly: true });
    await exportPdf(svg, bounds.width, bounds.height, `${slug(documentState.name)}.pdf`);
  }

  async function run(action: () => Promise<void>) {
    try {
      setError(null);
      await action();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Export failed.");
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/30" data-testid="export-modal">
      <div className="w-[420px] rounded-xl bg-[#f7f4ee] p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Export figure</h2>
          <button type="button" onClick={onClose} className="text-sm text-[#78716c]">
            Close
          </button>
        </div>
        <div className="space-y-3 text-sm">
          <label className="flex items-center gap-2">
            PNG DPI
            <select
              value={dpi}
              onChange={(event) => setDpi(Number(event.target.value) as 300 | 600)}
              className="rounded border border-[#d6d1c7] bg-white px-2 py-1"
            >
              <option value={300}>300</option>
              <option value={600}>600</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            PNG background
            <select
              value={background}
              onChange={(event) => setBackground(event.target.value as "white" | "transparent")}
              className="rounded border border-[#d6d1c7] bg-white px-2 py-1"
            >
              <option value="white">White</option>
              <option value="transparent">Transparent</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={includeFooter}
              onChange={(event) => setIncludeFooter(event.target.checked)}
            />
            Include “Created with BioSlate (Open-Source)” subtle footer
          </label>
          <p className="rounded bg-white p-2 text-xs text-[#57534e]">{credits}</p>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button" data-testid="export-svg" className="rounded bg-[#0f6e6b] px-3 py-1.5 text-white" onClick={() => run(exportSvg)}>
              SVG
            </button>
            <button type="button" data-testid="export-png" className="rounded bg-[#0f6e6b] px-3 py-1.5 text-white" onClick={() => run(exportRaster)}>
              PNG
            </button>
            <button type="button" data-testid="export-pdf" className="rounded bg-[#0f6e6b] px-3 py-1.5 text-white" onClick={() => run(exportVectorPdf)}>
              PDF
            </button>
            <button
              type="button"
              data-testid="copy-credits"
              className="rounded border border-[#d6d1c7] bg-white px-3 py-1.5"
              onClick={() => navigator.clipboard.writeText(credits)}
            >
              Copy Figure Credits
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "bioslate-figure";
}
