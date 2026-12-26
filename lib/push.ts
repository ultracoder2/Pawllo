import { haversineKm, roundCoord } from "@/lib/alerts";

// Pure Web Push logic: subscription validation, row building, nearby
// targeting, notification payloads, and permission-UI state.
// Framework-free and unit-tested; used by the notification settings
// card (browser) and the notify-alert route handler (server).
//
// Privacy: subscriber coordinates are rounded to ~1 km before storage
// (same rule as missing-pet alerts), never an exact home address.
// Push payloads never contain owner contact info.

export const DEFAULT_PUSH_RADIUS_KM = 25;
export const PUSH_RADIUS_OPTIONS_KM = [10, 25, 50] as const;

export interface BrowserPushSubscription {
  endpoint?: string;
  keys?: { p256dh?: string; auth?: string };
}

export function validatePushSubscription(
  sub: BrowserPushSubscription | null | undefined
): string | null {
  if (!sub) return "No push subscription from the browser.";
  if (!sub.endpoint) return "Push subscription is missing its endpoint.";
  let url: URL;
  try {
    url = new URL(sub.endpoint);
  } catch {
    return "Push subscription endpoint isn't a valid URL.";
  }
  if (url.protocol !== "https:") return "Push subscription endpoint must be https.";
  if (!sub.keys?.p256dh || !sub.keys?.auth)
    return "Push subscription is missing its encryption keys.";
  return null;
}

export interface PushSubscriptionRow {
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  radius_km: number;
  notify_missing_nearby: boolean;
}

export function clampPushRadiusKm(radiusKm: number | undefined): number {
  if (!Number.isFinite(radiusKm)) return DEFAULT_PUSH_RADIUS_KM;
  return Math.min(100, Math.max(1, Math.round(radiusKm as number)));
}

export function buildPushSubscriptionRow(input: {
  userId: string;
  subscription: BrowserPushSubscription;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  radiusKm?: number;
  notifyMissingNearby?: boolean;
}): PushSubscriptionRow {
  return {
    user_id: input.userId,
    endpoint: input.subscription.endpoint ?? "",
    p256dh: input.subscription.keys?.p256dh ?? "",
    auth: input.subscription.keys?.auth ?? "",
    city: input.city?.trim() || null,
    latitude: input.latitude != null ? roundCoord(input.latitude) : null,
    longitude: input.longitude != null ? roundCoord(input.longitude) : null,
    radius_km: clampPushRadiusKm(input.radiusKm),
    notify_missing_nearby: input.notifyMissingNearby ?? true,
  };
}

// --- Nearby targeting ------------------------------------------------------
// A subscriber is notified when they opted in, aren't the reporter, and
// either (a) their approximate location is within their chosen radius of
// the alert, or (b) coordinates are missing and the city matches.
// Candidates may carry precomputed distance_km / city_match from the
// Supabase RPC (which never returns subscriber coordinates to the
// reporter); otherwise distance is computed here with haversine.

export interface PushTargetCandidate {
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  notify_missing_nearby: boolean;
  radius_km: number;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  distance_km?: number | null;
  city_match?: boolean | null;
}

export interface PushAlertLocation {
  id: string;
  reporter_id: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
}

// "Hamilton, NJ" / "hamilton" / "Hamilton Township" -> "hamilton"
export function normalizeCity(city: string | null | undefined): string {
  if (!city) return "";
  return city
    .split(",")[0]
    .trim()
    .toLowerCase()
    .replace(/\s+(township|twp\.?|borough|boro|city)$/i, "")
    .trim();
}

export function citiesMatch(a: string | null, b: string | null): boolean {
  const na = normalizeCity(a);
  const nb = normalizeCity(b);
  return na.length > 0 && na === nb;
}

export function selectPushTargets(
  alert: PushAlertLocation,
  candidates: PushTargetCandidate[]
): PushTargetCandidate[] {
  const seen = new Set<string>();
  const targets: PushTargetCandidate[] = [];
  for (const c of candidates) {
    if (seen.has(c.endpoint)) continue;
    seen.add(c.endpoint);
    if (c.user_id === alert.reporter_id) continue;
    if (!c.notify_missing_nearby) continue;
    const radius = clampPushRadiusKm(c.radius_km);

    let distance: number | null = c.distance_km ?? null;
    if (
      distance == null &&
      c.latitude != null &&
      c.longitude != null &&
      alert.latitude != null &&
      alert.longitude != null
    ) {
      distance = haversineKm(
        { lat: alert.latitude, lng: alert.longitude },
        { lat: c.latitude, lng: c.longitude }
      );
    }
    if (distance != null) {
      if (distance <= radius) targets.push(c);
      continue;
    }
    // No coordinates on one side: city match is the fallback signal.
    const cityMatch = c.city_match ?? citiesMatch(c.city, alert.city);
    if (cityMatch) targets.push(c);
  }
  return targets;
}

// --- Payload ---------------------------------------------------------------

export interface MissingPetPushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

export function buildMissingPetPushPayload(input: {
  alertId: string;
  petName: string;
  city: string;
}): MissingPetPushPayload {
  return {
    title: `Missing pet near you: ${input.petName}`,
    body: `${input.petName} was last seen near ${input.city}. Tap to see the alert and help get them home.`,
    url: `/alerts?alert=${input.alertId}`,
    tag: `missing-alert-${input.alertId}`,
  };
}

// Push services return 404/410 when a subscription is gone for good.
export function isExpiredPushStatus(status: number | undefined): boolean {
  return status === 404 || status === 410;
}

// --- VAPID / permission UI state -------------------------------------------

export function isVapidConfigured(env: {
  publicKey?: string | null;
  privateKey?: string | null;
  subject?: string | null;
}): boolean {
  return Boolean(env.publicKey && env.privateKey && env.subject);
}

// applicationServerKey for pushManager.subscribe()
export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

export type PushUiState =
  | "unsupported"
  | "ios-install"
  | "unconfigured"
  | "denied"
  | "can-enable"
  | "on";

export function derivePushUiState(input: {
  supported: boolean;
  iosNeedsInstall: boolean;
  vapidPublicKey: string | null | undefined;
  permission: NotificationPermission;
  subscribed: boolean;
}): PushUiState {
  if (input.iosNeedsInstall) return "ios-install";
  if (!input.supported) return "unsupported";
  if (!input.vapidPublicKey) return "unconfigured";
  if (input.permission === "denied") return "denied";
  if (input.permission === "granted" && input.subscribed) return "on";
  return "can-enable";
}
