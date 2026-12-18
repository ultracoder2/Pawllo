import { describe, expect, it } from "vitest";
import {
  buildAlertInsert,
  buildAlertUpdate,
  canTransitionAlertStatus,
  contactLinks,
  filterAlertsByCity,
  sortAlertsNewest,
  splitAlerts,
  validateAlertForm,
} from "@/lib/alerts";
import type { MissingAlert } from "@/lib/types";

const valid = {
  city: "Hamilton, NJ",
  lastSeenAt: "2026-12-17T18:30",
  description: "Red collar, shy",
  contactPhone: "609-555-0100",
  contactEmail: "",
  radiusKm: 5,
};

function alert(over: Partial<MissingAlert>): MissingAlert {
  return {
    id: "a1", pet_id: "p1", reporter_id: "u1", city: "Trenton, NJ",
    latitude: null, longitude: null, radius_km: 5, status: "active",
    description: null, last_seen_at: null, contact_phone: null,
    contact_email: null, resolved_at: null,
    created_at: "2026-12-17T10:00:00Z", ...over,
  };
}

describe("validateAlertForm", () => {
  it("accepts a valid form with phone contact", () => {
    expect(validateAlertForm(valid)).toBeNull();
  });
  it("accepts email-only contact", () => {
    expect(validateAlertForm({ ...valid, contactPhone: "", contactEmail: "a@b.com" })).toBeNull();
  });
  it("requires city", () => {
    expect(validateAlertForm({ ...valid, city: "  " })).toMatch(/city|area/i);
  });
  it("requires at least one contact", () => {
    expect(validateAlertForm({ ...valid, contactPhone: "", contactEmail: "" })).toMatch(/contact/i);
  });
  it("rejects bad email and bad radius", () => {
    expect(validateAlertForm({ ...valid, contactEmail: "nope" })).toMatch(/email/i);
    expect(validateAlertForm({ ...valid, radiusKm: 0 })).toMatch(/radius/i);
    expect(validateAlertForm({ ...valid, radiusKm: 101 })).toMatch(/radius/i);
  });
  it("rejects a future last-seen time", () => {
    const future = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
    expect(validateAlertForm({ ...valid, lastSeenAt: future })).toMatch(/future/i);
  });
});

describe("buildAlertInsert / buildAlertUpdate", () => {
  it("builds trimmed insert payload with active status", () => {
    const row = buildAlertInsert({ petId: "p1", reporterId: "u1", ...valid, city: " Hamilton, NJ " });
    expect(row).toMatchObject({
      pet_id: "p1", reporter_id: "u1", city: "Hamilton, NJ", status: "active",
      contact_phone: "609-555-0100", contact_email: null, radius_km: 5,
    });
    expect(row.last_seen_at).toBe(new Date(valid.lastSeenAt).toISOString());
  });
  it("builds update payload without identity fields", () => {
    const row = buildAlertUpdate({ ...valid, contactEmail: " A@B.com " });
    expect(row.contact_email).toBe("a@b.com");
    expect(row).not.toHaveProperty("pet_id");
    expect(row).not.toHaveProperty("status");
  });
});

describe("status transitions", () => {
  it("active can go to found or closed", () => {
    expect(canTransitionAlertStatus("active", "found")).toBe(true);
    expect(canTransitionAlertStatus("active", "closed")).toBe(true);
  });
  it("found/closed are terminal, no no-op transitions", () => {
    expect(canTransitionAlertStatus("found", "active")).toBe(false);
    expect(canTransitionAlertStatus("closed", "found")).toBe(false);
    expect(canTransitionAlertStatus("active", "active")).toBe(false);
  });
});

describe("filter / sort / split", () => {
  const alerts = [
    alert({ id: "1", city: "Trenton, NJ", created_at: "2026-12-15T10:00:00Z" }),
    alert({ id: "2", city: "hamilton township", created_at: "2026-12-17T10:00:00Z" }),
    alert({ id: "3", city: "Trenton, NJ", status: "found", created_at: "2026-12-16T10:00:00Z" }),
  ];
  it("filters by city substring case-insensitively; empty query keeps all", () => {
    expect(filterAlertsByCity(alerts, "TRENTON").map((a) => a.id)).toEqual(["1", "3"]);
    expect(filterAlertsByCity(alerts, "  ")).toHaveLength(3);
    expect(filterAlertsByCity(alerts, "nowhere")).toHaveLength(0);
  });
  it("sorts newest first without mutating input", () => {
    const sorted = sortAlertsNewest(alerts);
    expect(sorted.map((a) => a.id)).toEqual(["2", "3", "1"]);
    expect(alerts[0].id).toBe("1");
  });
  it("splits active vs found, drops closed", () => {
    const { active, reunited } = splitAlerts([...alerts, alert({ id: "4", status: "closed" })]);
    expect(active.map((a) => a.id)).toEqual(["2", "1"]);
    expect(reunited.map((a) => a.id)).toEqual(["3"]);
  });
});

describe("contactLinks", () => {
  it("builds tel/mailto links, strips phone formatting", () => {
    expect(contactLinks(alert({ contact_phone: "(609) 555-0100", contact_email: "a@b.com" })))
      .toEqual({ tel: "tel:+16095550100", mailto: "mailto:a@b.com" });
  });
  it("returns nulls when no contact", () => {
    expect(contactLinks(alert({}))).toEqual({ tel: null, mailto: null });
  });
});

import {
  formatDistanceKm,
  haversineKm,
  roundCoord,
  sortAlertsByDistance,
} from "@/lib/alerts";

describe("location helpers", () => {
  it("rounds coordinates to ~1km (2 decimals)", () => {
    expect(roundCoord(40.222721)).toBe(40.22);
    expect(roundCoord(-74.674646)).toBe(-74.67);
  });
  it("haversine: Trenton to Hamilton NJ is a few km; same point is 0", () => {
    const d = haversineKm({ lat: 40.22, lng: -74.76 }, { lat: 40.24, lng: -74.67 });
    expect(d).toBeGreaterThan(5);
    expect(d).toBeLessThan(10);
    expect(haversineKm({ lat: 40.22, lng: -74.67 }, { lat: 40.22, lng: -74.67 })).toBe(0);
  });
  it("sorts alerts by distance, alerts without coords last", () => {
    const near = alert({ id: "near", latitude: 40.23, longitude: -74.68 });
    const far = alert({ id: "far", latitude: 41.0, longitude: -74.0 });
    const none = alert({ id: "none" });
    const sorted = sortAlertsByDistance([far, none, near], { lat: 40.22, lng: -74.67 });
    expect(sorted.map((a) => a.id)).toEqual(["near", "far", "none"]);
  });
  it("formats distance for display", () => {
    expect(formatDistanceKm(0.4)).toMatch(/<1 km|0\.4/);
    expect(formatDistanceKm(3.26)).toBe("~3.3 km away");
    expect(formatDistanceKm(null)).toBeNull();
  });
  it("buildAlertInsert stores rounded coords only", () => {
    const row = buildAlertInsert({
      petId: "p1", reporterId: "u1", ...valid,
      latitude: 40.222721, longitude: -74.674646,
    });
    expect(row.latitude).toBe(40.22);
    expect(row.longitude).toBe(-74.67);
  });
});
