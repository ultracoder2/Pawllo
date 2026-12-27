import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NewPostForm from "@/components/NewPostForm";
import PetCard from "@/components/PetCard";
import type { Pet } from "@/lib/types";

// Mobile overflow regression tests (Arun, Dec 27 2026: "Post as Truffle
// button is going beyond the screen" on Android). jsdom has no layout
// engine, so these assert the CSS rules + component structure that keep
// boxes inside a 360-412px viewport; visual proof is via screenshots.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const css = readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...css.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "g"))];
  return matches.map((m) => m[1]).join("\n");
}

describe("mobile overflow safeguards (CSS)", () => {
  it("post composer form grid cannot be forced wider than its card", () => {
    // Grid column must shrink below content min-content (Android file
    // input is intrinsically wide) instead of stretching the card.
    expect(ruleBody(".waitlist-form")).toMatch(
      /grid-template-columns:\s*minmax\(0,\s*1fr\)/
    );
    expect(css).toMatch(/\.waitlist-form > \*[^}]*min-width:\s*0/);
  });

  it("form controls fill but never exceed their container", () => {
    expect(css).toMatch(
      /\.waitlist-form input,[^}]*width:\s*100%[^}]*max-width:\s*100%/s
    );
    expect(css).toMatch(/input\[type="file"\][^}]*max-width:\s*100%/s);
  });

  it("primary/ghost buttons wrap long labels instead of overflowing", () => {
    expect(css).toMatch(/button\.primary,[^}]*max-width:\s*100%/s);
    expect(css).toMatch(/button\.primary,[^}]*overflow-wrap:\s*anywhere/s);
  });

  it("long unbroken text (names, bios, captions, emails) wraps anywhere", () => {
    for (const sel of [".pet-row-main", ".post-caption", ".alert-card"]) {
      expect(css).toContain(sel);
    }
    expect(css).toMatch(/overflow-wrap:\s*anywhere/);
    expect(ruleBody(".pet-card-link")).toMatch(/overflow-wrap:\s*anywhere/);
  });

  it("alert card head title can shrink beside the photo", () => {
    expect(ruleBody(".alert-card-title")).toMatch(/min-width:\s*0/);
    expect(css).toMatch(/\.alert-contact \.button-link[^}]*min-width:\s*0/s);
  });

  it("notification opt-in fields/actions shrink on small screens", () => {
    expect(css).toMatch(/\.notify-fields > \*[^}]*min-width:\s*0/);
    expect(css).toMatch(/\.notify-actions > \*[^}]*min-width:\s*0/);
  });

  it("reminder form inputs are full-width like other forms", () => {
    expect(css).toMatch(/\.reminder-form input[^}]*width:\s*100%/s);
    expect(css).toMatch(/\.reminder-form > \*[^}]*min-width:\s*0/);
  });

  it("comment row and login card stay inside the viewport", () => {
    expect(css).toMatch(/\.comment-form-row > \*[^}]*min-width:\s*0/);
    expect(ruleBody(".auth-card")).toMatch(/max-width:\s*min\(440px,\s*100%\)/);
  });

  it("images and cards never exceed the viewport width", () => {
    expect(css).toMatch(/img[^}]*max-width:\s*100%/s);
    expect(ruleBody(".card")).toMatch(/max-width:\s*100%/);
  });
});

describe("mobile overflow safeguards (structure)", () => {
  it("post composer uses the shrinkable form + full-width primary button", () => {
    const { container } = render(<NewPostForm petId="p1" petName="Truffle" />);
    const form = container.querySelector("form.waitlist-form");
    expect(form).not.toBeNull();
    const button = screen.getByRole("button", { name: /post as truffle/i });
    expect(button).toHaveClass("primary");
    expect(button.closest("form")).toBe(form);
    expect(container.querySelector('input[type="file"]')).not.toBeNull();
  });

  it("pet card keeps name in shrinkable main column, actions separate", () => {
    const pet = {
      id: "pet-1",
      name: "TruffleVonLongnameWafflington",
      breed: "Chihuahua",
      species: "Dog",
      city: "Hamilton, NJ",
      bio: "Tiny boss.",
      photo_url: null,
    } as unknown as Pet;
    const { container } = render(
      <PetCard pet={pet} asCard showBio>
        <button type="button">Claim</button>
      </PetCard>
    );
    expect(container.querySelector(".pet-row-main .pet-card-link")).not.toBeNull();
    expect(container.querySelector(".pet-card-actions")).not.toBeNull();
    vi.restoreAllMocks();
  });
});
