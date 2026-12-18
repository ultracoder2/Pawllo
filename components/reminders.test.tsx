import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);
import ReminderCard from "@/components/ReminderCard";
import ReminderForm from "@/components/ReminderForm";
import type { HealthReminder } from "@/lib/types";

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({
      insert: () => ({ select: () => ({ single: async () => ({ data: null, error: null }) }) }),
      update: () => ({ eq: () => ({ select: () => ({ single: async () => ({ data: null, error: null }) }) }) }),
      delete: () => ({ eq: async () => ({ error: null }) }),
    }),
  }),
}));

const base: HealthReminder = {
  id: "r1", pet_id: "p1", type: "vaccine", title: "Rabies booster",
  due_date: "2020-01-01", due_at: "2020-01-01T09:00:00.000Z",
  recurrence: "yearly", notes: "Bring records", done: false,
  completed_at: null, created_at: "2019-01-01T00:00:00Z",
};

describe("ReminderCard", () => {
  it("overdue state: coral class, overdue label, actions", () => {
    const { container } = render(
      <ReminderCard reminder={base} petName="Truffle" onChanged={() => {}} />
    );
    expect(screen.getByText("Rabies booster")).toBeInTheDocument();
    expect(screen.getByText(/overdue/i)).toBeInTheDocument();
    expect(container.querySelector(".reminder-overdue")).not.toBeNull();
    expect(screen.getByRole("button", { name: /mark done/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete/i })).toBeInTheDocument();
  });
  it("done state shows Done, no mark-done", () => {
    render(<ReminderCard reminder={{ ...base, done: true }} onChanged={() => {}} />);
    expect(screen.getByText("Done")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /mark done/i })).toBeNull();
  });
});

describe("ReminderForm", () => {
  it("renders type/title/due/recurrence/notes + presets, preset fills form", () => {
    render(<ReminderForm petId="p1" petName="Truffle" onSaved={() => {}} />);
    expect(screen.getByLabelText(/type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/due/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/repeat|recurrence/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /rabies/i }));
    expect((screen.getByLabelText(/title/i) as HTMLInputElement).value).toMatch(/rabies/i);
  });
});
