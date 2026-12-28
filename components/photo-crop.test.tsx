import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import PhotoPicker from "@/components/PhotoPicker";
import { readFileSync } from "fs";
import { join } from "path";

afterEach(cleanup);
const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

// jsdom has no image decoding / canvas: stub the pieces the editor uses.
beforeEach(() => {
  vi.stubGlobal("URL", {
    ...URL,
    createObjectURL: vi.fn(() => "blob:fake"),
    revokeObjectURL: vi.fn(),
  });
  // Image loads instantly with fixed natural size
  class FakeImage {
    naturalWidth = 4000;
    naturalHeight = 3000;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_v: string) {
      queueMicrotask(() => this.onload?.());
    }
  }
  vi.stubGlobal("Image", FakeImage);
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    drawImage: vi.fn(),
  })) as never;
  HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
    cb(new Blob(["cropped"], { type: "image/jpeg" }));
  };
});

function pick(file: File) {
  const input = document.querySelector("input.photo-picker-input")!;
  fireEvent.change(input, { target: { files: [file] } });
}

describe("PhotoPicker crop flow", () => {
  it("selecting a photo opens the crop editor instead of handing file straight up", async () => {
    const onPhotoSelect = vi.fn();
    render(<PhotoPicker label="Photo" preview={null} onPhotoSelect={onPhotoSelect} />);
    pick(new File(["x"], "truffle.jpg", { type: "image/jpeg" }));
    expect(await screen.findByRole("dialog", { name: /crop/i })).toBeInTheDocument();
    expect(onPhotoSelect).not.toHaveBeenCalled();
    // zoom slider + aspect presets + confirm/cancel
    expect(screen.getByRole("slider", { name: /zoom/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "4:5" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1:1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /original/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /use photo/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
  });

  it("confirm hands the cropped JPEG file up and closes the editor", async () => {
    const onPhotoSelect = vi.fn();
    render(<PhotoPicker label="Photo" preview={null} onPhotoSelect={onPhotoSelect} />);
    pick(new File(["x"], "truffle.png", { type: "image/png" }));
    fireEvent.click(await screen.findByRole("button", { name: /use photo/i }));
    await waitFor(() => expect(onPhotoSelect).toHaveBeenCalledTimes(1));
    const file = onPhotoSelect.mock.calls[0][0] as File;
    expect(file.type).toBe("image/jpeg");
    expect(file.name).toBe("truffle.jpg");
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: /crop/i })).not.toBeInTheDocument()
    );
  });

  it("cancel closes the editor and hands nothing up (previous state kept)", async () => {
    const onPhotoSelect = vi.fn();
    render(<PhotoPicker label="Photo" preview="blob:old" onPhotoSelect={onPhotoSelect} />);
    pick(new File(["x"], "waffle.jpg", { type: "image/jpeg" }));
    fireEvent.click(await screen.findByRole("button", { name: /cancel/i }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: /crop/i })).not.toBeInTheDocument()
    );
    expect(onPhotoSelect).not.toHaveBeenCalled();
    expect(screen.getByAltText(/preview/i)).toHaveAttribute("src", "blob:old");
  });

  it("GIFs skip the editor (animation preserved) and pass straight through", async () => {
    const onPhotoSelect = vi.fn();
    render(<PhotoPicker label="Photo" preview={null} onPhotoSelect={onPhotoSelect} />);
    const gif = new File(["x"], "zoomies.gif", { type: "image/gif" });
    pick(gif);
    await waitFor(() => expect(onPhotoSelect).toHaveBeenCalledWith(gif));
    expect(screen.queryByRole("dialog", { name: /crop/i })).not.toBeInTheDocument();
  });

  it("default aspect prop is preselected (post 4:5, profile 1:1)", async () => {
    render(<PhotoPicker label="Photo" preview={null} defaultAspect="1:1" onPhotoSelect={() => {}} />);
    pick(new File(["x"], "truffle.jpg", { type: "image/jpeg" }));
    const square = await screen.findByRole("button", { name: "1:1" });
    expect(square).toHaveAttribute("aria-pressed", "true");
  });

  it("editor CSS: full-screen sheet, touch-action none stage, bounded width", () => {
    expect(css).toMatch(/\.crop-overlay\s*\{[^}]*position:\s*fixed/);
    expect(css).toMatch(/\.crop-stage\s*\{[^}]*touch-action:\s*none/);
    expect(css).toMatch(/\.crop-sheet\s*\{[^}]*max-width:\s*100%/);
  });
});
