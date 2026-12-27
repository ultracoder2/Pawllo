import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import WaitlistForm from "@/components/WaitlistForm";
import ReminderCard from "@/components/ReminderCard";
import PostCard from "@/components/PostCard";
import PetCard from "@/components/PetCard";
import AlertCard from "@/components/AlertCard";
import CommentsSection from "@/components/CommentsSection";
import Loading from "@/app/loading";
import NotFound from "@/app/not-found";
import ErrorPage from "@/app/error";
import type { AlertWithPet, HealthReminder, Pet, Post } from "@/lib/types";

// Audit fixes (Dec 27, 2026): design/spacing/perf/a11y batch. jsdom has
// no layout engine, so CSS + source assertions pin the rules; contrast
// is computed for real; screenshots are the visual proof.

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => null }));

afterEach(cleanup);

const read = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8");
const css = read("app/globals.css");

function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function cssVar(name: string): string {
  const m = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`missing ${name}`);
  return m[1];
}

describe("D1 coral contrast (AA)", () => {
  it("filled-button coral passes 4.5:1 with white text and on cream", () => {
    const strong = cssVar("--accent-strong");
    expect(contrast(strong, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(strong, "#fff7ec")).toBeGreaterThanOrEqual(4.5);
  });
  it("primary buttons and coral stickers use the strong coral", () => {
    expect(css).toMatch(/button\.primary,[^}]*background:\s*var\(--accent-strong\)/s);
    expect(css).toMatch(/\.sticker-coral\s*\{[^}]*var\(--accent-strong\)/);
    // Coral text (report-missing summary, overdue labels) also AA
    expect(css).toMatch(/\.report-missing summary\s*\{[^}]*var\(--accent-strong\)/s);
  });
});

describe("D2/D4/D5/D11/D14 spacing + tap targets (CSS)", () => {
  it("hero stickers wrap instead of overflowing at 360px", () => {
    expect(css).not.toMatch(/\.hero-stickers\s*\{[^}]*flex-wrap:\s*nowrap/);
  });
  it("alert owner actions stack sanely on mobile (primary full, then 2col)", () => {
    expect(css).toMatch(
      /@media \(max-width: 720px\)[\s\S]*\.alert-owner-actions\s*\{[^}]*display:\s*grid/
    );
    expect(css).toMatch(/\.alert-owner-actions \.primary\s*\{[^}]*grid-column:\s*1 \/ -1/);
  });
  it("no double divider on the last pet row inside a section", () => {
    expect(css).toMatch(
      /\.card > \.pet-row:last-child\s*\{[^}]*border-bottom:\s*none/
    );
  });
  it("report-missing summary, alert title link and footer links are tappable", () => {
    expect(css).toMatch(/\.report-missing summary\s*\{[^}]*min-height:\s*44px/s);
    expect(css).toMatch(/\.alert-card-title h2 a\s*\{[^}]*min-height:\s*44px/s);
    expect(css).toMatch(/\.site-footer a\s*\{[^}]*min-height:\s*44px[^}]*padding:/s);
  });
  it("footer wraps without an orphan and species chips capitalize", () => {
    expect(css).toMatch(/\.site-footer\s*\{[^}]*flex-wrap:\s*wrap/s);
    expect(css).toMatch(/\.pet-meta li\s*\{[^}]*text-transform:\s*capitalize/s);
  });
  it("visible focus for buttons and links", () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:/);
  });
  it(".form-error is defined (was used undefined)", () => {
    expect(css).toMatch(/\.form-error\s*\{[^}]*color:/);
  });
  it("post photos reserve space (aspect-ratio, no CLS)", () => {
    expect(css).toMatch(/\.post-photo\s*\{[^}]*aspect-ratio:/s);
  });
});

