# Spares — Proof, Tests & Transparency

Every claim on the Build Break submission is backed by code and live runs below.

## 1. Live Production Endpoints
- **Frontend:** https://www.ajinkyamulay.com/spares/ (GitHub Pages via `.github/workflows/deploy.yml`)
- **Production Convex Cloud:** `https://tacit-antelope-868.convex.cloud`
- **Same-Day Revival Routes (zero 3D printer required):**
  - `?eink=<slug>` — Monochrome E-Ink dashboard with live Open-Meteo weather + Convex-synced focus checklist
  - `?hub=<slug>` — Kitchen & Home Hub with live 5m/12m/25m countdown timer + Open-Meteo weather + Convex-synced list
  - `?webcam=<slug>` — Live camera framing + Rule-of-Thirds + softbox ring-light + Continuity Camera checklist

## 2. Automated Verification (`npm test`)
- `tests/sparesEngine.test.ts` (`5 tests`):
  - Generates `$0`-purchase builds from house inventory (`12` old items × `4` household surfaces → `13` catalog builds + dynamic custom builds)
  - Synthesizes dynamic connectors for pasted/custom items
  - Flags brittle walls, tight tolerances, and steep overhangs, then auto-fixes cleanly
  - Parses natural-language brain dumps into exact manufacturer millimeter specs
  - Verifies full-width printable dimensions across all 5 connector styles
- `tests/stlExport.test.ts` (`1 test` covering all `13` builds):
  - Runs Three.js `STLExporter` at true `1:1 mm` scale on every connector mesh
  - Verifies `minY === 0` (flat on print bed), `40mm < width < 220mm`, valid `solid` / `facet normal` ASCII STL output, and zero `NaN` vertices

## 3. Live 2-Tab Convex Multiplayer Verification
Verified via headless Chromium on `https://www.ajinkyamulay.com/spares/` against `https://tacit-antelope-868.convex.cloud`:
- Two browser tabs opened on the same `?drawer=<slug>` URL
- Switching builds in Tab A synced live to Tab B (`syncedPlanter: true`)
- Named presence indicator (`getActiveVisitors`) updated live across both tabs (`2 live · Cedar, Cobalt`)
- `consoleErrors: []`

## 4. Honest Disclosure (What Requires Env Keys vs Works Out-of-the-Box)
- **Convex:** 100% live in production (`drawers` + `presence` tables, queries, mutations, Node actions).
- **Mastra (`upcycle-architect-3step`):** Runs live in a Convex Node action (`convex/actions.ts`) as a 3-step deterministic physics + slicer-profile + deduplicated-eco workflow (cantilever bending torque in `N·mm`, print-bed orientation, infill, and savings). It does **not** call a paid LLM.
- **Firecrawl (`extractItemFromUrl`):** Calls live `https://api.firecrawl.dev/v1/scrape` structured extraction when `FIRECRAWL_API_KEY` is configured in Convex env; otherwise falls back honestly to our local URL/dimension parser (`"Item 120x80x40mm"`).
- **Snap Photo + Tag:** Uses your uploaded photo as a visual reference pinboard for 1-tap manufacturer-spec tagging — it does **not** fake computer-vision object detection.
