import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import PhotoPicker from "@/components/PhotoPicker";
import { readFileSync } from "fs";
import { join } from "path";

afterEach(cleanup);
const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

describe("PhotoPicker", () => {
  it("renders an add-photo tile with plus icon, no visible native choose-file", () => {
    render(<PhotoPicker label="Photo" preview={null} onChange={() => {}} />);
    expect(screen.getAllByText(/add photo/i).length).toBeGreaterThan(0);
    expect(screen.getByTestId("photo-picker-plus")).toBeInTheDocument();
    const input = document.querySelector("input.photo-picker-input") as HTMLInputElement;
    expect(input.type).toBe("file");
    expect(input.accept).toContain("image");
    expect(input.className).toContain("photo-picker-input");
  });

  it("calls onChange when a file is selected", () => {
    const onChange = vi.fn();
    render(<PhotoPicker label="Photo" preview={null} onChange={onChange} />);
    const input = document.querySelector("input.photo-picker-input")!;
    const file = new File(["x"], "truffle.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onChange).toHaveBeenCalled();
  });

  it("shows preview thumbnail with change affordance when preview set", () => {
    render(
      <PhotoPicker label="Photo" preview="blob:preview" previewAlt="Pet preview" onChange={() => {}} />
    );
    expect(screen.getByAltText("Pet preview")).toBeInTheDocument();
    expect(screen.getByText(/change photo/i)).toBeInTheDocument();
    expect(document.querySelector("input.photo-picker-input")?.getAttribute("aria-label")).toMatch(/change photo/i);
  });

  it("tile CSS: hidden input, focus-visible, bounded width", () => {
    expect(css).toMatch(/\.photo-picker-input\s*\{[^}]*position:\s*absolute/);
    expect(css).toMatch(/\.photo-picker-tile:focus-within/);
    expect(css).toMatch(/\.photo-picker-tile\s*\{[^}]*max-width:\s*100%/);
    expect(css).toMatch(/\.photo-picker-preview\s*\{[^}]*object-fit:\s*cover/);
  });
});
