import { describe, it, expect } from "vitest";
import {
  coverScale,
  clampOffset,
  centeredOffset,
  cropSourceRect,
  exportDimensions,
  clampZoom,
  aspectValue,
} from "@/lib/crop";

describe("crop math", () => {
  it("coverScale covers the window in both dimensions", () => {
    // 4000x3000 image into 360x450 (4:5) window: height drives
    expect(coverScale(360, 450, 4000, 3000)).toBeCloseTo(0.15);
    // portrait image into square: width drives
    expect(coverScale(360, 360, 2000, 4000)).toBeCloseTo(0.18);
  });

  it("centeredOffset centers the scaled image", () => {
    const o = centeredOffset(360, 450, 4000, 3000, 1);
    expect(o.x).toBeCloseTo((360 - 4000 * 0.15) / 2);
    expect(o.y).toBeCloseTo(0);
  });

  it("clampOffset never reveals empty space", () => {
    // scaled image 600x450 in 360x450 window: x in [-240, 0], y = 0
    expect(clampOffset({ x: 50, y: 20 }, 360, 450, 4000, 3000, 1)).toEqual({ x: 0, y: 0 });
    expect(clampOffset({ x: -999, y: -10 }, 360, 450, 4000, 3000, 1)).toEqual({ x: -240, y: 0 });
    // zoomed in: more pan room both axes
    const o = clampOffset({ x: -9999, y: -9999 }, 360, 450, 4000, 3000, 2);
    expect(o.x).toBeCloseTo(360 - 1200);
    expect(o.y).toBeCloseTo(450 - 900);
  });

  it("cropSourceRect maps window back to source pixels", () => {
    const r = cropSourceRect({
      viewW: 360, viewH: 450, imgW: 4000, imgH: 3000, zoom: 1,
      offset: centeredOffset(360, 450, 4000, 3000, 1),
    });
    expect(r.height).toBeCloseTo(3000);
    expect(r.width).toBeCloseTo(2400); // 4:5 of 3000
    expect(r.x).toBeCloseTo(800);
    expect(r.y).toBeCloseTo(0);
    // zoom 2 halves the source rect
    const r2 = cropSourceRect({
      viewW: 360, viewH: 450, imgW: 4000, imgH: 3000, zoom: 2,
      offset: centeredOffset(360, 450, 4000, 3000, 2),
    });
    expect(r2.width).toBeCloseTo(1200);
    expect(r2.height).toBeCloseTo(1500);
  });

  it("cropSourceRect stays inside the image even with extreme offsets", () => {
    const r = cropSourceRect({
      viewW: 360, viewH: 360, imgW: 1000, imgH: 1000, zoom: 1,
      offset: { x: -99999, y: 99999 },
    });
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.y).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width).toBeLessThanOrEqual(1000.001);
    expect(r.y + r.height).toBeLessThanOrEqual(1000.001);
  });

  it("exportDimensions caps longest side at 1600, never upscales", () => {
    expect(exportDimensions({ width: 2400, height: 3000 })).toEqual({ width: 1280, height: 1600 });
    expect(exportDimensions({ width: 800, height: 1000 })).toEqual({ width: 800, height: 1000 });
  });

  it("clampZoom bounds 1..4", () => {
    expect(clampZoom(0.2)).toBe(1);
    expect(clampZoom(9)).toBe(4);
    expect(clampZoom(2)).toBe(2);
  });

  it("aspectValue resolves presets and original", () => {
    expect(aspectValue("1:1", 4000, 3000)).toBe(1);
    expect(aspectValue("4:5", 4000, 3000)).toBeCloseTo(0.8);
    expect(aspectValue("original", 4000, 3000)).toBeCloseTo(4 / 3);
  });
});
