import { ZOOM_STEP } from "../document/constants";
import { useDocumentStore } from "../store/document-store";
import { fitArtboardViewport, zoomByFactor, type ViewSize } from "./camera";

const CANVAS_SELECTOR = '[data-testid="bioslate-canvas"]';

function canvasViewSize(): ViewSize | null {
  const canvas = document.querySelector(CANVAS_SELECTOR);
  if (!(canvas instanceof SVGSVGElement)) {
    return null;
  }
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 40 || rect.height < 40) {
    return null;
  }
  return { width: rect.width, height: rect.height };
}

export function zoomCanvas(factor: number): void {
  const viewSize = canvasViewSize();
  if (!viewSize) {
    return;
  }
  const store = useDocumentStore.getState();
  store.setViewport(zoomByFactor(store.document.viewport, factor, viewSize));
}

export function zoomCanvasIn(): void {
  zoomCanvas(ZOOM_STEP);
}

export function zoomCanvasOut(): void {
  zoomCanvas(1 / ZOOM_STEP);
}

export function fitCanvasToArtboard(): void {
  const viewSize = canvasViewSize();
  if (!viewSize) {
    return;
  }
  const store = useDocumentStore.getState();
  const artboard = store.document.nodes.find((node) => node.type === "artboard");
  if (!artboard || artboard.type !== "artboard") {
    return;
  }
  store.setViewport(fitArtboardViewport(artboard, viewSize));
}