const reminder: HealthReminder = {
  id: "r1", pet_id: "p1", type: "vaccine", title: "Rabies booster",
  due_date: "2030-01-01", due_at: "2030-01-01T09:00:00.000Z",
  recurrence: "yearly", notes: null, done: false,
  completed_at: null, created_at: "2026-12-01T00:00:00Z",
};

describe("D3 reminder buttons styled", () => {
  it("Edit is ghost, Delete is danger-ghost", () => {
    render(<ReminderCard reminder={reminder} petName="Truffle" onChanged={() => {}} />);
    expect(screen.getByRole("button", { name: "Edit" }).className).toContain("button-ghost");
    expect(screen.getByRole("button", { name: "Delete" }).className).toContain("button-danger-ghost");
  });
  it("reminder form Cancel is ghost", () => {
    expect(read("components/ReminderForm.tsx")).toMatch(
      /className="button-ghost"[^>]*>\s*Cancel|Cancel[\s\S]{0,40}button-ghost/
    );
  });
});

describe("C1 route boundaries", () => {
  it("loading renders a friendly status", () => {
    render(<Loading />);
    expect(screen.getByRole("status")).toHaveTextContent(/loading/i);
  });
  it("not-found offers a way home and to the feed", () => {
    render(<NotFound />);
    expect(screen.getByRole("link", { name: /home/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /feed/i })).toHaveAttribute("href", "/feed");
  });
  it("error boundary offers retry", () => {
    render(<ErrorPage error={new Error("boom")} retry={() => {}} />);
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });
});

describe("C4 aria wiring", () => {
  it("waitlist toggles expose aria-pressed", () => {
    render(<WaitlistForm />);
    expect(screen.getByRole("button", { name: "I have a pet" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "I just love pets" })).toHaveAttribute("aria-pressed", "false");
  });
  it("alert contact reveal exposes aria-expanded + aria-controls", () => {
    const alert = {
      id: "a1", pet_id: "p1", reporter_id: "u1", city: "Hamilton",
      latitude: null, longitude: null, radius_km: 5, status: "active",
      description: null, last_seen_at: null, contact_phone: "555-0100",
      contact_email: null, resolved_at: null, created_at: "2026-12-27T00:00:00Z",
      pet: {
        id: "p1", owner_id: "u1", name: "Truffle", species: "dog",
        breed: "Chihuahua", photo_url: null, microchip_id: null,
        city: "Hamilton", bio: null, created_at: "2026-12-17T00:00:00Z",
      },
    } as AlertWithPet;
    render(<AlertCard alert={alert} isOwner={false} />);
    const btn = screen.getByRole("button", { name: /spotted/i });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(btn.getAttribute("aria-controls")).toBeTruthy();
  });
  it("comments toggle controls its thread region", () => {
    render(<CommentsSection postId="post1" userId={null} initialComments={[]} />);
    const toggle = screen.getByRole("button", { name: /comment/i });
    expect(toggle.getAttribute("aria-controls")).toBe("comments-post1");
  });
  it("layout has a skip link and labelled header nav", () => {
    const layout = read("app/layout.tsx");
    expect(layout).toMatch(/skip-link/);
    expect(layout).toMatch(/href="#main"/);
    expect(read("components/AuthNav.tsx")).toMatch(/aria-label="Primary"/);
  });
  it("main forms announce errors/success (role=alert / aria-live)", () => {
    for (const f of [
      "components/WaitlistForm.tsx",
      "components/ReminderCard.tsx",
      "components/ReminderForm.tsx",
      "components/CommentsSection.tsx",
      "components/AlertCard.tsx",
      "components/ProfileForm.tsx",
      "components/NewPostForm.tsx",
      "components/ReportMissingForm.tsx",
      "app/login/page.tsx",
    ]) {
      expect(read(f), f).toMatch(/role="alert"|aria-live/);
    }
  });
});

