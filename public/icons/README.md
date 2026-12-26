# PWA icons

Icons are generated at runtime by `app/icons/[file]/route.tsx`
(cream paw on deep teal, coral accent) and served at the paths the
manifest references — no binary assets in the repo:

- `/icons/icon-192.png` — 192x192
- `/icons/icon-512.png` — 512x512
- `/icons/icon-maskable-512.png` — 512x512 full-bleed, safe padding

Replace with designed artwork anytime: drop PNGs with these names in
this folder (static files take precedence over the route).
