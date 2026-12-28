"use client";

import { useId, useState } from "react";
import PhotoCropEditor from "@/components/PhotoCropEditor";
import type { CropAspect } from "@/lib/crop";

// Instagram-style add-photo tile: tappable rounded tile with an image +
// plus icon instead of the native "Choose file" control. The real file
// input stays in the DOM (visually hidden, keyboard-focusable via the
// label tile) so the existing upload/resize pipeline is unchanged.
// After selection the tile shows the preview; tapping again changes it.
export default function PhotoPicker({
  label,
  preview,
  previewAlt = "Photo preview",
  defaultAspect = "4:5",
  onChange,
  onPhotoSelect,
}: {
  label: string;
  preview: string | null;
  previewAlt?: string;
  defaultAspect?: CropAspect;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onPhotoSelect?: (file: File) => void;
}) {
  const id = useId();
  const [pending, setPending] = useState<File | null>(null);

  // Every upload goes through crop/zoom first (GIFs pass through so the
  // animation survives). Cancel keeps whatever was there before.
  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!file) return;
    if (!onPhotoSelect) { onChange?.(e); return; }
    if (file.type === "image/gif" || !file.type.startsWith("image/")) {
      onPhotoSelect(file);
      return;
    }
    setPending(file);
  }
  const action = preview ? "Change photo" : "Add photo";
  return (
    <div className="photo-picker">
      <span className="photo-picker-label">{label}</span>
      <label className="photo-picker-tile" htmlFor={id}>
        <input
          id={id}
          type="file"
          accept="image/*"
          className="photo-picker-input"
          aria-label={action}
          onChange={handleSelect}
        />
        {preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt={previewAlt} className="photo-picker-preview" />
            <span className="photo-picker-change">
              <PlusIcon />
              {action}
            </span>
          </>
        ) : (
          <span className="photo-picker-empty">
            <span className="photo-picker-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <circle cx="8.5" cy="10" r="1.6" />
                <path d="m5 17 4.5-4.5 3 3L16 12l3 3" />
              </svg>
              <span className="photo-picker-plus" data-testid="photo-picker-plus">
                <PlusIcon small />
              </span>
            </span>
            <span className="photo-picker-text">{action}</span>
          </span>
        )}
      </label>
      {pending && (
        <PhotoCropEditor
          file={pending}
          defaultAspect={defaultAspect}
          onCancel={() => setPending(null)}
          onConfirm={(file) => {
            setPending(null);
            onPhotoSelect?.(file);
          }}
        />
      )}
    </div>
  );
}

function PlusIcon({ small = false }: { small?: boolean }) {
  const size = small ? 14 : 16;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
