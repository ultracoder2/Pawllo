import type {
  HealthReminder,
  ReminderRecurrence,
  ReminderType,
} from "@/lib/types";

// Pure health-reminder logic: recurrence math, due states, labels,
// validation, payload builders, grouping. Framework-free, unit-tested.
// Reminders are private to the pet's owner (RLS); nothing here leaks.

export const REMINDER_TYPES: { value: ReminderType; label: string }[] = [
  { value: "vaccine", label: "Vaccination" },
  { value: "medication", label: "Medication" },
  { value: "vet_visit", label: "Vet visit" },
  { value: "grooming", label: "Grooming" },
  { value: "other", label: "Other" },
];

export const RECURRENCES: { value: ReminderRecurrence; label: string }[] = [
  { value: "none", label: "Doesn't repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export interface ReminderPreset {
  title: string;
  type: ReminderType;
  recurrence: ReminderRecurrence;
  inDays: number; // default due offset from today
}

export const REMINDER_PRESETS: ReminderPreset[] = [
  { title: "Rabies booster", type: "vaccine", recurrence: "yearly", inDays: 365 },
  { title: "DHPP booster", type: "vaccine", recurrence: "yearly", inDays: 365 },
  { title: "Flea & tick prevention", type: "medication", recurrence: "monthly", inDays: 30 },
];

export function reminderDue(r: Pick<HealthReminder, "due_at" | "due_date">): Date {
  return r.due_at ? new Date(r.due_at) : new Date(`${r.due_date}T09:00:00`);
}

export function nextOccurrence(from: Date, recurrence: ReminderRecurrence): Date {
  const d = new Date(from);
  switch (recurrence) {
    case "daily":
      d.setDate(d.getDate() + 1);
      return d;
    case "weekly":
      d.setDate(d.getDate() + 7);
      return d;
    case "monthly": {
      const day = d.getDate();
      d.setDate(1);
      d.setMonth(d.getMonth() + 1);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(day, last));
      return d;
    }
    case "yearly": {
      const day = d.getDate();
      const month = d.getMonth();
      d.setDate(1);
      d.setFullYear(d.getFullYear() + 1);
      const last = new Date(d.getFullYear(), month + 1, 0).getDate();
      d.setMonth(month, Math.min(day, last));
      return d;
    }
    default:
      return d;
  }
}

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Whole calendar days from now's day to due's day (negative = past). */
export function daysUntil(due: Date, now: Date): number {
  return Math.round((startOfDay(due) - startOfDay(now)) / 86_400_000);
}

export type DueState = "overdue" | "today" | "week" | "upcoming" | "done";

export function dueState(r: HealthReminder, now: Date = new Date()): DueState {
  if (r.done) return "done";
  const days = daysUntil(reminderDue(r), now);
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  if (days <= 7) return "week";
  return "upcoming";
}

export function relativeDueLabel(r: HealthReminder, now: Date = new Date()): string {
  if (r.done) return "Done";
  const days = daysUntil(reminderDue(r), now);
  if (days < -1) return `${-days} days overdue`;
  if (days === -1) return "1 day overdue";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `in ${days} days`;
}

export interface ReminderFormInput {
  type: ReminderType;
  title: string;
  dueAt: string; // datetime-local value
  recurrence: ReminderRecurrence;
  notes: string;
}

export function validateReminderForm(input: ReminderFormInput): string | null {
  if (!REMINDER_TYPES.some((t) => t.value === input.type))
    return "Pick a reminder type.";
  if (!input.title.trim()) return "Give the reminder a title.";
  if (!input.dueAt || Number.isNaN(new Date(input.dueAt).getTime()))
    return "Pick a due date and time.";
  if (!RECURRENCES.some((r) => r.value === input.recurrence))
    return "Pick how often it repeats.";
  return null;
}

function reminderFields(input: ReminderFormInput) {
  const due = new Date(input.dueAt);
  const due_at = due.toISOString();
  return {
    type: input.type,
    title: input.title.trim(),
    due_at,
    due_date: due_at.slice(0, 10),
    recurrence: input.recurrence,
    notes: input.notes.trim() || null,
  };
}

export function buildReminderInsert(input: ReminderFormInput & { petId: string }) {
  return { pet_id: input.petId, done: false, ...reminderFields(input) };
}

export function buildReminderUpdate(input: ReminderFormInput) {
  return reminderFields(input);
}

/**
 * Mark-done payload. Recurring reminders roll to the next future
 * occurrence (skipping any missed ones) and stay open; one-offs close.
 */
export function completeReminder(r: HealthReminder, now: Date = new Date()) {
  const completed_at = now.toISOString();
  if (r.recurrence === "none") {
    return { done: true, completed_at, due_at: reminderDue(r).toISOString(), due_date: r.due_date };
  }
  let next = nextOccurrence(reminderDue(r), r.recurrence);
  while (next.getTime() <= now.getTime()) next = nextOccurrence(next, r.recurrence);
  const due_at = next.toISOString();
  return { done: false, completed_at, due_at, due_date: due_at.slice(0, 10) };
}

export function sortReminders<T extends HealthReminder>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return reminderDue(a).getTime() - reminderDue(b).getTime();
  });
}

export function groupReminders<T extends HealthReminder>(
  list: T[],
  now: Date = new Date()
): { overdue: T[]; today: T[]; week: T[]; later: T[] } {
  const groups = { overdue: [] as T[], today: [] as T[], week: [] as T[], later: [] as T[] };
  for (const r of sortReminders(list)) {
    const state = dueState(r, now);
    if (state === "overdue") groups.overdue.push(r);
    else if (state === "today") groups.today.push(r);
    else if (state === "week") groups.week.push(r);
    else if (state === "upcoming") groups.later.push(r);
  }
  return groups;
}
