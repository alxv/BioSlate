import { describe, expect, it } from "vitest";
import { MAX_ZOOM, MIN_ZOOM } from "../document/constants";
import { createArtboard } from "../document/factory";
import { fitArtboardViewport, screenToWorld, zoomAtScreenPoint, zoomByFactor } from "./camera";

describe("canvas viewport", () => {
  it("keeps the world point under the cursor when zooming", () => {
    const viewport = { panX: 40, panY: 24, zoom: 1 };
    const cursor = { x: 200, y: 160 };
    const worldBefore = screenToWorld(cursor, viewport);
    const next = zoomAtScreenPoint(viewport, 1.5, cursor);
    const worldAfter = screenToWorld(cursor, next);

    expect(next.zoom).toBe(1.5);
    expect(worldAfter.x).toBeCloseTo(worldBefore.x);
    expect(worldAfter.y).toBeCloseTo(worldBefore.y);
  });

  it("zooms around the canvas center", () => {
    const viewport = { panX: 10, panY: 20, zoom: 1 };
    const viewSize = { width: 400, height: 300 };
    const center = { x: 200, y: 150 };
    const worldBefore = screenToWorld(center, viewport);
    const next = zoomByFactor(viewport, 1.2, viewSize);
    const worldAfter = screenToWorld(center, next);

    expect(next.zoom).toBeCloseTo(1.2);
    expect(worldAfter.x).toBeCloseTo(worldBefore.x);
    expect(worldAfter.y).toBeCloseTo(worldBefore.y);
  });

  it("clamps zoom to the allowed range", () => {
    const viewport = { panX: 0, panY: 0, zoom: MAX_ZOOM };
    expect(zoomByFactor(viewport, 2, { width: 400, height: 300 }).zoom).toBe(MAX_ZOOM);
    expect(zoomByFactor({ ...viewport, zoom: MIN_ZOOM }, 0.5, { width: 400, height: 300 }).zoom).toBe(MIN_ZOOM);
  });

  it("fits the artboard in the canvas with padding", () => {
    const artboard = createArtboard("nature-double");
    const viewSize = { width: 800, height: 600 };
    const fitted = fitArtboardViewport(artboard, viewSize, 48);
    const expectedZoom = Math.min((800 - 96) / artboard.width, (600 - 96) / artboard.height);

    expect(fitted.zoom).toBeCloseTo(expectedZoom);
    expect(fitted.panX).toBeCloseTo((800 - artboard.width * fitted.zoom) / 2 - artboard.x * fitted.zoom);
    expect(fitted.panY).toBeCloseTo((600 - artboard.height * fitted.zoom) / 2 - artboard.y * fitted.zoom);
  });
});
