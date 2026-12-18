import { describe, expect, it } from "vitest";
import {
  buildReminderInsert,
  buildReminderUpdate,
  completeReminder,
  dueState,
  groupReminders,
  nextOccurrence,
  relativeDueLabel,
  REMINDER_PRESETS,
  sortReminders,
  validateReminderForm,
} from "@/lib/reminders";
import type { HealthReminder } from "@/lib/types";

const NOW = new Date("2026-12-17T12:00:00");

function reminder(over: Partial<HealthReminder>): HealthReminder {
  return {
    id: "r1", pet_id: "p1", type: "vaccine", title: "Rabies booster",
    due_date: "2026-12-20", due_at: "2026-12-20T09:00:00.000Z",
    recurrence: "yearly", notes: null, done: false, completed_at: null,
    created_at: "2026-12-01T00:00:00Z", ...over,
  };
}

describe("nextOccurrence", () => {
  it("daily/weekly/monthly/yearly advance correctly", () => {
    const d = new Date("2026-12-17T09:00:00");
    expect(nextOccurrence(d, "daily").getDate()).toBe(18);
    expect(nextOccurrence(d, "weekly").getDate()).toBe(24);
    expect(nextOccurrence(d, "monthly").getMonth()).toBe(0); // Jan
    expect(nextOccurrence(d, "yearly").getFullYear()).toBe(2027);
  });
  it("monthly clamps Jan 31 -> Feb 28", () => {
    const n = nextOccurrence(new Date("2027-01-31T09:00:00"), "monthly");
    expect(n.getMonth()).toBe(1);
    expect(n.getDate()).toBe(28);
  });
  it("yearly leap day Feb 29 -> Feb 28", () => {
    const n = nextOccurrence(new Date("2028-02-29T09:00:00"), "yearly");
    expect(n.getMonth()).toBe(1);
    expect(n.getDate()).toBe(28);
  });
  it("none returns same date", () => {
    const d = new Date("2026-12-17T09:00:00");
    expect(nextOccurrence(d, "none").getTime()).toBe(d.getTime());
  });
});

describe("dueState + relativeDueLabel", () => {
  it("classifies overdue/today/week/upcoming/done", () => {
    expect(dueState(reminder({ due_at: "2026-12-15T09:00:00" }), NOW)).toBe("overdue");
    expect(dueState(reminder({ due_at: "2026-12-17T18:00:00" }), NOW)).toBe("today");
    expect(dueState(reminder({ due_at: "2026-12-20T09:00:00" }), NOW)).toBe("week");
    expect(dueState(reminder({ due_at: "2027-02-01T09:00:00" }), NOW)).toBe("upcoming");
    expect(dueState(reminder({ done: true }), NOW)).toBe("done");
  });
  it("labels relative days", () => {
    expect(relativeDueLabel(reminder({ due_at: "2026-12-15T09:00:00" }), NOW)).toBe("2 days overdue");
    expect(relativeDueLabel(reminder({ due_at: "2026-12-16T09:00:00" }), NOW)).toBe("1 day overdue");
    expect(relativeDueLabel(reminder({ due_at: "2026-12-17T18:00:00" }), NOW)).toBe("Due today");
    expect(relativeDueLabel(reminder({ due_at: "2026-12-18T09:00:00" }), NOW)).toBe("Due tomorrow");
    expect(relativeDueLabel(reminder({ due_at: "2026-12-20T09:00:00" }), NOW)).toBe("in 3 days");
    expect(relativeDueLabel(reminder({ done: true }), NOW)).toBe("Done");
  });
  it("falls back to due_date when due_at null", () => {
    expect(dueState(reminder({ due_at: null, due_date: "2026-12-10" }), NOW)).toBe("overdue");
  });
});

describe("validateReminderForm + payloads", () => {
  const ok = { type: "vaccine" as const, title: "Rabies", dueAt: "2027-01-01T09:00", recurrence: "yearly" as const, notes: " vet " };
  it("accepts valid, rejects missing title/date/bad type", () => {
    expect(validateReminderForm(ok)).toBeNull();
    expect(validateReminderForm({ ...ok, title: " " })).toMatch(/title/i);
    expect(validateReminderForm({ ...ok, dueAt: "" })).toMatch(/due/i);
    expect(validateReminderForm({ ...ok, dueAt: "junk" })).toMatch(/due/i);
    // @ts-expect-error bad type
    expect(validateReminderForm({ ...ok, type: "spa" })).toMatch(/type/i);
  });
  it("insert payload trims, syncs due_date, not done", () => {
    const p = buildReminderInsert({ ...ok, petId: "p1" });
    expect(p.pet_id).toBe("p1");
    expect(p.notes).toBe("vet");
    expect(p.done).toBe(false);
    expect(p.due_date).toBe(p.due_at.slice(0, 10));
  });
  it("update payload has no pet_id/done", () => {
    const p = buildReminderUpdate(ok) as Record<string, unknown>;
    expect(p.pet_id).toBeUndefined();
    expect(p.done).toBeUndefined();
  });
});

describe("completeReminder", () => {
  it("recurring: reschedules next, stays not done", () => {
    const p = completeReminder(reminder({ recurrence: "monthly", due_at: "2026-12-17T09:00:00" }), NOW);
    expect(p.done).toBe(false);
    expect(new Date(p.due_at).getMonth()).toBe(0);
    expect(p.completed_at).toBe(NOW.toISOString());
  });
  it("overdue recurring skips past occurrences to future", () => {
    const p = completeReminder(reminder({ recurrence: "daily", due_at: "2026-12-10T09:00:00" }), NOW);
    expect(new Date(p.due_at).getTime()).toBeGreaterThan(NOW.getTime());
  });
  it("one-off: done + completed_at", () => {
    const p = completeReminder(reminder({ recurrence: "none" }), NOW);
    expect(p.done).toBe(true);
    expect(p.completed_at).toBe(NOW.toISOString());
  });
});

describe("sort/group/presets", () => {
  it("sorts by due, done last", () => {
    const list = [reminder({ id: "b", due_at: "2027-01-01T09:00:00" }),
      reminder({ id: "a", due_at: "2026-12-18T09:00:00" }),
      reminder({ id: "c", done: true, due_at: "2026-12-01T09:00:00" })];
    expect(sortReminders(list).map((r) => r.id)).toEqual(["a", "b", "c"]);
  });
  it("groups overdue/today/week/later, excludes done", () => {
    const g = groupReminders([
      reminder({ id: "o", due_at: "2026-12-10T09:00:00" }),
      reminder({ id: "t", due_at: "2026-12-17T18:00:00" }),
      reminder({ id: "w", due_at: "2026-12-21T09:00:00" }),
      reminder({ id: "l", due_at: "2027-03-01T09:00:00" }),
      reminder({ id: "d", done: true }),
    ], NOW);
    expect(g.overdue.map((r) => r.id)).toEqual(["o"]);
    expect(g.today.map((r) => r.id)).toEqual(["t"]);
    expect(g.week.map((r) => r.id)).toEqual(["w"]);
    expect(g.later.map((r) => r.id)).toEqual(["l"]);
  });
  it("presets cover rabies/DHPP yearly + flea-tick monthly", () => {
    const titles = REMINDER_PRESETS.map((p) => p.title.toLowerCase()).join(" ");
    expect(titles).toMatch(/rabies/);
    expect(titles).toMatch(/dhpp/);
    expect(titles).toMatch(/flea/);
    expect(REMINDER_PRESETS.find((p) => /flea/i.test(p.title))?.recurrence).toBe("monthly");
  });
});
