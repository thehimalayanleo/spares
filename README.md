# Spares

**Turn what you already own into new builds with custom 3D-printed connectors and live revival dashboards.**

Instead of spending \$50–\$250 on single-purpose gadgets while drawers of idle Kindles, spare phones, USB-C hubs, Bluetooth speakers, and mason jars sit unused, **Spares** maps your house inventory to exact manufacturer millimeter specs, surfaces `\$0`-purchase build ideas, generates a parametric 1:1 mm slicer-ready `.STL` connector in a daylight 3D studio, and gives you same-day software revival modes.

## Features
- **Zero-Ruler House Inventory (`Scan Drawer`):** 1-click Sample Drawers, Snap Photo + Tag reference checklist, Voice/Text Brain-Dump, or paste any product URL (**Firecrawl**).
- **"Don't Buy → Make" Ideation:** Compares every build against the commercial gadget it replaces (`\$249 → \$0.74` PLA), deduplicates CO₂e saved, intercepts common gadget links you're tempted to buy, and includes **`Surprise Me`** alchemy.
- **Daylight 3D CAD Studio + Real `.STL` Export:** Full-width parametric device cradles, bottom-cup Mason Jar holders, 40mm-aligned IKEA Skadis hooks, smooth **Snap ↔ Explode** view, **220×220mm virtual print-bed preview**, live FDM checks, and flat-on-bed 1:1 mm `.STL` download.
- **Same-Day Revival (`?eink=<slug>`):** Standalone full-screen monochrome E-Ink dashboard with live clock, free Open-Meteo weather, and live **Convex**-synced focus checklist.
- **Live Realtime Sync & Presence (`?drawer=<slug>`):** Share a drawer link to co-edit inventory and connector dimensions across tabs in real time with live presence badges.

## Stack (Build Break Week 3)
- **Convex:** Realtime database (`drawers`, `presence`), queries, mutations, and Node actions (`convex/`).
- **Firecrawl:** Structured product dimension extraction via `/v1/scrape` (`convex/actions.ts`).
- **Mastra:** 3-step `upcycle-architect-3step` workflow calculating cantilever bending torque, slicer print-bed orientation/infill, and deduplicated eco/wallet savings (`convex/actions.ts`).
- **Three.js + React + Vite + Tailwind CSS v4**

## Local Development
```bash
npm install
npx convex dev
npm run dev
```

## Tests
```bash
npm run build && npm test
```
