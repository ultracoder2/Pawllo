"use client";

import { useEffect, useRef, useState } from "react";
import {
  aspectValue,
  centeredOffset,
  clampOffset,
  clampZoom,
  coverScale,
  cropSourceRect,
  renderCrop,
  type CropAspect,
  type Offset,
} from "@/lib/crop";

const ASPECTS: { value: CropAspect; label: string }[] = [
  { value: "4:5", label: "4:5" },
  { value: "1:1", label: "1:1" },
  { value: "original", label: "Original" },
];

// Full-screen crop sheet: drag to pan, pinch / slider / wheel to zoom,
// aspect presets. Hand-rolled canvas export (lib/crop.ts), no dependency.
export default function PhotoCropEditor({
  file,
  defaultAspect = "4:5",
  onConfirm,
  onCancel,
}: {
  file: File;
  defaultAspect?: CropAspect;
  onConfirm: (file: File) => void;
  onCancel: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [aspect, setAspect] = useState<CropAspect>(defaultAspect);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [view, setView] = useState({ w: 360, h: 450 });
  const [busy, setBusy] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  // Load the file; if it can't decode, hand the original straight back.
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setNatural({ w: img.naturalWidth, h: img.naturalHeight });
      setUrl(objectUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      onConfirm(file);
    };
    img.src = objectUrl;
    return () => URL.revokeObjectURL(objectUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  // Measure the stage so crop math uses real CSS pixels.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0) setView({ w: r.width, h: r.height });
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [natural, aspect]);

  // Re-center whenever aspect / view / image changes.
  useEffect(() => {
    if (!natural) return;
    setZoom(1);
    setOffset(centeredOffset(view.w, view.h, natural.w, natural.h, 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspect, natural]);

  useEffect(() => {
    if (!natural) return;
    setOffset((o) => clampOffset(o, view.w, view.h, natural.w, natural.h, zoom));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.w, view.h]);

  function applyZoom(next: number) {
    if (!natural) return;
    const z = clampZoom(next);
    // Zoom around the window center so the subject stays put.
    const cx = view.w / 2;
    const cy = view.h / 2;
    const ratio = z / zoom;
    setOffset((o) =>
      clampOffset(
        { x: cx - (cx - o.x) * ratio, y: cy - (cy - o.y) * ratio },
        view.w, view.h, natural.w, natural.h, z
      )
    );
    setZoom(z);
  }

  function onPointerDown(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  }
  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !natural) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current.dist > 0) applyZoom(pinch.current.zoom * (dist / pinch.current.dist));
      return;
    }
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    setOffset((o) =>
      clampOffset({ x: o.x + dx, y: o.y + dy }, view.w, view.h, natural.w, natural.h, zoom)
    );
  }
  function endPointer(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!natural) return;
    const step = e.shiftKey ? 24 : 8;
    const moves: Record<string, Offset> = {
      ArrowLeft: { x: step, y: 0 },
      ArrowRight: { x: -step, y: 0 },
      ArrowUp: { x: 0, y: step },
      ArrowDown: { x: 0, y: -step },
    };
    if (moves[e.key]) {
      e.preventDefault();
      const m = moves[e.key];
      setOffset((o) =>
        clampOffset({ x: o.x + m.x, y: o.y + m.y }, view.w, view.h, natural.w, natural.h, zoom)
      );
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      applyZoom(zoom * 1.15);
    } else if (e.key === "-") {
      e.preventDefault();
      applyZoom(zoom / 1.15);
    } else if (e.key === "Escape") {
      onCancel();
    }
  }

  async function confirm() {
    if (!natural || !imgRef.current || busy) return;
    setBusy(true);
    const rect = cropSourceRect({
      viewW: view.w, viewH: view.h, imgW: natural.w, imgH: natural.h, zoom, offset,
    });
    const cropped = await renderCrop(imgRef.current, rect, file.name);
    setBusy(false);
    onConfirm(cropped ?? file);
  }

  const ratio = natural ? aspectValue(aspect, natural.w, natural.h) : 4 / 5;
  const scale = natural ? coverScale(view.w, view.h, natural.w, natural.h) * zoom : 1;

  return (
    <div className="crop-overlay" role="dialog" aria-modal="true" aria-label="Crop photo">
      <div className="crop-sheet">
        <div className="crop-header">
          <h2>Crop photo</h2>
          <p>Drag to move, pinch or slide to zoom.</p>
        </div>
        <div
          ref={stageRef}
          className="crop-stage"
          style={{ aspectRatio: String(ratio) }}
          tabIndex={0}
          role="application"
          aria-label="Crop area. Arrow keys move the photo, plus and minus zoom."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onWheel={(e) => applyZoom(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
          onKeyDown={onKeyDown}
        >
          {url && natural && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt=""
              draggable={false}
              className="crop-image"
              style={{
                width: natural.w * scale,
                height: natural.h * scale,
                transform: `translate(${offset.x}px, ${offset.y}px)`,
              }}
            />
          )}
          <div className="crop-grid" aria-hidden="true" />
        </div>
        <div className="crop-controls">
          <div className="crop-aspects" role="group" aria-label="Aspect ratio">
            {ASPECTS.map((a) => (
              <button
                key={a.value}
                type="button"
                className="crop-aspect"
                aria-pressed={aspect === a.value}
                onClick={() => setAspect(a.value)}
              >
                {a.label}
              </button>
            ))}
          </div>
          <label className="crop-zoom">
            Zoom
            <input
              type="range"
              min={1}
              max={4}
              step={0.01}
              value={zoom}
              onChange={(e) => applyZoom(Number(e.target.value))}
            />
          </label>
          <div className="crop-actions">
            <button type="button" className="button-ghost" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="primary" disabled={!natural || busy} onClick={confirm}>
              {busy ? "Cropping…" : "Use photo"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
