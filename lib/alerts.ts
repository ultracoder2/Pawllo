import type { AlertStatus, MissingAlert } from "@/lib/types";
import { isValidEmail } from "@/lib/validation";

// Pure missing-pet alert logic: validation, payload builders, status
// transitions, filtering/sorting. Framework-free and unit-tested;
// reused by the report form, alert cards, and the alerts list.

export interface AlertFormInput {
  city: string;
  lastSeenAt: string; // datetime-local value, may be ""
  description: string;
  contactPhone: string;
  contactEmail: string;
  radiusKm: number;
  latitude?: number | null;
  longitude?: number | null;
}

export function validateAlertForm(input: AlertFormInput): string | null {
  if (!input.city.trim()) return "Where was your pet last seen? Add a city or area.";
  if (!input.contactPhone.trim() && !input.contactEmail.trim())
    return "Add a contact phone or email so finders can reach you.";
  if (input.contactEmail.trim() && !isValidEmail(input.contactEmail))
    return "That contact email doesn't look right.";
  if (!Number.isFinite(input.radiusKm) || input.radiusKm <= 0 || input.radiusKm > 100)
    return "Alert radius must be between 1 and 100 km.";
  if (input.lastSeenAt) {
    const when = new Date(input.lastSeenAt);
    if (Number.isNaN(when.getTime())) return "Last-seen date/time doesn't look right.";
    if (when.getTime() > Date.now()) return "Last seen can't be in the future.";
  }
  return null;
}

function alertFields(input: AlertFormInput) {
  return {
    city: input.city.trim(),
    description: input.description.trim() || null,
    contact_phone: input.contactPhone.trim() || null,
    contact_email: input.contactEmail.trim().toLowerCase() || null,
    radius_km: input.radiusKm,
    last_seen_at: input.lastSeenAt ? new Date(input.lastSeenAt).toISOString() : null,
    // Privacy: only approximate (~1 km) coordinates are ever stored.
    latitude: input.latitude != null ? roundCoord(input.latitude) : null,
    longitude: input.longitude != null ? roundCoord(input.longitude) : null,
  };
}

export function buildAlertInsert(
  input: AlertFormInput & { petId: string; reporterId: string }
) {
  return {
    pet_id: input.petId,
    reporter_id: input.reporterId,
    status: "active" as AlertStatus,
    ...alertFields(input),
  };
}

export function buildAlertUpdate(input: AlertFormInput) {
  return alertFields(input);
}

// active → found | closed; found/closed are terminal.
export function canTransitionAlertStatus(from: AlertStatus, to: AlertStatus): boolean {
  return from === "active" && (to === "found" || to === "closed");
}

export function filterAlertsByCity<T extends { city: string }>(
  alerts: T[],
  query: string
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return alerts;
  return alerts.filter((a) => a.city.toLowerCase().includes(q));
}

export function sortAlertsNewest<T extends { created_at: string }>(alerts: T[]): T[] {
  return [...alerts].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function splitAlerts<T extends MissingAlert>(alerts: T[]) {
  const sorted = sortAlertsNewest(alerts);
  return {
    active: sorted.filter((a) => a.status === "active"),
    reunited: sorted.filter((a) => a.status === "found"),
  };
}

export function contactLinks(alert: Pick<MissingAlert, "contact_phone" | "contact_email">) {
  let tel: string | null = null;
  if (alert.contact_phone) {
    const digits = alert.contact_phone.replace(/\D/g, "");
    if (digits.length === 10) tel = `tel:+1${digits}`;
    else if (digits.length > 0) tel = `tel:+${digits}`;
  }
  return {
    tel,
    mailto: alert.contact_email ? `mailto:${alert.contact_email}` : null,
  };
}


// --- Location (free stack: Geolocation API + haversine, no API keys) ---

export interface LatLng { lat: number; lng: number }

// Round to 2 decimals ≈ 1.1 km grid — approximate area, never exact.
export function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function alertDistanceKm(
  alert: Pick<MissingAlert, "latitude" | "longitude">,
  from: LatLng | null
): number | null {
  if (!from || alert.latitude == null || alert.longitude == null) return null;
  return haversineKm(from, { lat: alert.latitude, lng: alert.longitude });
}

export function sortAlertsByDistance<T extends MissingAlert>(
  alerts: T[],
  from: LatLng
): T[] {
  return [...alerts].sort((a, b) => {
    const da = alertDistanceKm(a, from);
    const db = alertDistanceKm(b, from);
    if (da == null && db == null) return 0;
    if (da == null) return 1;
    if (db == null) return -1;
    return da - db;
  });
}

export function formatDistanceKm(km: number | null): string | null {
  if (km == null) return null;
  if (km < 1) return "<1 km away";
  return `~${km.toFixed(1)} km away`;
}
