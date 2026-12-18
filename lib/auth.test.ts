import { describe, expect, it } from "vitest";
import {
  buildOAuthRedirectUrl,
  extractDisplayName,
  mapOAuthError,
  GOOGLE_NOT_ENABLED_MESSAGE,
} from "@/lib/auth";

describe("buildOAuthRedirectUrl", () => {
  it("points at /auth/callback on the given origin", () => {
    expect(buildOAuthRedirectUrl("https://pawllo.vercel.app")).toBe(
      "https://pawllo.vercel.app/auth/callback?next=/my-pets"
    );
  });

  it("tolerates a trailing slash on the origin", () => {
    expect(buildOAuthRedirectUrl("http://localhost:3000/")).toBe(
      "http://localhost:3000/auth/callback?next=/my-pets"
    );
  });

  it("supports a custom same-site next path", () => {
    expect(buildOAuthRedirectUrl("https://pawllo.vercel.app", "/feed")).toBe(
      "https://pawllo.vercel.app/auth/callback?next=/feed"
    );
  });
});

describe("mapOAuthError", () => {
  it("maps provider-not-enabled to the friendly message", () => {
    expect(
      mapOAuthError({ message: "Unsupported provider: provider is not enabled" })
    ).toBe(GOOGLE_NOT_ENABLED_MESSAGE);
    expect(mapOAuthError("provider is not enabled")).toBe(
      GOOGLE_NOT_ENABLED_MESSAGE
    );
    expect(GOOGLE_NOT_ENABLED_MESSAGE).toMatch(/isn't switched on yet/i);
    expect(GOOGLE_NOT_ENABLED_MESSAGE).toMatch(/email link/i);
  });

  it("maps other errors to a generic retry message, never raw text", () => {
    const msg = mapOAuthError({ message: "some raw supabase internals" });
    expect(msg).not.toContain("raw supabase");
    expect(msg).toMatch(/try again|email link/i);
  });

  it("handles null/undefined", () => {
    expect(mapOAuthError(null)).toMatch(/try again|email link/i);
    expect(mapOAuthError(undefined)).toMatch(/try again|email link/i);
  });
});

describe("extractDisplayName", () => {
  it("prefers full_name from Google metadata", () => {
    expect(
      extractDisplayName({ full_name: "Arun Singireddy", name: "Arun" })
    ).toBe("Arun Singireddy");
  });

  it("falls back to name", () => {
    expect(extractDisplayName({ name: "Arun" })).toBe("Arun");
  });

  it("trims whitespace and ignores blanks/non-strings", () => {
    expect(extractDisplayName({ full_name: "  Arun  " })).toBe("Arun");
    expect(extractDisplayName({ full_name: "   ", name: "Arun" })).toBe("Arun");
    expect(extractDisplayName({ full_name: 42 })).toBeNull();
  });

  it("returns null when metadata is missing/empty", () => {
    expect(extractDisplayName(null)).toBeNull();
    expect(extractDisplayName(undefined)).toBeNull();
    expect(extractDisplayName({})).toBeNull();
  });
});
