import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import WaitlistForm from "@/components/WaitlistForm";
import MobileNav from "@/components/MobileNav";
import PawMark from "@/components/PawMark";
import StickerBadge from "@/components/StickerBadge";

vi.mock("next/navigation", () => ({
  usePathname: () => "/feed",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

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
    render(<MobileNav />);
    expect(screen.getByRole("link", { name: /feed/i })).toHaveAttribute("href", "/feed");
    expect(screen.getByRole("link", { name: /alerts/i })).toHaveAttribute("href", "/alerts");
    expect(screen.getByRole("link", { name: /add/i })).toHaveAttribute("href", "/pets/new");
    expect(screen.getByRole("link", { name: /my pets/i })).toHaveAttribute("href", "/my-pets");
    expect(screen.getByRole("link", { name: /feed/i })).toHaveClass("active");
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
