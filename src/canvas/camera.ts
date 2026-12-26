import type { Point, ViewportState } from "../types/bioslate";
import { FIT_PADDING_PX, clampZoom } from "../document/constants";

export interface ViewSize {
  width: number;
  height: number;
}

export interface ArtboardFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function screenToWorld(point: Point, viewport: ViewportState): Point {
  return {
    x: (point.x - viewport.panX) / viewport.zoom,
    y: (point.y - viewport.panY) / viewport.zoom,
  };
}

export function worldToScreen(point: Point, viewport: ViewportState): Point {
  return {
    x: point.x * viewport.zoom + viewport.panX,
    y: point.y * viewport.zoom + viewport.panY,
  };
}

export function clientPoint(event: { clientX: number; clientY: number }, element: Element): Point {
  const rect = element.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

export function zoomAtScreenPoint(viewport: ViewportState, nextZoom: number, screenPoint: Point): ViewportState {
  const zoom = clampZoom(nextZoom);
  const world = screenToWorld(screenPoint, viewport);
  return {
    zoom,
    panX: screenPoint.x - world.x * zoom,
    panY: screenPoint.y - world.y * zoom,
  };
}

export function zoomByFactor(viewport: ViewportState, factor: number, viewSize: ViewSize): ViewportState {
  return zoomAtScreenPoint(viewport, viewport.zoom * factor, {
    x: viewSize.width / 2,
    y: viewSize.height / 2,
  });
}

export function fitArtboardViewport(
  artboard: ArtboardFrame,
  viewSize: ViewSize,
  padding = FIT_PADDING_PX,
): ViewportState {
  const zoom = clampZoom(
    Math.min((viewSize.width - padding * 2) / artboard.width, (viewSize.height - padding * 2) / artboard.height),
  );
  return {
    zoom,
    panX: (viewSize.width - artboard.width * zoom) / 2 - artboard.x * zoom,
    panY: (viewSize.height - artboard.height * zoom) / 2 - artboard.y * zoom,
  };
}
