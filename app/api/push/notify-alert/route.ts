import { NextResponse, type NextRequest } from "next/server";
import { sendNotification, setVapidDetails } from "web-push";
import { createClient } from "@/lib/supabase/server";
import {
  buildMissingPetPushPayload,
  isExpiredPushStatus,
  isVapidConfigured,
  selectPushTargets,
  type PushTargetCandidate,
} from "@/lib/push";

// POST /api/push/notify-alert { alertId }
// Called by the report-missing form right after an alert is created.
// Sends a Web Push to opted-in subscribers near the alert (default
// 25 km, per-subscriber radius), excluding the reporter.
//
// Safety rails:
// - Caller must be signed in AND be the alert's reporter.
// - Each alert notifies at most once: push_notified_at is claimed
//   atomically, so retries/edits can't spam neighbors.
// - Graceful no-op when VAPID env vars aren't set yet, so production
//   works before setup is finished.
// - Subscriber rows are read through the security-definer RPC
//   push_targets_for_alert (own-row RLS stays intact, no service_role
//   key in the app); it returns distance, never subscriber coordinates.
// - Expired subscriptions (404/410) are deleted via RPC.

export async function POST(request: NextRequest) {
  const vapid = {
    publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    privateKey: process.env.VAPID_PRIVATE_KEY,
    subject: process.env.VAPID_SUBJECT,
  };
  if (!isVapidConfigured(vapid)) {
    return NextResponse.json({ sent: 0, skipped: "vapid-not-configured" });
  }

  let alertId: string | undefined;
  try {
    alertId = (await request.json())?.alertId;
  } catch {
    // fall through to validation below
  }
  if (!alertId) {
    return NextResponse.json({ error: "alertId required" }, { status: 400 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ sent: 0, skipped: "supabase-not-configured" });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "sign in required" }, { status: 401 });
  }

  const { data: alert, error: alertError } = await supabase
    .from("missing_alerts")
    .select("id, reporter_id, city, latitude, longitude, status, pet:pets(name)")
    .eq("id", alertId)
    .maybeSingle();
  if (alertError || !alert) {
    return NextResponse.json({ error: "alert not found" }, { status: 404 });
  }
  if (alert.reporter_id !== user.id) {
    return NextResponse.json({ error: "not your alert" }, { status: 403 });
  }
  if (alert.status !== "active") {
    return NextResponse.json({ sent: 0, skipped: "alert-not-active" });
  }

  // Claim the one notification slot for this alert. If the column
  // doesn't exist yet (schema block not run), degrade to a no-op
  // instead of erroring the report flow.
  const { data: claimed, error: claimError } = await supabase
    .from("missing_alerts")
    .update({ push_notified_at: new Date().toISOString() })
    .eq("id", alertId)
    .is("push_notified_at", null)
    .select("id");
  if (claimError) {
    return NextResponse.json({ sent: 0, skipped: "push-schema-not-run" });
  }
  if (!claimed || claimed.length === 0) {
    return NextResponse.json({ sent: 0, skipped: "already-notified" });
  }

  const { data: candidates, error: rpcError } = await supabase.rpc(
    "push_targets_for_alert",
    { p_alert_id: alertId }
  );
  if (rpcError) {
    return NextResponse.json({ sent: 0, skipped: "push-schema-not-run" });
  }

  const targets = selectPushTargets(
    {
      id: alert.id,
      reporter_id: alert.reporter_id,
      city: alert.city,
      latitude: alert.latitude,
      longitude: alert.longitude,
    },
    (candidates ?? []) as PushTargetCandidate[]
  );

  const petName =
    (alert.pet as unknown as { name?: string } | null)?.name ?? "A pet";
  const payload = JSON.stringify(
    buildMissingPetPushPayload({ alertId: alert.id, petName, city: alert.city })
  );

  setVapidDetails(vapid.subject!, vapid.publicKey!, vapid.privateKey!);

  let sent = 0;
  let expired = 0;
  await Promise.all(
    targets.map(async (target) => {
      try {
        await sendNotification(
          {
            endpoint: target.endpoint,
            keys: { p256dh: target.p256dh, auth: target.auth },
          },
          payload,
          { TTL: 60 * 60 * 6, urgency: "high" }
        );
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number })?.statusCode;
        if (isExpiredPushStatus(status)) {
          expired++;
          await supabase.rpc("delete_push_subscription_by_endpoint", {
            p_endpoint: target.endpoint,
          });
        }
        // Transient failures are ignored: the alert is live on /alerts
        // regardless, and one bad endpoint must not fail the rest.
      }
    })
  );

  return NextResponse.json({ sent, expired, targets: targets.length });
}
