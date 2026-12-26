import { describe, expect, it } from "vitest";
import {
  buildMissingPetPushPayload,
  buildPushSubscriptionRow,
  derivePushUiState,
  isExpiredPushStatus,
  isVapidConfigured,
  selectPushTargets,
  urlBase64ToUint8Array,
  validatePushSubscription,
  type PushTargetCandidate,
} from "@/lib/push";

const validSub = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
  keys: { p256dh: "BP256dhKeyValue", auth: "authSecretValue" },
};

describe("validatePushSubscription", () => {
  it("accepts a well-formed browser subscription", () => {
    expect(validatePushSubscription(validSub)).toBeNull();
  });
  it("rejects missing / non-https endpoints", () => {
    expect(validatePushSubscription(null)).toMatch(/subscription/i);
    expect(validatePushSubscription({ ...validSub, endpoint: "" })).toMatch(/endpoint/i);
    expect(
      validatePushSubscription({ ...validSub, endpoint: "http://example.com/x" })
    ).toMatch(/endpoint/i);
    expect(
      validatePushSubscription({ ...validSub, endpoint: "not a url" })
    ).toMatch(/endpoint/i);
  });
  it("rejects missing keys", () => {
    expect(
      validatePushSubscription({ endpoint: validSub.endpoint, keys: { p256dh: "", auth: "x" } })
    ).toMatch(/key/i);
    expect(validatePushSubscription({ endpoint: validSub.endpoint })).toMatch(/key/i);
  });
});

describe("buildPushSubscriptionRow", () => {
  it("rounds coordinates to ~1km and defaults radius to 25km, opted in", () => {
    const row = buildPushSubscriptionRow({
      userId: "user-1",
      subscription: validSub,
      city: " Hamilton, NJ ",
      latitude: 40.222601,
      longitude: -74.662301,
    });
    expect(row).toMatchObject({
      user_id: "user-1",
      endpoint: validSub.endpoint,
      p256dh: "BP256dhKeyValue",
      auth: "authSecretValue",
      city: "Hamilton, NJ",
      latitude: 40.22,
      longitude: -74.66,
      radius_km: 25,
      notify_missing_nearby: true,
    });
  });
  it("keeps explicit radius / opt-out and null location", () => {
    const row = buildPushSubscriptionRow({
      userId: "user-1",
      subscription: validSub,
      radiusKm: 10,
      notifyMissingNearby: false,
    });
    expect(row.radius_km).toBe(10);
    expect(row.notify_missing_nearby).toBe(false);
    expect(row.latitude).toBeNull();
    expect(row.city).toBeNull();
  });
  it("clamps radius into 1..100", () => {
    expect(
      buildPushSubscriptionRow({ userId: "u", subscription: validSub, radiusKm: 500 }).radius_km
    ).toBe(100);
    expect(
      buildPushSubscriptionRow({ userId: "u", subscription: validSub, radiusKm: 0 }).radius_km
    ).toBe(1);
  });
});

const alert = {
  id: "alert-1",
  reporter_id: "reporter",
  city: "Hamilton, NJ",
  latitude: 40.22,
  longitude: -74.66,
};

function candidate(over: Partial<PushTargetCandidate>): PushTargetCandidate {
  return {
    user_id: "someone",
    endpoint: "https://push.example/1",
    p256dh: "k",
    auth: "a",
    notify_missing_nearby: true,
    radius_km: 25,
    city: null,
    latitude: 40.23, // ~1.1km away
    longitude: -74.66,
    ...over,
  };
}

