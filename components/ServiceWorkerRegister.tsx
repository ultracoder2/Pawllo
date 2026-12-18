"use client";

import { useEffect } from "react";

// Registers the PWA service worker (public/sw.js).
// Production only: in dev, a service worker just causes stale-page confusion.
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Non-fatal: the site works fine without offline support.
    });
  }, []);

  return null;
}
