import { describe, expect, it } from "vitest";
import {
  INSTALL_DISMISS_DAYS,
  isIosDevice,
  isStandaloneDisplay,
  shouldShowInstallPrompt,
} from "@/lib/install";

const now = new Date("2026-12-25T12:00:00Z").getTime();
const day = 24 * 60 * 60 * 1000;

describe("isIosDevice", () => {
  it("detects iPhone/iPad Safari user agents", () => {
    expect(
      isIosDevice(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15"
      )
    ).toBe(true);
    expect(isIosDevice("Mozilla/5.0 (Linux; Android 14; Pixel 8)")).toBe(false);
  });
});

describe("isStandaloneDisplay", () => {
  it("true when display-mode standalone or iOS navigator.standalone", () => {
    expect(isStandaloneDisplay({ standaloneMedia: true })).toBe(true);
    expect(isStandaloneDisplay({ navigatorStandalone: true })).toBe(true);
    expect(isStandaloneDisplay({})).toBe(false);
  });
});

describe("shouldShowInstallPrompt", () => {
  const base = {
    standalone: false,
    hasDeferredPrompt: true,
    isIos: false,
    dismissedAt: null as number | null,
    now,
  };
  it("shows when the browser offered install and not dismissed", () => {
    expect(shouldShowInstallPrompt(base)).toBe(true);
  });
  it("shows iOS add-to-home-screen guidance without a deferred prompt", () => {
    expect(
      shouldShowInstallPrompt({ ...base, hasDeferredPrompt: false, isIos: true })
    ).toBe(true);
  });
  it("never shows when already installed (standalone)", () => {
    expect(shouldShowInstallPrompt({ ...base, standalone: true })).toBe(false);
  });
  it("does not nag: hidden for the dismiss window, then may re-show", () => {
    expect(
      shouldShowInstallPrompt({ ...base, dismissedAt: now - 1 * day })
    ).toBe(false);
    expect(
      shouldShowInstallPrompt({
        ...base,
        dismissedAt: now - (INSTALL_DISMISS_DAYS + 1) * day,
      })
    ).toBe(true);
  });
  it("hidden when no install path exists (desktop browser, no prompt)", () => {
    expect(shouldShowInstallPrompt({ ...base, hasDeferredPrompt: false })).toBe(false);
  });
});
