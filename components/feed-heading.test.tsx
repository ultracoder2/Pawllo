import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Arun, Dec 27 2026: "On Feed screen, i dont need feed text above."
// Nav already labels the screen; visible "Feed" heading wastes space
// (de-box direction). Keep an h1 for screen readers, visually hidden.
const feedPage = readFileSync(
  path.join(process.cwd(), "app/feed/page.tsx"),
  "utf8"
);
const css = readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");

describe("feed heading", () => {
  it("has no visible bare Feed h1", () => {
    expect(feedPage).not.toMatch(/<h1>Feed<\/h1>/);
  });

  it("keeps a visually-hidden h1 for screen readers", () => {
    expect(feedPage).toMatch(/<h1 className="visually-hidden">Feed<\/h1>/);
  });

  it("visually-hidden utility removes it from layout but not AT", () => {
    const body = css.match(/\.visually-hidden\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(body).toMatch(/position:\s*absolute/);
    expect(body).toMatch(/width:\s*1px/);
    expect(body).toMatch(/height:\s*1px/);
    expect(body).toMatch(/overflow:\s*hidden/);
    expect(body).toMatch(/clip-path:\s*inset\(50%\)/);
    expect(body).not.toMatch(/display:\s*none/);
  });
});
