import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { describe, expect, it, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import Icons, { Icon } from "@/components/Icons";
import CommentsSection from "@/components/CommentsSection";
import AuthNav from "@/components/AuthNav";
import MobileNav from "@/components/MobileNav";

vi.mock("next/navigation", () => ({
  usePathname: () => "/feed",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => null }));

afterEach(()=>cleanup());
const css = readFileSync("app/globals.css", "utf8");

describe("Icons set", () => {
  it("renders consistent currentColor svg icons by name", () => {
    const names = ["send","heart","comment","bell","feed","paw","calendar","logout","edit","plus","trash"] as const;
    const { container } = render(<>{names.map(n=><Icon key={n} name={n}/>)}</>);
    const svgs = container.querySelectorAll("svg.icon");
    expect(svgs.length).toBe(names.length);
    svgs.forEach(s=>{ expect(s.getAttribute("stroke")).toBe("currentColor"); expect(s.getAttribute("aria-hidden")).toBe("true"); });
    expect(Icons).toBeTruthy();
  });
});

describe("comment send icon", () => {
  it("send button is paper-plane icon, labelled, tooltip, disabled when empty", () => {
    render(<CommentsSection postId="p1" userId="u1" initialComments={[]} />);
    fireEvent.click(screen.getByRole("button", { name: /show comments/i }));
    const btn = screen.getByRole("button", { name: "Post comment" });
    expect(btn).toHaveAttribute("title", "Post comment");
    expect(btn.querySelector("svg")).toBeTruthy();
    expect(btn.textContent).not.toMatch(/Post/);
    expect(btn).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/add a comment/i), { target:{value:"hi"} });
    expect(btn).not.toBeDisabled();
  });
});

describe("nav icons + tooltips", () => {
  it("header nav links carry icons, labels and title tooltips", () => {
    render(<AuthNav />);
    for (const label of ["Feed","Alerts"]) {
      const link = screen.getByRole("link", { name: label });
      expect(link).toHaveAttribute("title", label);
      expect(link.querySelector("svg.icon")).toBeTruthy();
    }
  });
  it("mobile nav items have icons, small labels, aria-labels, tooltips", () => {
    render(<MobileNav />);
    for (const label of ["Feed","Alerts","Add pet","My pets"]) {
      const link = screen.getByRole("link", { name: label });
      expect(link).toHaveAttribute("title", label);
      expect(link.querySelector("svg.icon")).toBeTruthy();
    }
  });
  it("css: 44px icon targets, mobile header label hiding, tooltip-ready", () => {
    expect(css).toMatch(/\.icon-btn[^{]*\{[^}]*min-width:\s*44px/);
    expect(css).toMatch(/\.icon-btn[^{]*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.nav-label/);
  });
});
