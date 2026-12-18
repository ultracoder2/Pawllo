import { createClient } from "@/lib/supabase/server";
import type { MissingAlert } from "@/lib/types";
import PawMark from "@/components/PawMark";

// /alerts — active missing-pet alerts (V1 wedge #1).
//
// TODO (V1):
//  1. Filter by the viewer's city / radius instead of showing everything.
//  2. "Report missing pet" form (owner-only; RLS already enforces it).
//  3. Push notifications to nearby users via Web Push (see public/sw.js)
//     or Supabase Realtime while the app is open.
//  4. "I found this pet" contact flow + mark alert as found.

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

  const { data, error } = await supabase
    .from("missing_alerts")
    .select("*")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(50);

  const alerts = (data ?? []) as MissingAlert[];

  return (
    <>
      <h1>Missing-pet alerts</h1>
      {error && <p className="stub-note">Couldn&apos;t load alerts: {error.message}</p>}
      {alerts.length === 0 && !error && (
        <div className="card empty-state">
          <PawMark size={40} />
          <h2>Every pet is home</h2>
          <p>No active missing-pet alerts right now.</p>
        </div>
      )}
      {alerts.map((alert) => (
        <article className="card alert-card" key={alert.id}>
          <h2>Missing in {alert.city}</h2>
          {alert.description && <p>{alert.description}</p>}
          <p className="stub-note">
            Alert radius: {alert.radius_km} km · Reported{" "}
            {new Date(alert.created_at).toLocaleString()}
          </p>
        </article>
      ))}
    </>
  );
}
