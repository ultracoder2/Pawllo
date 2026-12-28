import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
const layout = readFileSync(join(process.cwd(), "app/layout.tsx"), "utf8");
const dark = css.slice(css.indexOf("prefers-color-scheme: dark"));

function lum(hex: string) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function varIn(block: string, name: string) {
  const m = block.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`missing ${name}`);
  return m[1];
}

// Arun, Dec 27 2026: "Any more bugs like that??" — sweep for the same
// white-on-white class: themed surfaces with unthemed text (and vice
// versa), plus AA contrast in BOTH modes.
describe("theme sweep: no white-on-white class bugs", () => {
  it("danger colors are themed for dark (zone was cream-on-light-pink)", () => {
    // danger vars must be redefined inside the dark block
    expect(dark).toMatch(/--danger:/);
    expect(dark).toMatch(/--danger-dark:/);
    expect(dark).toMatch(/--danger-soft:/);
    const soft = varIn(dark, "--danger-soft");
    const ink = varIn(dark, "--ink");
    const dangerDark = varIn(dark, "--danger-dark");
    const bg = varIn(dark, "--bg");
    expect(contrast(ink, soft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dangerDark, soft)).toBeGreaterThanOrEqual(4.5);
    // form-error text sits on page bg in dark
    expect(contrast(dangerDark, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("button backgrounds keep white text AA in both modes", () => {
    // Dark accent-strong is lightened for text-on-dark; buttons need
    // their own darker bg var so white label stays >= 4.5:1.
    const lightBtn = varIn(css, "--accent-button");
    const darkBtn = varIn(dark, "--accent-button");
    expect(contrast("#ffffff", lightBtn)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", darkBtn)).toBeGreaterThanOrEqual(4.5);
    expect(css).toMatch(/button\.primary,[^{]*\{[^}]*background:\s*var\(--accent-button\)/);
    expect(css).toMatch(/\.comment-send \{[^}]*background:\s*var\(--accent-button\)/);
    expect(css).toMatch(/\.sticker-coral \{ background:\s*var\(--accent-button\)/);
    const lightPink = varIn(css, "--pink-button");
    const darkPink = varIn(dark, "--pink-button");
    expect(contrast("#ffffff", lightPink)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", darkPink)).toBeGreaterThanOrEqual(4.5);
    expect(css).toMatch(/\.sticker-pink \{ background:\s*var\(--pink-button\)/);
  });

  it("forest-filled controls use dark text on lightened dark forest", () => {
    // toggle/crop/skip: white on dark --forest #5ec8bd was 2.01:1
    expect(dark).toMatch(/--on-forest:/);
    const onForest = varIn(dark, "--on-forest");
    const forest = varIn(dark, "--forest");
    expect(contrast(onForest, forest)).toBeGreaterThanOrEqual(4.5);
    expect(css).toMatch(/\.toggle\.active \{[^}]*color:\s*var\(--on-forest\)/);
    expect(css).toMatch(/\.crop-aspect\[aria-pressed="true"\] \{[^}]*color:\s*var\(--on-forest\)/);
    expect(css).toMatch(/\.skip-link \{[^}]*color:\s*var\(--on-forest\)/);
    expect(css).toMatch(/\.sticker-teal \{ background:\s*var\(--forest\); color:\s*var\(--on-forest\)/);
  });

  it("amber reminder text passes AA in light and dark", () => {
    const lightAmber = varIn(css, "--amber-strong");
    const darkAmber = varIn(dark, "--amber-strong");
    expect(contrast(lightAmber, "#fff7ec")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(darkAmber, "#171512")).toBeGreaterThanOrEqual(4.5);
    expect(css).not.toMatch(/color:\s*#b97a00/);
  });

  it("color-scheme declared for light too, theme-color per scheme", () => {
    expect(css).toMatch(/:root \{[^}]*color-scheme:\s*light/);
    expect(layout).toMatch(/prefers-color-scheme: dark/);
    expect(layout).toMatch(/prefers-color-scheme: light/);
  });

  it("selection and focus are themed/visible in both modes", () => {
    expect(css).toMatch(/::selection \{[^}]*background:\s*var\(--forest\)/);
    expect(css).toMatch(/::selection \{[^}]*color:\s*var\(--on-forest\)/);
  });

  it("no hardcoded light surfaces left unthemed", () => {
    // alert placeholder tile was #fff3df in both modes
    expect(css).not.toMatch(/background:\s*#fff3df/);
    expect(css).not.toMatch(/\.notify-card \{[^}]*#fffdf8/);
    expect(css).not.toMatch(/border-color:\s*#f3d9b8/);
    expect(css).not.toMatch(/border-color:\s*#f3c6c0/);
  });
});
