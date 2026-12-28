import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

// Arun, Dec 27 2026: dark mode comment box was white with white typed
// text. Cause: form-specific rules hardcoded background:#fff, beating
// the dark-mode element rule, while text used dark --ink (cream).
describe("dark mode form controls", () => {
  it("no form control hardcodes a white background", () => {
    const offenders = css
      .split("\n")
      .filter(
        (l) =>
          /(input|textarea|select)/.test(l) === false &&
          /background:\s*#fff(f|df8)?\b/.test(l)
      );
    // Direct checks on the known form rules
    expect(css).not.toMatch(/\.comment-form-row input \{[^}]*background:\s*#fff/);
    expect(css).not.toMatch(/\.alert-search input \{[^}]*background:\s*#fff/);
    expect(css).not.toMatch(/\.notify-fields (input|select)[^{]*\{[^}]*background:\s*#fff/);
    expect(css).not.toMatch(/\.reminder-form (input|select|textarea)[^{]*\{[^}]*background:\s*#fff/);
    expect(offenders.length).toBeLessThanOrEqual(3); // google btn etc.
  });

  it("all form controls use theme surface/ink + caret + placeholder", () => {
    expect(css).toMatch(/input, select, textarea \{[^}]*background:\s*var\(--surface\)/);
    expect(css).toMatch(/input, select, textarea \{[^}]*color:\s*var\(--ink\)/);
    expect(css).toMatch(/caret-color:\s*var\(--ink\)/);
    expect(css).toMatch(/::placeholder \{[^}]*color:\s*var\(--muted\)/);
  });

  it("dark block sets color-scheme and themed controls with specificity", () => {
    const dark = css.slice(css.indexOf("prefers-color-scheme: dark"));
    expect(dark).toMatch(/color-scheme:\s*dark/);
    // class-level selectors so they beat form-specific light rules
    expect(dark).toMatch(/\.comment-form-row input/);
    expect(dark).toMatch(/\.alert-search input/);
    expect(dark).toMatch(/background:\s*var\(--surface\)/);
    expect(dark).toMatch(/::placeholder/);
  });

  it("autofill does not force white/yellow in dark", () => {
    expect(css).toMatch(/:-webkit-autofill/);
  });

  it("other white surfaces are themed (follow btn, reminder, install)", () => {
    expect(css).not.toMatch(/\.follow-button-following \{[^}]*background:\s*#fff/);
    expect(css).not.toMatch(/\.reminder-card \{[^}]*background:\s*#fff/);
    expect(css).not.toMatch(/\.install-banner \{[^}]*background:\s*#fffdf8/);
  });
});
