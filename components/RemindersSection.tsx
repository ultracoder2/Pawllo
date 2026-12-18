"use client";

import { useState } from "react";
import { sortReminders } from "@/lib/reminders";
import type { HealthReminder } from "@/lib/types";
import ReminderCard from "@/components/ReminderCard";
import ReminderForm from "@/components/ReminderForm";

// Owner-only health reminders for one pet (pet profile section).
// Server page only renders this for the owner; RLS enforces privacy.

export default function RemindersSection({
  petId,
  petName,
  initialReminders,
}: {
  petId: string;
  petName: string;
  initialReminders: HealthReminder[];
}) {
  const [reminders, setReminders] = useState(() => sortReminders(initialReminders));
  const [adding, setAdding] = useState(false);

  function handleChanged(id: string, next: HealthReminder | null) {
    setReminders((list) =>
      sortReminders(
        next
          ? list.map((r) => (r.id === id ? next : r))
          : list.filter((r) => r.id !== id)
      )
    );
  }

  return (
    <section className="card reminders-section">
      <h2>{petName}&apos;s health reminders</h2>
      <p className="stub-note">Only you can see these.</p>
      {reminders.length === 0 && !adding && (
        <p className="stub-note">
          No reminders yet — add a vaccination, medication, or vet visit so
          nothing slips.
        </p>
      )}
      <div className="reminder-list">
        {reminders.map((r) => (
          <ReminderCard
            key={r.id}
            reminder={r}
            onChanged={(next) => handleChanged(r.id, next)}
          />
        ))}
      </div>
      {adding ? (
        <ReminderForm
          petId={petId}
          petName={petName}
          onSaved={(saved) => {
            setReminders((list) => sortReminders([...list, saved]));
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <button type="button" className="primary" onClick={() => setAdding(true)}>
          + Add reminder
        </button>
      )}
    </section>
  );
}
