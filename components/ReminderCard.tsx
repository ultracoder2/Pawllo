"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  completeReminder,
  dueState,
  relativeDueLabel,
  reminderDue,
  REMINDER_TYPES,
} from "@/lib/reminders";
import type { HealthReminder } from "@/lib/types";
import ReminderForm from "@/components/ReminderForm";

// One health reminder. Owner-only by RLS + only rendered in owner
// sections. Mark done rolls recurring reminders to the next occurrence.

export default function ReminderCard({
  reminder,
  petName,
  onChanged,
}: {
  reminder: HealthReminder;
  petName?: string;
  onChanged: (next: HealthReminder | null) => void; // null = deleted
}) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const state = dueState(reminder);
  const typeLabel =
    REMINDER_TYPES.find((t) => t.value === reminder.type)?.label ?? "Other";

  async function markDone() {
    const supabase = createClient();
    if (!supabase || busy) return;
    setBusy(true);
    setError(null);
    const { data, error: writeError } = await supabase
      .from("health_reminders")
      .update(completeReminder(reminder))
      .eq("id", reminder.id)
      .select("*")
      .single();
    setBusy(false);
    if (writeError || !data) return setError("Couldn't update. Try again.");
    onChanged(data as HealthReminder);
  }

  async function remove() {
    const supabase = createClient();
    if (!supabase || busy) return;
    setBusy(true);
    setError(null);
    const { error: writeError } = await supabase
      .from("health_reminders")
      .delete()
      .eq("id", reminder.id);
    setBusy(false);
    if (writeError) return setError("Couldn't delete. Try again.");
    onChanged(null);
  }

  if (editing) {
    return (
      <article className={`reminder-card reminder-${state}`}>
        <ReminderForm
          petId={reminder.pet_id}
          petName={petName ?? "your pet"}
          existing={reminder}
          onSaved={(saved) => {
            setEditing(false);
            onChanged(saved);
          }}
          onCancel={() => setEditing(false)}
        />
      </article>
    );
  }

  return (
    <article className={`reminder-card reminder-${state}`}>
      <div className="reminder-main">
        <strong>{reminder.title}</strong>
        <span className={`reminder-due reminder-due-${state}`}>
          {relativeDueLabel(reminder)}
        </span>
      </div>
      <p className="reminder-meta">
        {petName && (
          <>
            <Link href={`/pets/${reminder.pet_id}`}>{petName}</Link>
            {" · "}
          </>
        )}
        {typeLabel}
        {" · "}
        {reminderDue(reminder).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
        {reminder.recurrence !== "none" && ` · repeats ${reminder.recurrence}`}
      </p>
      {reminder.notes && <p className="reminder-notes">{reminder.notes}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="reminder-actions">
        {!reminder.done && (
          <button type="button" className="primary" onClick={markDone} disabled={busy}>
            Mark done
          </button>
        )}
        <button type="button" className="button-ghost" onClick={() => setEditing(true)} disabled={busy}>
          Edit
        </button>
        <button type="button" className="button-danger-ghost" onClick={remove} disabled={busy}>
          Delete
        </button>
      </div>
    </article>
  );
}
