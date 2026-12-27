import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import PetCard from "@/components/PetCard";
import type { Pet } from "@/lib/types";

const pet = {
  id: "pet-1",
  name: "Truffle",
  breed: "Chihuahua",
  species: "Dog",
  city: "Hamilton, NJ",
  bio: "Tiny boss.",
  photo_url: null,
} as unknown as Pet;

describe("PetCard", () => {
  it("makes the whole card navigate to pet details via a stretched link", () => {
    const { container } = render(<PetCard pet={pet} asCard showBio />);
    const link = screen.getByRole("link", { name: /view truffle's profile/i });
    expect(link).toHaveAttribute("href", "/pets/pet-1");
    expect(link).toHaveClass("pet-card-link");
    // Card is the positioning context the stretched link covers.
    expect(container.querySelector(".pet-card")).not.toBeNull();
    expect(screen.getByText(/Chihuahua/)).toBeInTheDocument();
    expect(screen.getByText("Tiny boss.")).toBeInTheDocument();
  });

  it("keeps nested actions independent of the card link", () => {
    const onClaim = vi.fn();
    render(
      <PetCard pet={pet}>
        <button type="button" onClick={onClaim}>
          Claim Truffle
        </button>
      </PetCard>
    );
    const button = screen.getByRole("button", { name: /claim truffle/i });
    // Button must not be nested inside the link (invalid + hijacks clicks).
    expect(button.closest("a")).toBeNull();
    button.click();
    expect(onClaim).toHaveBeenCalledOnce();
  });
});
