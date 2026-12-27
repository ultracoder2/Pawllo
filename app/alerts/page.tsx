import { createClient } from "@/lib/supabase/server";
import type { AlertWithPet } from "@/lib/types";
import AlertsList from "@/components/AlertsList";
import NotificationSettings from "@/components/NotificationSettings";

// /alerts — missing-pet alerts (V1 wedge #1). Active alerts newest
// first with city search; found alerts under "Recently reunited".
// Reporting happens from the pet's profile (owner-only; RLS enforces).
// Alerts first (urgent), push opt-in below: nearby subscribers get one Web Push
// when a new alert is reported (see lib/push.ts, public/sw.js).

export default async function AlertsPage() {
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="card">
        <h1>Missing-pet alerts</h1>
        <p className="stub-note">
          Not connected yet — add your Supabase keys to <code>.env.local</code>{" "}
          and run <code>supabase/schema.sql</code> (see README).
        </p>
      </div>
    );
  }

  const [{ data, error }, { data: userData }] = await Promise.all([
    supabase
      .from("missing_alerts")
      .select("*, pet:pets(*)")
      .in("status", ["active", "found"])
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.auth.getUser(),
  ]);

  const alerts = (data ?? []) as unknown as AlertWithPet[];

  return (
    <>
      <h1>Missing-pet alerts</h1>
      <p className="stub-note">
        Spotted one of these pets? Tap “I spotted this pet” to contact the
        owner. To report your own pet missing, open their profile.
      </p>
      {error && (
        <p className="stub-note">Couldn&apos;t load alerts: {error.message}</p>
      )}
      {!error && (
        <AlertsList alerts={alerts} currentUserId={userData.user?.id ?? null} />
      )}
      <NotificationSettings />
    </>
  );
}
