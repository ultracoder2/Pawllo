import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import WaitlistForm from "@/components/WaitlistForm";
import MobileNav from "@/components/MobileNav";
import AuthNav from "@/components/AuthNav";
import PawMark from "@/components/PawMark";
import StickerBadge from "@/components/StickerBadge";

vi.mock("next/navigation", () => ({
  usePathname: () => "/feed",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: null } }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
      signOut: async () => {},
    },
  }),
}));

describe("AuthNav (responsive)", () => {
  it("marks bottom-nav duplicates desktop-only and keeps Log in reachable", async () => {
    render(<AuthNav />);
    expect(await screen.findByRole("link", { name: /log in/i })).toBeInTheDocument();
    // Feed/Alerts duplicate the mobile bottom nav, so CSS hides them on
    // small screens; Log in must stay visible/tappable there.
    expect(screen.getByRole("link", { name: /^feed$/i })).toHaveClass("nav-desktop-only");
    expect(screen.getByRole("link", { name: /^alerts$/i })).toHaveClass("nav-desktop-only");
    expect(screen.getByRole("link", { name: /log in/i })).not.toHaveClass("nav-desktop-only");
    // Active route is indicated in the header too.
    expect(screen.getByRole("link", { name: /^feed$/i })).toHaveClass("active");
    expect(screen.getByRole("link", { name: /^feed$/i })).toHaveAttribute("aria-current", "page");
  });
});

describe("WaitlistForm", () => {
  it("renders email, pet toggle, and submit", () => {
    render(<WaitlistForm />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /i have a pet/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /i just love pets/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /join the waitlist/i })).toBeInTheDocument();
  });
});

describe("MobileNav", () => {
  it("links to feed, alerts, add pet, and my pets; marks feed active", () => {
    const { container } = render(<MobileNav />);
    const nav = container.querySelector(".mobile-nav")!;
    const links = Array.from(nav.querySelectorAll("a"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/feed",
      "/alerts",
      "/pets/new",
      "/my-pets",
    ]);
    expect(links[0]).toHaveClass("active");
  });
});

describe("PawMark", () => {
  it("renders an aria-hidden svg", () => {
    const { container } = render(<PawMark size={20} />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});

describe("StickerBadge", () => {
  it("renders its label with a sticker class and rotation", () => {
    render(<StickerBadge rotate={-6}>Pet #1</StickerBadge>);
    const badge = screen.getByText("Pet #1");
    expect(badge).toHaveClass("sticker-badge");
    expect(badge.style.transform).toContain("rotate(-6deg)");
  });
});
