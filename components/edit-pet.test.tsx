import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);
import EditPetForm from "@/components/EditPetForm";
import type { Pet } from "@/lib/types";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

const updateEq = vi.fn();
const fromMock = vi.fn();
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: { id: "user-1" } } }),
    },
    from: fromMock,
    storage: { from: () => ({ remove: vi.fn(async () => ({ error: null })) }) },
  }),
}));

const pet: Pet = {
  id: "pet-1",
  owner_id: "user-1",
  name: "Truffle",
  species: "dog",
  breed: "Chihuahua",
  photo_url: null,
  microchip_id: "985112003456789",
  city: "Hamilton, NJ",
  bio: "Tiny boss.",
  created_at: "2026-12-17T00:00:00Z",
};

describe("EditPetForm", () => {
  it("prefills name, species, breed, city, bio and microchip", () => {
    render(<EditPetForm pet={pet} />);
    expect(screen.getByLabelText(/name/i)).toHaveValue("Truffle");
    expect(screen.getByLabelText(/species/i)).toHaveValue("dog");
    expect(screen.getByLabelText(/breed/i)).toHaveValue("Chihuahua");
    expect(screen.getByLabelText(/city/i)).toHaveValue("Hamilton, NJ");
    expect(screen.getByLabelText(/bio/i)).toHaveValue("Tiny boss.");
    expect(screen.getByLabelText(/microchip/i)).toHaveValue("985112003456789");
    expect(
      screen.getByRole("button", { name: /save changes/i })
    ).toBeInTheDocument();
  });

  it("rejects an empty name with the same message as create", async () => {
    render(<EditPetForm pet={pet} />);
    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: "  " },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));
    expect(await screen.findByText(/needs a name/i)).toBeInTheDocument();
  });

  it("saves an update scoped to pet + owner and returns to the profile", async () => {
    updateEq.mockReset();
    const chain = {
      eq: vi.fn(() => chain),
      select: vi.fn(async () => ({ data: [{ id: "pet-1" }], error: null })),
    };
    const update = vi.fn((_payload: Record<string, unknown>) => chain);
    fromMock.mockReturnValue({ update });

    render(<EditPetForm pet={pet} />);
    fireEvent.change(screen.getByLabelText(/bio/i), {
      target: { value: "Tiny boss, big opinions." },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/pets/pet-1"));
    expect(fromMock).toHaveBeenCalledWith("pets");
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Truffle", bio: "Tiny boss, big opinions." })
    );
    // No new photo picked -> photo_url must not be clobbered.
    expect(update.mock.calls[0][0]).not.toHaveProperty("photo_url");
    expect(chain.eq).toHaveBeenCalledWith("id", "pet-1");
    expect(chain.eq).toHaveBeenCalledWith("owner_id", "user-1");
  });
});
