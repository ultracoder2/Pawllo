"use client";

import { useEffect, useState } from "react";
import PawMark from "@/components/PawMark";
import {
  INSTALL_DISMISSED_KEY,
  isIosDevice,
  isStandaloneDisplay,
  shouldShowInstallPrompt,
} from "@/lib/install";

// PWA install banner. Captures beforeinstallprompt (Chrome/Edge/Android)
// so Pawllo can offer its own friendly prompt instead of the browser's;
// iOS Safari gets Add to Home Screen guidance. Dismissal is remembered
// for 30 days (lib/install.ts) — helpful, never naggy. Installing is
// what unlocks push on iOS and makes missing-pet alerts feel native.

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const standalone = isStandaloneDisplay({
      standaloneMedia: window.matchMedia("(display-mode: standalone)").matches,
      navigatorStandalone: (navigator as { standalone?: boolean }).standalone,
    });
    const ios = isIosDevice(navigator.userAgent);
    setIsIos(ios);
    const dismissedRaw = window.localStorage.getItem(INSTALL_DISMISSED_KEY);
    const dismissedAt = dismissedRaw ? Number(dismissedRaw) : null;

    const evaluate = (hasDeferredPrompt: boolean) =>
      setVisible(
        shouldShowInstallPrompt({
          standalone,
          hasDeferredPrompt,
          isIos: ios,
          dismissedAt,
          now: Date.now(),
        })
      );

    evaluate(false);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      evaluate(true);
    };
    const onInstalled = () => setVisible(false);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!visible) return null;

  function dismiss() {
    window.localStorage.setItem(INSTALL_DISMISSED_KEY, String(Date.now()));
    setVisible(false);
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome === "accepted") setVisible(false);
    else dismiss();
  }

  return (
    <div className="install-banner" role="region" aria-label="Install Pawllo">
      <PawMark size={22} />
      <p>
        <strong>Install Pawllo</strong>
        {isIos && !deferred
          ? " — tap Share, then Add to Home Screen, for missing-pet alerts on your phone."
          : " for one-tap access and missing-pet alerts near you."}
      </p>
      {deferred && (
        <button type="button" className="primary install-button" onClick={install}>
          Install
        </button>
      )}
      <button
        type="button"
        className="install-dismiss"
        aria-label="Dismiss install prompt"
        onClick={dismiss}
      >
        ✕
      </button>
    </div>
  );
}
