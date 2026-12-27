"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  buildAlertInsert,
  buildAlertUpdate,
  validateAlertForm,
} from "@/lib/alerts";
import type { MissingAlert } from "@/lib/types";
import { getCurrentPosition, reverseGeocodeCity } from "@/lib/geocode";
import { roundCoord } from "@/lib/alerts";

// Report a pet missing (create) or edit an existing active alert.
// Owner-only in UI; RLS enforces owner-only insert / reporter update.
export default function ReportMissingForm({
  petId,
  petName,
  defaultCity = "",
  alert,
  onDone,
}: {
  petId: string;
  petName: string;
  defaultCity?: string;
  alert?: MissingAlert; // present = edit mode
  onDone?: () => void;
}) {
  const router = useRouter();
  const [city, setCity] = useState(alert?.city ?? defaultCity);
  const [lastSeenAt, setLastSeenAt] = useState(
    alert?.last_seen_at ? alert.last_seen_at.slice(0, 16) : ""
  );
  const [description, setDescription] = useState(alert?.description ?? "");
  const [contactPhone, setContactPhone] = useState(alert?.contact_phone ?? "");
  const [contactEmail, setContactEmail] = useState(alert?.contact_email ?? "");
  const [radiusKm, setRadiusKm] = useState(alert?.radius_km ?? 5);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    alert?.latitude != null && alert?.longitude != null
      ? { lat: alert.latitude, lng: alert.longitude }
      : null
  );
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      city, lastSeenAt, description, contactPhone, contactEmail, radiusKm,
      latitude: coords?.lat ?? null, longitude: coords?.lng ?? null,
    };
    const invalid = validateAlertForm(input);
    if (invalid) {
      setError(invalid);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    let newAlertId: string | null = null;
    let writeError: { message: string } | null = null;
    if (alert) {
      const res = await supabase
        .from("missing_alerts")
        .update(buildAlertUpdate(input))
        .eq("id", alert.id);
      writeError = res.error;
    } else {
      const res = await supabase
        .from("missing_alerts")
        .insert(buildAlertInsert({ ...input, petId, reporterId: user.id }))
        .select("id")
        .single();
      writeError = res.error;
      newAlertId = res.data?.id ?? null;
    }

    if (!writeError && newAlertId) {
      // Ping opted-in neighbors (Web Push). Best-effort: the alert is
      // live either way, and the route no-ops until VAPID is configured.
      try {
        await fetch("/api/push/notify-alert", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ alertId: newAlertId }),
        });
      } catch {
        // Non-fatal.
      }
    }

    setBusy(false);
    if (writeError) {
      setError(
        writeError.message.includes("contact_")
          ? "Alert contact columns aren't set up in the database yet — run the latest supabase/schema.sql block in the dashboard."
          : `Couldn't save the alert: ${writeError.message}`
      );
      return;
    }
    onDone?.();
    router.refresh();
    if (!alert) router.push("/alerts");
  }

  return (
    <form className="waitlist-form alert-form" onSubmit={onSubmit}>
      <h2>{alert ? `Edit alert for ${petName}` : `Report ${petName} missing`}</h2>
      <label>
        Last seen city / area
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Hamilton, NJ — near Veterans Park"
          required
        />
      </label>
      <div className="alert-location">
        <button
          type="button"
          className="button-ghost"
          disabled={locating}
          onClick={async () => {
            setLocating(true);
            setError(null);
            try {
              const pos = await getCurrentPosition();
              setCoords(pos);
              const label = await reverseGeocodeCity(pos.lat, pos.lng);
              if (label && !city.trim()) setCity(label);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Couldn't get your location.");
            } finally {
              setLocating(false);
            }
          }}
        >
          {locating ? "Locating…" : "Use my current location"}
        </button>
        {coords && (
          <span className="stub-note">
            Approximate area saved ({roundCoord(coords.lat)}, {roundCoord(coords.lng)})
            — rounded to ~1 km, never your exact address.
          </span>
        )}
      </div>
      <label>
        Last seen date &amp; time
        <input
          type="datetime-local"
          value={lastSeenAt}
          onChange={(e) => setLastSeenAt(e.target.value)}
        />
      </label>
      <label>
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Collar color, markings, shy or friendly…"
          maxLength={1000}
          rows={3}
        />
      </label>
      <label>
        Contact phone
        <input
          type="tel"
          value={contactPhone}
          onChange={(e) => setContactPhone(e.target.value)}
          placeholder="609-555-0100"
        />
      </label>
      <label>
        Contact email
        <input
          type="email"
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </label>
      <label>
        Alert radius (km)
        <input
          type="number"
          min={1}
          max={100}
          value={radiusKm}
          onChange={(e) => setRadiusKm(Number(e.target.value))}
        />
      </label>
      <p className="stub-note">
        Contact info is only shown when someone taps “I spotted this pet”.
      </p>
      <button type="submit" className="primary" disabled={busy}>
        {busy
          ? "Saving…"
          : alert
            ? "Save alert changes"
            : `Report ${petName} missing`}
      </button>
      {error && <p className="form-note" role="alert">{error}</p>}
    </form>
  );
}
