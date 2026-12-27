// Pawllo service worker.
// Strategy (tightened in the Dec 27, 2026 audit): network-first for
// pages (always fresh), cache-first ONLY for immutable static assets
// (/_next/static, icons, fonts), never cache RSC payloads (?_rsc),
// /api/ routes, or Supabase traffic. Plus Web Push for missing-pet
// alerts nearby (payload built in lib/push.ts).

const CACHE = "pawllo-v3";
const CORE_ASSETS = ["/", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never cache Supabase API/auth traffic.
  if (url.hostname.endsWith(".supabase.co")) return;
  // Same-origin only from here.
  if (url.origin !== self.location.origin) return;
  // Never intercept RSC payloads or API routes — always live.
  if (url.searchParams.has("_rsc")) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    // Pages: network first, fall back to cache when offline.
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(request).then((r) => r || caches.match("/"))
      )
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(?:woff2?|ttf|otf|png|jpg|jpeg|webp|svg|ico)$/.test(url.pathname);
  if (!isStatic) return; // everything else: straight to network

  // Static assets: cache first, then network (cache ok responses only).
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
    )
  );
});

// --- Web Push: missing-pet alerts nearby ---------------------------------

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }
  const title = payload.title || "Missing pet near you";
  const options = {
    body: payload.body || "A pet was reported missing near you. Tap to help.",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: payload.tag || "pawllo-missing-pet",
    renotify: true,
    data: { url: payload.url || "/alerts" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/alerts";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if (new URL(client.url).origin === self.location.origin) {
            client.navigate(url);
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      })
  );
});
