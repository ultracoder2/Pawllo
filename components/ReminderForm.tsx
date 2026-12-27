"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  buildReminderInsert,
  buildReminderUpdate,
  RECURRENCES,
  REMINDER_PRESETS,
  REMINDER_TYPES,
  validateReminderForm,
  type ReminderFormInput,
} from "@/lib/reminders";
import type { HealthReminder } from "@/lib/types";

// Add/edit a health reminder for one pet. Presets one-tap-fill the form.

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ReminderForm({
  petId,
  petName,
  existing,
  onSaved,
  onCancel,
}: {
  petId: string;
  petName: string;
  existing?: HealthReminder;
  onSaved: (reminder: HealthReminder) => void;
  onCancel?: () => void;
}) {
  const [input, setInput] = useState<ReminderFormInput>(() =>
    existing
      ? {
          type: existing.type,
          title: existing.title,
          dueAt: toLocalInput(
            existing.due_at
              ? new Date(existing.due_at)
              : new Date(`${existing.due_date}T09:00:00`)
          ),
          recurrence: existing.recurrence,
          notes: existing.notes ?? "",
        }
      : {
          type: "vaccine",
          title: "",
          dueAt: toLocalInput(new Date(Date.now() + 7 * 86_400_000)),
          recurrence: "none",
          notes: "",
        }
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function applyPreset(i: number) {
    const preset = REMINDER_PRESETS[i];
    const due = new Date(Date.now() + preset.inDays * 86_400_000);
    due.setHours(9, 0, 0, 0);
    setInput({
      type: preset.type,
      title: preset.title,
      dueAt: toLocalInput(due),
      recurrence: preset.recurrence,
      notes: input.notes,
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validateReminderForm(input);
    if (problem) return setError(problem);
    const supabase = createClient();
    if (!supabase) return setError("Not connected yet.");
    setBusy(true);
    setError(null);
    const query = existing
      ? supabase
          .from("health_reminders")
          .update(buildReminderUpdate(input))
          .eq("id", existing.id)
      : supabase.from("health_reminders").insert(buildReminderInsert({ ...input, petId }));
    const { data, error: writeError } = await query.select("*").single();
    setBusy(false);
    if (writeError || !data) {
      setError(
        "Couldn't save the reminder. If this keeps happening, the reminders SQL block in supabase/schema.sql may still need running in the dashboard."
      );
      return;
    }
    onSaved(data as HealthReminder);
  }

  return (
    <form className="reminder-form" onSubmit={submit}>
      {!existing && (
        <div className="reminder-presets" aria-label="Quick add presets">
          {REMINDER_PRESETS.map((preset, i) => (
            <button
              key={preset.title}
              type="button"
              className="preset-chip"
              onClick={() => applyPreset(i)}
            >
              + {preset.title}
            </button>
          ))}
        </div>
      )}
      <label>
        Type
        <select
          value={input.type}
          onChange={(e) => setInput({ ...input, type: e.target.value as ReminderFormInput["type"] })}
        >
          {REMINDER_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </label>
      <label>
        Title
        <input
          value={input.title}
          onChange={(e) => setInput({ ...input, title: e.target.value })}
          placeholder={`e.g. ${petName}'s rabies booster`}
        />
      </label>
      <label>
        Due date &amp; time
        <input
          type="datetime-local"
          value={input.dueAt}
          onChange={(e) => setInput({ ...input, dueAt: e.target.value })}
        />
      </label>
      <label>
        Repeat
        <select
          value={input.recurrence}
          onChange={(e) => setInput({ ...input, recurrence: e.target.value as ReminderFormInput["recurrence"] })}
        >
          {RECURRENCES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </label>
      <label>
        Notes (optional)
        <textarea
          value={input.notes}
          onChange={(e) => setInput({ ...input, notes: e.target.value })}
          rows={2}
          placeholder="Vet name, dosage, bring records…"
        />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="reminder-form-actions">
        <button type="submit" className="primary" disabled={busy}>
          {busy ? "Saving…" : existing ? "Save changes" : "Add reminder"}
        </button>
        {onCancel && (
          <button type="button" className="button-ghost" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  );
}
