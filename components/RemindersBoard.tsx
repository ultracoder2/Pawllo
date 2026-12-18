"use client";

import { useState } from "react";
import Link from "next/link";
import { groupReminders, sortReminders } from "@/lib/reminders";
import type { HealthReminder, ReminderWithPet } from "@/lib/types";
import ReminderCard from "@/components/ReminderCard";

// All your pets' reminders, grouped overdue / today / this week / later.

const GROUPS = [
  { key: "overdue", label: "Overdue" },
  { key: "today", label: "Due today" },
  { key: "week", label: "This week" },
  { key: "later", label: "Later" },
] as const;

export default function RemindersBoard({
  initialReminders,
}: {
  initialReminders: ReminderWithPet[];
}) {
  const [reminders, setReminders] = useState(() => sortReminders(initialReminders));
  const groups = groupReminders(reminders);
  const open = reminders.filter((r) => !r.done).length;

  function handleChanged(id: string, next: HealthReminder | null) {
    setReminders((list) =>
      sortReminders(
        next
          ? list.map((r) => (r.id === id ? { ...r, ...next } : r))
          : list.filter((r) => r.id !== id)
      )
    );
  }

  if (open === 0) {
    return (
      <div className="card">
        <p>All caught up — no upcoming reminders for your pets.</p>
        <p className="stub-note">
          Add one from a pet&apos;s profile on <Link href="/my-pets">My pets</Link>:
          rabies and DHPP boosters, flea &amp; tick, vet visits.
        </p>
      </div>
    );
  }

  return (
    <>
      {GROUPS.map(({ key, label }) =>
        groups[key].length === 0 ? null : (
          <section key={key}>
            <h2 className={`reminder-group-heading reminder-group-${key}`}>{label}</h2>
            <div className="reminder-list">
              {groups[key].map((r) => (
                <ReminderCard
                  key={r.id}
                  reminder={r}
                  petName={r.pet?.name}
                  onChanged={(next) => handleChanged(r.id, next)}
                />
              ))}
            </div>
          </section>
        )
      )}
    </>
  );
}
