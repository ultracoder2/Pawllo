import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Arun, Dec 27 2026: gap between pet name (e.g. Rambo) and the
// breed/location line below it in the feed feels too large.
// Root cause: body line-height 1.6 inherited into name/meta stacks,
// plus min-height:44px on the name link inflating its line box.
// Tighten consistently: post header, pet card, alert card, profile.
// Tap target stays >=44px via the whole header/row, not the name line.
const css = readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");

// Last matching rule wins in the cascade for these plain selectors.
function lastRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...css.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "g"))];
  return matches.length ? matches[matches.length - 1][1] : "";
}

describe("name/meta header spacing", () => {
  it("post header name and meta use tight line-height", () => {
    expect(lastRule(".post-header a")).toMatch(/line-height:\s*1\.15/);
    expect(lastRule(".post-header .stub-note")).toMatch(/line-height:\s*1\.25/);
  });

  it("post header name link no longer inflates the stack to 44px", () => {
    const body = lastRule(".post-header a");
    expect(body).not.toMatch(/min-height:\s*44px/);
    // Header row itself keeps a comfortable tap area.
    expect(lastRule(".post-header")).toMatch(/min-height:\s*44px/);
  });

  it("pet card name/meta stack is tight", () => {
    expect(lastRule(".pet-row-main a")).toMatch(/line-height:\s*1\.15/);
    expect(lastRule(".pet-row-main .stub-note")).toMatch(/line-height:\s*1\.25/);
  });

  it("alert card title/meta stack is tight", () => {
    expect(lastRule(".alert-card-title h2")).toMatch(/line-height:\s*1\.15/);
    expect(lastRule(".alert-meta")).toMatch(/line-height:\s*1\.3/);
  });

  it("profile hero name/meta stack is tight", () => {
    expect(lastRule(".pet-profile-body h1")).toMatch(/line-height:\s*1\.1/);
    expect(lastRule(".pet-meta li")).toMatch(/line-height:\s*1\.3/);
  });
});
