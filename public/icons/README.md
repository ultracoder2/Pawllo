# PWA icons (placeholder)

The manifest expects these files — they don't exist yet, so "install app"
prompts won't show a proper icon until you add them:

- `icon-192.png` — 192x192
- `icon-512.png` — 512x512
- `icon-maskable-512.png` — 512x512 with safe padding (logo inside the
  center ~80% circle) for Android adaptive icons

Quick way: design a simple paw logo, export at 512x512, then generate the
sizes with any icon generator (e.g. realfavicongenerator.net) and drop the
PNGs in this folder. No code changes needed.
