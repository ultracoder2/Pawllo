import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import PostCard from "@/components/PostCard";
import type { Pet, Post } from "@/lib/types";

// De-boxing (Arun, Dec 27 2026): "a lot of space going because of those
// boxes... Instagram removed that. Feed and everything should be without
// boxes." jsdom has no layout, so CSS assertions pin the de-boxed rules;
// screenshots are the visual proof. Structure test pins Instagram order:
// header -> media -> actions -> caption -> time.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => null,
}));

const css = readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");
// Only the de-box section (appended last, wins the cascade).
const debox = css.slice(css.indexOf("De-boxed layout"));

function ruleBody(src: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...src.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "g"))];
  return matches.map((m) => m[1]).join("\n");
}

describe("de-boxed layout (CSS)", () => {
  it("generic cards lose border, shadow, radius and heavy padding", () => {
    const body = ruleBody(debox, ".card");
    expect(body).toMatch(/border:\s*none/);
    expect(body).toMatch(/box-shadow:\s*none/);
    expect(body).toMatch(/border-radius:\s*0/);
    expect(body).toMatch(/background:\s*transparent/);
  });

  it("feed posts are unboxed with a divider, media full-bleed on mobile", () => {
    expect(ruleBody(debox, ".post-card")).toMatch(/padding:\s*0/);
    expect(debox).toMatch(/\.post-card[^}]*border-bottom:/s);
    // Mobile: photo bleeds past main's 1rem inline padding, square corners
    expect(debox).toMatch(
      /@media \(max-width: 720px\)[\s\S]*\.post-photo[^}]*width:\s*calc\(100% \+ 2rem\)/
    );
    expect(debox).toMatch(/\.post-photo[^}]*border-radius:\s*0/s);
  });

  it("pet rows and alert rows are divider rows, not boxes", () => {
    expect(debox).toMatch(/\.pet-row[^}]*border-bottom:/s);
    expect(ruleBody(debox, ".alert-card")).toMatch(/border-left:\s*none/);
    // Urgency survives via the MISSING sticker, not the box
    expect(debox).toMatch(/\.alert-card[^}]*border-bottom:/s);
  });

  it("reminders and comments lose their inner boxes", () => {
    expect(ruleBody(debox, ".reminder-card")).toMatch(/border:\s*none/);
    expect(ruleBody(debox, ".comment")).toMatch(/border:\s*none/);
    expect(ruleBody(debox, ".comment")).toMatch(/background:\s*transparent/);
  });

  it("login/legal keep only a slim light container", () => {
    expect(debox).toMatch(/\.auth-card,[^}]*background:\s*var\(--surface\)/s);
    expect(debox).toMatch(/\.legal-card[^}]*padding:\s*1\.25rem/s);
  });

  it("desktop column stays centered, posts not stretched full width", () => {
    expect(debox).toMatch(/\.post-card[^}]*max-width:\s*640px/s);
  });
});

describe("PostCard Instagram order", () => {
  it("header, media, actions, caption, comments", () => {
    const post = {
      id: "post1",
      pet_id: "pet1",
      image_url: "https://example.com/x.jpg",
      caption: "Sunbeam secured",
      created_at: "2026-12-27T14:00:00Z",
    } as Post;
    const pet = {
      id: "pet1",
      name: "Truffle",
      photo_url: null,
      breed: "Chihuahua",
      city: "Hamilton, NJ",
    } as Pick<Pet, "id" | "name" | "photo_url" | "breed" | "city">;
    const { container } = render(
      <PostCard
        post={post}
        pet={pet}
        showHeader
        userId={null}
        social={{ likeCount: 2, likedByViewer: false, commentCount: 0 }}
      />
    );
    const article = container.querySelector("article.post-card")!;
    const order = [...article.children].map((el) => el.className);
    expect(order[0]).toContain("post-header");
    expect(order[1]).toContain("post-photo");
    expect(order[2]).toContain("comments");
    // Inside: actions row, then caption, then comments affordance
    const social = article.children[2].innerHTML;
    expect(social.indexOf("post-actions")).toBeLessThan(
      social.indexOf("post-caption")
    );
    expect(screen.getByText(/Sunbeam secured/)).toBeInTheDocument();
  });
});
