import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

// Mock router + browser Supabase client (posts fetch, pet delete, storage).
const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

const remove = vi.fn(async () => ({ error: null }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: (table: string) =>
      table === "posts"
        ? { select: () => ({ eq: async () => ({ data: [], error: null }) }) }
        : {
            delete: () => ({
              eq: () => ({
                eq: () => ({
                  select: async () => ({ data: [{ id: "pet1" }], error: null }),
                }),
              }),
            }),
          },
    storage: { from: () => ({ remove }) },
  }),
}));

import DeletePetSection from "@/components/DeletePetSection";

function renderSection() {
  return render(
    <DeletePetSection petId="pet1" petName="Truffle" ownerId="u1" photoUrl={null} />
  );
}

describe("DeletePetSection", () => {
  it("starts collapsed behind a danger-zone delete button", () => {
    renderSection();
    expect(
      screen.getByRole("button", { name: /delete truffle/i })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/type/i)).not.toBeInTheDocument();
  });

  it("opening explains everything that gets deleted", () => {
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: /delete truffle/i }));
    const text = document.body.textContent ?? "";
    for (const item of [
      /profile/i,
      /posts/i,
      /likes and comments/i,
      /followers/i,
      /missing-pet alerts/i,
      /health reminders/i,
      /photos/i,
      /cannot be undone/i,
    ]) {
      expect(text).toMatch(item);
    }
  });

  it("permanent delete stays disabled until the exact name is typed", () => {
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: /delete truffle/i }));
    const confirm = screen.getByRole("button", {
      name: /delete truffle permanently/i,
    });
    expect(confirm).toBeDisabled();

    const input = screen.getByLabelText(/type/i);
    fireEvent.change(input, { target: { value: "truffle" } });
    expect(confirm).toBeDisabled();

    fireEvent.change(input, { target: { value: "Truffle" } });
    expect(confirm).toBeEnabled();
  });

  it("cancel closes the confirmation without deleting", () => {
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: /delete truffle/i }));
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.queryByLabelText(/type/i)).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("confirmed delete redirects to /my-pets with a deleted message", async () => {
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: /delete truffle/i }));
    fireEvent.change(screen.getByLabelText(/type/i), {
      target: { value: "Truffle" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /delete truffle permanently/i })
    );
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/my-pets?deleted=Truffle")
    );
  });
});
