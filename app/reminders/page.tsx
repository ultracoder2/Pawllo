import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { ReminderWithPet } from "@/lib/types";
import RemindersBoard from "@/components/RemindersBoard";

// /reminders — every upcoming health reminder across your pets,
// grouped overdue / today / this week / later. Owner-only: RLS on
// health_reminders only returns rows for pets you own.

export default async function RemindersPage() {
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="card">
        <h1>Health reminders</h1>
        <p className="stub-note">
          Not connected yet — add your Supabase keys to <code>.env.local</code>{" "}
          and run <code>supabase/schema.sql</code> (see README).
        </p>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="card">
        <h1>Health reminders</h1>
        <p>Log in to see your pets&apos; vaccination, medication, and vet reminders.</p>
        <p>
          <Link href="/login" className="button-link">
            Log in
          </Link>
        </p>
      </div>
    );
  }

  const { data, error } = await supabase
    .from("health_reminders")
    .select("*, pet:pets(id, name, photo_url)")
    .order("due_date", { ascending: true })
    .limit(100);
  const reminders = (data ?? []) as unknown as ReminderWithPet[];

  return (
    <>
      <h1>Health reminders</h1>
      <p className="stub-note">
        Vaccinations, medications, and vet visits for your pets — only you
        can see these.
      </p>
      {error ? (
        <p className="form-error" role="alert">
          Couldn&apos;t load reminders right now. Please refresh in a
          moment.
        </p>
      ) : (
        <RemindersBoard initialReminders={reminders} />
      )}
    </>
  );
}