describe("P1 Supabase deferred out of the layout bundle", () => {
  it("AuthNav dynamically imports the client, no static import", () => {
    const src = read("components/AuthNav.tsx");
    expect(src).not.toMatch(/^import .*lib\/supabase\/client/m);
    expect(src).toMatch(/import\("@\/lib\/supabase\/client"\)/);
  });
});

describe("P2 images lazy + alt hygiene", () => {
  const pet: Pet = {
    id: "p1", owner_id: "u1", name: "Truffle", species: "dog",
    breed: "Chihuahua", photo_url: "https://x.test/t.jpg",
    microchip_id: null, city: "Hamilton", bio: null,
    created_at: "2026-12-17T00:00:00Z",
  };
  const post: Post = {
    id: "post1", pet_id: "p1", image_url: "https://x.test/p.jpg",
    caption: "Beach day!", created_at: "2026-12-27T00:00:00Z",
  };
  it("post photo lazy/async, alt is pet photo not the caption; avatar decorative", () => {
    const { container } = render(
      <PostCard post={post} pet={pet} showHeader userId={null}
        social={{ likeCount: 0, likedByViewer: false, commentCount: 0 }}
        comments={[]} />
    );
    const photo = container.querySelector(".post-photo") as HTMLImageElement;
    expect(photo.getAttribute("loading")).toBe("lazy");
    expect(photo.getAttribute("decoding")).toBe("async");
    expect(photo.alt).not.toContain("Beach day");
    expect(photo.alt).toMatch(/Truffle/);
    const avatar = container.querySelector(".pet-avatar") as HTMLImageElement;
    expect(avatar.alt).toBe("");
    expect(avatar.getAttribute("loading")).toBe("lazy");
  });
  it("pet card avatar lazy, species capitalized", () => {
    const { container } = render(<PetCard pet={pet} />);
    const avatar = container.querySelector(".pet-avatar") as HTMLImageElement;
    expect(avatar.getAttribute("loading")).toBe("lazy");
    expect(container.textContent).toContain("Dog");
    expect(container.textContent).not.toContain("· dog");
  });
  it("alert photo lazy/async", () => {
    expect(read("components/AlertCard.tsx")).toMatch(/loading="lazy"/);
  });
});

describe("P3/P4 query limits + parallel fetch + C2 error surfacing", () => {
  it("pet profile posts capped at 30, reminders capped", () => {
    expect(read("app/pets/[id]/page.tsx")).toMatch(/\.limit\(30\)/);
    expect(read("app/pets/[id]/page.tsx")).toMatch(/health_reminders[\s\S]*?\.limit\(100\)/);
  });
  it("reminders and my-pets queries capped at 100", () => {
    expect(read("app/reminders/page.tsx")).toMatch(/\.limit\(100\)/);
    const myPets = read("app/my-pets/page.tsx");
    expect((myPets.match(/\.limit\(100\)/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });
  it("feed fetches user + posts in parallel", () => {
    expect(read("app/feed/page.tsx")).toMatch(/Promise\.all/);
  });
  it("main queries surface friendly errors instead of false-empty", () => {
    expect(read("app/reminders/page.tsx")).toMatch(/Couldn.*t load reminders/);
    expect(read("app/my-pets/page.tsx")).toMatch(/Couldn.*t load your pets/);
    expect(read("app/pets/[id]/page.tsx")).toMatch(/Couldn.*t load/);
  });
});

describe("P6 service worker tightening", () => {
  const sw = read("public/sw.js");
  it("cache bumped to pawllo-v3", () => {
    expect(sw).toContain('"pawllo-v3"');
  });
  it("cache-first only for static assets; skips RSC and /api/", () => {
    expect(sw).toMatch(/_next\/static/);
    expect(sw).toMatch(/_rsc/);
    expect(sw).toMatch(/\/api\//);
  });
  it("only caches ok responses; push handlers intact", () => {
    expect(sw).toMatch(/response\.ok/);
    expect(sw).toContain('addEventListener("push"');
    expect(sw).toContain('addEventListener("notificationclick"');
  });
});
