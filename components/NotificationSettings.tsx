"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getCurrentPosition } from "@/lib/geocode";
import { isIosDevice, isStandaloneDisplay } from "@/lib/install";
import {
  PUSH_RADIUS_OPTIONS_KM,
  buildPushSubscriptionRow,
  derivePushUiState,
  urlBase64ToUint8Array,
  validatePushSubscription,
} from "@/lib/push";

// "Missing pet near you" push opt-in card (shown on /alerts).
// Explains the value BEFORE the browser permission prompt, stores the
// subscription in Supabase (own-row RLS), and degrades to a clear
// "isn't switched on yet" state until VAPID keys are configured —
// production never breaks waiting on setup.
//
// Override props exist for component tests of each permission state.

async function ensureRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration();
  return existing ?? navigator.serviceWorker.register("/sw.js");
}

export default function NotificationSettings({
  vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null,
  permissionOverride,
  supportedOverride,
  subscribedOverride,
  iosNeedsInstallOverride,
}: {
  vapidPublicKey?: string | null;
  permissionOverride?: NotificationPermission;
  supportedOverride?: boolean;
  subscribedOverride?: boolean;
  iosNeedsInstallOverride?: boolean;
}) {
  const [supported, setSupported] = useState(supportedOverride ?? false);
  const [iosNeedsInstall, setIosNeedsInstall] = useState(
    iosNeedsInstallOverride ?? false
  );
  const [permission, setPermission] = useState<NotificationPermission>(
    permissionOverride ?? "default"
  );
  const [subscribed, setSubscribed] = useState(subscribedOverride ?? false);
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState(25);
  const [notifyNearby, setNotifyNearby] = useState(true);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);

  const hasOverrides =
    permissionOverride !== undefined || supportedOverride !== undefined;

  useEffect(() => {
    if (hasOverrides) return;
    const standalone = isStandaloneDisplay({
      standaloneMedia: window.matchMedia("(display-mode: standalone)").matches,
      navigatorStandalone: (navigator as { standalone?: boolean }).standalone,
    });
    const ios = isIosDevice(navigator.userAgent);
    const pushSupported =
      "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setIosNeedsInstall(ios && !standalone && !pushSupported);
    setSupported(pushSupported);
    if (!pushSupported) return;
    setPermission(Notification.permission);
    (async () => {
      try {
        const registration = await ensureRegistration();
        const sub = await registration.pushManager.getSubscription();
        if (!sub) return;
        setSubscribed(true);
        setEndpoint(sub.endpoint);
        const supabase = createClient();
        if (supabase) {
          const { data } = await supabase
            .from("push_subscriptions")
            .select("city, radius_km, notify_missing_nearby, latitude, longitude")
            .eq("endpoint", sub.endpoint)
            .maybeSingle();
          if (data) {
            setCity(data.city ?? "");
            setRadiusKm(data.radius_km ?? 25);
            setNotifyNearby(data.notify_missing_nearby ?? true);
            if (data.latitude != null && data.longitude != null)
              setCoords({ lat: data.latitude, lng: data.longitude });
          }
        }
      } catch {
        // Non-fatal: card falls back to the enable state.
      }
    })();
  }, [hasOverrides]);

  const state = derivePushUiState({
    supported,
    iosNeedsInstall,
    vapidPublicKey,
    permission,
    subscribed,
  });

  async function savePreferences(patch: {
    radiusKm?: number;
    notifyNearby?: boolean;
    city?: string;
    coords?: { lat: number; lng: number } | null;
  }) {
    if (!endpoint) return;
    const supabase = createClient();
    if (!supabase) return;
    const nextCoords = patch.coords !== undefined ? patch.coords : coords;
    await supabase
      .from("push_subscriptions")
      .update({
        radius_km: patch.radiusKm ?? radiusKm,
        notify_missing_nearby: patch.notifyNearby ?? notifyNearby,
        city: (patch.city ?? city).trim() || null,
        latitude: nextCoords ? Math.round(nextCoords.lat * 100) / 100 : null,
        longitude: nextCoords ? Math.round(nextCoords.lng * 100) / 100 : null,
        updated_at: new Date().toISOString(),
      })
      .eq("endpoint", endpoint);
  }

  async function enable() {
    setBusy(true);
    setNote(null);
    setNeedsLogin(false);
    try {
      const supabase = createClient();
      if (!supabase || !vapidPublicKey) {
        setNote("Notifications aren't switched on yet — check back soon.");
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setNeedsLogin(true);
        return;
      }
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        setNote("No problem — you can turn alerts on anytime from this card.");
        return;
      }
      const registration = await ensureRegistration();
      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
      });
      const json = sub.toJSON();
      const invalid = validatePushSubscription(json);
      if (invalid) throw new Error(invalid);
      const row = buildPushSubscriptionRow({
        userId: user.id,
        subscription: json,
        city,
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
        radiusKm,
        notifyMissingNearby: notifyNearby,
      });
      const { error } = await supabase
        .from("push_subscriptions")
        .upsert(row, { onConflict: "endpoint" });
      if (error) {
        await sub.unsubscribe().catch(() => {});
        throw new Error(
          /push_subscriptions|schema cache|does not exist/i.test(error.message)
            ? "Notification storage isn't set up in the database yet — the Pawllo team needs to run the latest schema block."
            : `Couldn't save your subscription: ${error.message}`
        );
      }
      setSubscribed(true);
      setEndpoint(sub.endpoint);
      setNote("You're in. We'll only ping you about missing pets near you.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Couldn't turn on alerts.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setNote(null);
    try {
      const registration = await ensureRegistration();
      const sub = await registration.pushManager.getSubscription();
      const supabase = createClient();
      if (supabase && sub) {
        await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      }
      await sub?.unsubscribe();
      setSubscribed(false);
      setEndpoint(null);
      setNote("Alerts off. You can turn them back on anytime.");
    } catch {
      setNote("Couldn't turn alerts off — try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card notify-card" aria-label="Missing-pet notifications">
      <span className="notify-badge">Neighborhood watch</span>
      <h2>Get pinged about a missing pet near you</h2>
      <p className="stub-note">
        When a pet goes missing near your area, Pawllo can send one
        notification so you can keep an eye out. No ads, no spam — only
        missing-pet alerts nearby, and you can turn them off anytime.
      </p>

      {state === "ios-install" && (
        <p className="form-note">
          On iPhone/iPad, add Pawllo to your home screen first (Share →
          Add to Home Screen), then open it from there to turn on alerts.
        </p>
      )}
      {state === "unsupported" && (
        <p className="form-note">
          This browser doesn&apos;t support push notifications. Try Pawllo
          in Chrome, Edge, Firefox, or installed on your home screen.
        </p>
      )}
      {state === "unconfigured" && (
        <p className="form-note">
          Push alerts isn&apos;t switched on yet on our side — the alerts
          list below still works, and this card will light up once
          notifications are configured.
        </p>
      )}
      {state === "denied" && (
        <p className="form-note">
          Notifications are blocked for Pawllo in your browser settings.
          To allow them, open your browser&apos;s site settings for this
          site, set Notifications to Allow, then come back here.
        </p>
      )}

      {(state === "can-enable" || state === "on") && (
        <>
          <div className="notify-fields">
            <label>
              Your city / area
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onBlur={() => subscribed && savePreferences({ city })}
                placeholder="Hamilton, NJ"
              />
            </label>
            <label>
              Alert radius
              <select
                value={radiusKm}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setRadiusKm(value);
                  if (subscribed) savePreferences({ radiusKm: value });
                }}
              >
                {PUSH_RADIUS_OPTIONS_KM.map((km) => (
                  <option key={km} value={km}>
                    Within {km} km
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="notify-actions">
            <button
              type="button"
              className="button-ghost"
              disabled={busy}
              onClick={async () => {
                setNote(null);
                try {
                  const pos = await getCurrentPosition();
                  setCoords(pos);
                  if (subscribed) savePreferences({ coords: pos });
                  setNote("Approximate area saved (rounded to ~1 km, never your exact address).");
                } catch (e) {
                  setNote(
                    e instanceof Error
                      ? e.message
                      : "Couldn't get your location — your city works too."
                  );
                }
              }}
            >
              {coords ? "Area saved ✓" : "Use my approximate location"}
            </button>
            {state === "can-enable" ? (
              <button type="button" className="primary" disabled={busy} onClick={enable}>
                {busy ? "Turning on…" : "Turn on alerts"}
              </button>
            ) : (
              <button type="button" className="button-ghost" disabled={busy} onClick={disable}>
                {busy ? "Turning off…" : "Turn off alerts"}
              </button>
            )}
          </div>
          {state === "on" && (
            <label className="notify-toggle">
              <input
                type="checkbox"
                checked={notifyNearby}
                onChange={(e) => {
                  setNotifyNearby(e.target.checked);
                  savePreferences({ notifyNearby: e.target.checked });
                }}
              />
              Missing-pet alerts nearby — alerts are on for this device
            </label>
          )}
          {!coords && !city.trim() && state === "can-enable" && (
            <p className="stub-note">
              Add your city or approximate location so we only ping you
              about pets actually near you.
            </p>
          )}
        </>
      )}

      {needsLogin && (
        <p className="form-note">
          <Link href="/login">Sign in first</Link> so alerts are tied to
          your account — then tap Turn on alerts again.
        </p>
      )}
      {note && <p className="form-note" aria-live="polite">{note}</p>}
    </section>
  );
}
