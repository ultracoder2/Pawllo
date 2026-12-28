// Hand-rolled crop math for the photo editor (no dependency).
// Model: the crop window is viewW x viewH CSS px. The image is scaled by
// coverScale * zoom so it always covers the window, and positioned by an
// offset (top-left, <= 0) that is clamped so no empty space shows.
export type CropAspect = "4:5" | "1:1" | "original";
export type Offset = { x: number; y: number };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export function clampZoom(z: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
}

export function aspectValue(aspect: CropAspect, imgW: number, imgH: number): number {
  if (aspect === "1:1") return 1;
  if (aspect === "4:5") return 4 / 5;
  return imgW / imgH;
}

export function coverScale(viewW: number, viewH: number, imgW: number, imgH: number): number {
  return Math.max(viewW / imgW, viewH / imgH);
}

function scaledSize(viewW: number, viewH: number, imgW: number, imgH: number, zoom: number) {
  const s = coverScale(viewW, viewH, imgW, imgH) * clampZoom(zoom);
  return { scale: s, w: imgW * s, h: imgH * s };
}

export function clampOffset(
  offset: Offset, viewW: number, viewH: number, imgW: number, imgH: number, zoom: number
): Offset {
  const { w, h } = scaledSize(viewW, viewH, imgW, imgH, zoom);
  return {
    x: Math.min(0, Math.max(viewW - w, offset.x)),
    y: Math.min(0, Math.max(viewH - h, offset.y)),
  };
}

export function centeredOffset(
  viewW: number, viewH: number, imgW: number, imgH: number, zoom: number
): Offset {
  const { w, h } = scaledSize(viewW, viewH, imgW, imgH, zoom);
  return clampOffset({ x: (viewW - w) / 2, y: (viewH - h) / 2 }, viewW, viewH, imgW, imgH, zoom);
}

export function cropSourceRect(opts: {
  viewW: number; viewH: number; imgW: number; imgH: number; zoom: number; offset: Offset;
}): { x: number; y: number; width: number; height: number } {
  const { viewW, viewH, imgW, imgH, zoom } = opts;
  const { scale } = scaledSize(viewW, viewH, imgW, imgH, zoom);
  const offset = clampOffset(opts.offset, viewW, viewH, imgW, imgH, zoom);
  const width = Math.min(imgW, viewW / scale);
  const height = Math.min(imgH, viewH / scale);
  return {
    x: Math.min(imgW - width, Math.max(0, -offset.x / scale)),
    y: Math.min(imgH - height, Math.max(0, -offset.y / scale)),
    width,
    height,
  };
}

// Export at source resolution, capped like the resize pipeline (1600px).
export function exportDimensions(
  rect: { width: number; height: number }, max = 1600
): { width: number; height: number } {
  const s = Math.min(1, max / Math.max(rect.width, rect.height));
  return {
    width: Math.max(1, Math.round(rect.width * s)),
    height: Math.max(1, Math.round(rect.height * s)),
  };
}

// Render the crop to a JPEG File via canvas. Returns null on any failure
// so callers can fall back to the original file.
export async function renderCrop(
  img: HTMLImageElement,
  rect: { x: number; y: number; width: number; height: number },
  fileName: string
): Promise<File | null> {
  try {
    const { width, height } = exportDimensions(rect);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    if (!blob) return null;
    return new File([blob], fileName.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return null;
  }
}
