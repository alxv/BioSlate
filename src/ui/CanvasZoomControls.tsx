import { MAX_ZOOM, MIN_ZOOM } from "../document/constants";
import { useDocumentStore } from "../store/document-store";
import { fitCanvasToArtboard, zoomCanvasIn, zoomCanvasOut } from "../canvas/viewport-actions";

export function CanvasZoomControls() {
  const zoom = useDocumentStore((state) => state.document.viewport.zoom);
  const zoomPercent = Math.round(zoom * 100);
  const canZoomOut = zoom > MIN_ZOOM;
  const canZoomIn = zoom < MAX_ZOOM;

  return (
    <div
      className="absolute bottom-3 right-3 flex items-center gap-1 rounded-md bg-white/90 p-1 shadow-sm ring-1 ring-[#ddd8ce]"
      data-testid="canvas-zoom-controls"
    >
      <button
        type="button"
        data-testid="zoom-out"
        title="Zoom out (−)"
        disabled={!canZoomOut}
        onClick={zoomCanvasOut}
        className="h-7 w-7 rounded text-sm text-[#1c1917] hover:bg-black/5 disabled:opacity-40"
      >
        −
      </button>
      <span data-testid="zoom-level" className="min-w-10 text-center text-[11px] tabular-nums text-[#57534e]">
        {zoomPercent}%
      </span>
      <button
        type="button"
        data-testid="zoom-in"
        title="Zoom in (+)"
        disabled={!canZoomIn}
        onClick={zoomCanvasIn}
        className="h-7 w-7 rounded text-sm text-[#1c1917] hover:bg-black/5 disabled:opacity-40"
      >
        +
      </button>
      <button
        type="button"
        data-testid="zoom-fit"
        title="Fit artboard (0)"
        onClick={fitCanvasToArtboard}
        className="rounded px-2 py-1 text-xs text-[#1c1917] hover:bg-black/5"
      >
        Fit
      </button>
    </div>
  );
}
