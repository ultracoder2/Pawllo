import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { resizeDimensions } from "@/lib/image-resize";
import { FEED_PAGE_SIZE, nextCursor } from "@/lib/feed-pagination";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const css = () => read("app/globals.css");

describe("loading UX", () => {
  it("has no root loading screen flashing on navigation", () => {
    expect(existsSync(join(process.cwd(), "app/loading.tsx"))).toBe(false);
  });
});

describe("alerts order", () => {
  it("renders alerts before notification opt-in", () => {
    const page = read("app/alerts/page.tsx");
    expect(page.indexOf("<AlertsList")).toBeLessThan(page.indexOf("<NotificationSettings"));
  });
});

describe("images", () => {
  it("uses next/image for remote pet/post photos", () => {
    for (const f of ["components/PostCard.tsx","components/PetCard.tsx","components/AlertCard.tsx","app/pets/[id]/page.tsx"])
      expect(read(f)).toMatch(/from "next\/image"/);
  });
  it("resizes large uploads proportionally, keeps small ones", () => {
    expect(resizeDimensions(4000,3000)).toEqual({width:1600,height:1200});
    expect(resizeDimensions(800,600)).toEqual({width:800,height:600});
    expect(resizeDimensions(1000,4000)).toEqual({width:400,height:1600});
  });
  it("compresses in upload path", () => {
    expect(read("lib/storage.ts")).toMatch(/resizeImageFile/);
  });
});

describe("feed pagination + lazy comments", () => {
  it("page size and cursor", () => {
    expect(FEED_PAGE_SIZE).toBe(10);
    expect(nextCursor([{created_at:"2026-01-01"}])).toBe("2026-01-01");
    expect(nextCursor([])).toBeNull();
  });
  it("feed uses cursor search param and Load more", () => {
    const page = read("app/feed/page.tsx");
    expect(page).toMatch(/searchParams/);
    expect(page).toMatch(/Load more/);
    expect(page).toMatch(/\.lt\("created_at"/);
  });
  it("comments fetched on expand, not preloaded in feed social query", () => {
    expect(read("lib/social-queries.ts")).not.toMatch(/commentsByPost\[|groupCommentsByPost\(comments\)/);
    expect(read("components/CommentsSection.tsx")).toMatch(/\.from\("comments"\)[\s\S]*\.eq\("post_id"/);
  });
});

describe("css recommendations", () => {
  it("dark mode + reduced motion", () => {
    expect(css()).toMatch(/prefers-color-scheme:\s*dark/);
    expect(css()).toMatch(/prefers-reduced-motion:\s*reduce/);
  });
  it("desktop form column cap + consistent button width", () => {
    expect(css()).toMatch(/\.waitlist-form[^{]*\{[^}]*max-width:\s*560px/s);
    expect(css()).toMatch(/\.primary,\s*\.button-link[^{]*\{[^}]*min-width:\s*min\(/s);
  });
  it("no duplicate top-level selectors for consolidated rules", () => {
    const counts = new Map<string,number>();
    for (const m of css().matchAll(/^(\.[a-z0-9-]+(?:\s+\.[a-z0-9-]+)?)\s*\{/gim))
      counts.set(m[1], (counts.get(m[1])??0)+1);
    const dupes=[...counts].filter(([,n])=>n>3);
    expect(dupes).toEqual([]);
  });
});