describe("selectPushTargets", () => {
  it("includes opted-in subscribers inside their radius", () => {
    expect(selectPushTargets(alert, [candidate({})])).toHaveLength(1);
  });
  it("excludes the reporter and opted-out subscribers", () => {
    expect(
      selectPushTargets(alert, [
        candidate({ user_id: "reporter" }),
        candidate({ user_id: "opted-out", notify_missing_nearby: false }),
      ])
    ).toHaveLength(0);
  });
  it("excludes subscribers beyond their chosen radius", () => {
    // Trenton-ish to ~55km north, radius 25 -> out; radius 100 -> in.
    const far = candidate({ latitude: 40.72, longitude: -74.66 });
    expect(selectPushTargets(alert, [far])).toHaveLength(0);
    expect(selectPushTargets(alert, [{ ...far, radius_km: 100 }])).toHaveLength(1);
  });
  it("falls back to city match when coordinates are missing", () => {
    const noCoords = candidate({ latitude: null, longitude: null, city: "hamilton" });
    expect(selectPushTargets(alert, [noCoords])).toHaveLength(1);
    expect(
      selectPushTargets(alert, [{ ...noCoords, city: "Princeton, NJ" }])
    ).toHaveLength(0);
    expect(
      selectPushTargets(alert, [{ ...noCoords, city: null }])
    ).toHaveLength(0);
  });
  it("uses precomputed distance / city match from the RPC when present", () => {
    const rpcRow = candidate({
      latitude: null,
      longitude: null,
      city: null,
      distance_km: 3.2,
    });
    expect(selectPushTargets(alert, [rpcRow])).toHaveLength(1);
    expect(selectPushTargets(alert, [{ ...rpcRow, distance_km: 80 }])).toHaveLength(0);
    expect(
      selectPushTargets(alert, [{ ...rpcRow, distance_km: null, city_match: true }])
    ).toHaveLength(1);
  });
  it("dedupes by endpoint", () => {
    expect(selectPushTargets(alert, [candidate({}), candidate({})])).toHaveLength(1);
  });
});

describe("buildMissingPetPushPayload", () => {
  it("builds a payload that opens the alerts page for the pet", () => {
    const payload = buildMissingPetPushPayload({
      alertId: "alert-1",
      petName: "Truffle",
      city: "Hamilton, NJ",
    });
    expect(payload.title).toMatch(/Truffle/);
    expect(payload.body).toMatch(/Hamilton/);
    expect(payload.url).toBe("/alerts?alert=alert-1");
    expect(payload.tag).toBe("missing-alert-alert-1");
  });
  it("never includes contact info", () => {
    const payload = buildMissingPetPushPayload({
      alertId: "a",
      petName: "Waffle",
      city: "Trenton, NJ",
    });
    expect(JSON.stringify(payload)).not.toMatch(/@|555|phone/i);
  });
});

describe("isExpiredPushStatus", () => {
  it("treats 404/410 as expired, others as transient", () => {
    expect(isExpiredPushStatus(410)).toBe(true);
    expect(isExpiredPushStatus(404)).toBe(true);
    expect(isExpiredPushStatus(500)).toBe(false);
    expect(isExpiredPushStatus(undefined)).toBe(false);
  });
});

describe("urlBase64ToUint8Array", () => {
  it("decodes a base64url VAPID public key", () => {
    // "hello" base64url-encoded without padding
    expect([...urlBase64ToUint8Array("aGVsbG8")]).toEqual([104, 101, 108, 108, 111]);
  });
});

describe("isVapidConfigured / derivePushUiState", () => {
  it("requires public key, private key and subject server-side", () => {
    expect(isVapidConfigured({ publicKey: "p", privateKey: "k", subject: "mailto:a@b.c" })).toBe(true);
    expect(isVapidConfigured({ publicKey: "p" })).toBe(false);
    expect(isVapidConfigured({})).toBe(false);
  });
  it("derives UI states in priority order", () => {
    const base = {
      supported: true,
      iosNeedsInstall: false,
      vapidPublicKey: "key",
      permission: "default" as NotificationPermission,
      subscribed: false,
    };
    expect(derivePushUiState({ ...base, supported: false })).toBe("unsupported");
    expect(derivePushUiState({ ...base, iosNeedsInstall: true })).toBe("ios-install");
    expect(derivePushUiState({ ...base, vapidPublicKey: null })).toBe("unconfigured");
    expect(derivePushUiState({ ...base, permission: "denied" })).toBe("denied");
    expect(derivePushUiState(base)).toBe("can-enable");
    expect(derivePushUiState({ ...base, permission: "granted", subscribed: true })).toBe("on");
    expect(derivePushUiState({ ...base, permission: "granted" })).toBe("can-enable");
  });
});
