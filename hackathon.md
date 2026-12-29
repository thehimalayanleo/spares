# Hackathon log

- **Project:** Spares
- **Event:** Build Break
- **What it does:** Turn what you already own into new builds with custom 3D-printed connectors (.STL) and live revival dashboards.
- **Live app:** https://www.ajinkyamulay.com/spares/
- **Repo:** https://github.com/thehimalayanleo/spares
- **Frontend:** Other
- **Convex deployment:** https://tacit-antelope-868.convex.cloud
- **Components:** none
- **Partner stack:** convex, firecrawl, mastra
- **Convex features:** schema, tables, indexes, queries, mutations, actions, realtime queries
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-29T01:25:00Z
- **Last updated:** 2026-12-29T02:00:00Z

## Partner evidence

- **Convex:** live drawer sync, realtime presence, E-Ink task persistence, queries, mutations, Node actions (`convex/schema.ts`, `convex/drawers.ts`, `convex/actions.ts`, `src/main.tsx`, `src/App.tsx`, `src/components/EinkDashboardPage.tsx`)
- **Firecrawl:** product URL structured mm dimension extraction via `/v1/scrape` with honest local parser fallback (`convex/actions.ts`)
- **Mastra:** 3-step `upcycle-architect-3step` workflow computing cantilever bending torque, slicer print-bed orientation/infill, and deduplicated CO₂e/savings (`convex/actions.ts`, `package.json`)

## Log

### 2026-12-29 - 85c7f5b
Shipped Spares v1 for Build Break Week 3: household inventory chips + Scan Drawer modal (1-click sample drawers, Snap Photo + Tag, voice/text brain-dump), "Don't Buy → Make" build matcher with Surprise Me alchemy, daylight Three.js parametric CAD studio with full-width device capture, bottom-cup Mason Jar support, 40mm-aligned IKEA Skadis hooks, smooth Explode/Snap lerp, 220mm virtual print bed, and 1:1 mm `.STL` export (`src/components/SparesScene3D.tsx`, `src/components/ScanDrawerModal.tsx`, `convex/lib/inventory.ts`, `convex/lib/partEngine.ts`). Deployed production Convex Cloud (`https://tacit-antelope-868.convex.cloud`) with live `?drawer=<slug>` realtime sync, presence, standalone `?eink=<slug>` dashboard (`src/components/EinkDashboardPage.tsx`), Firecrawl URL extraction, and 3-step Mastra physics/slicer workflow (`convex/schema.ts`, `convex/drawers.ts`, `convex/actions.ts`).

### 2026-12-29 - d6e2dc5
Added live `?hub=<slug>` Home & Kitchen Hub revival route with interactive countdown timer, Open-Meteo weather, and Convex-synced home list (`src/components/HomeHubPage.tsx`), one-click "About to buy?" shopping interrupter pills, optional personalized backplate stamp, 3D CAD millimeter width guide lines on the 220mm bed, and automated 1:1 mm `.STL` facet/bounding-box verification tests across all connector styles (`tests/stlExport.test.ts`).

### 2026-12-29 - eaf08f9
Expanded Spares with named Convex multiplayer visitors (`Cedar`, `Cobalt`, `Sage`, `Ochre`, `Indigo`, `Slate`) + view-only `?view=1` share mode (`convex/schema.ts`, `convex/drawers.ts`, `src/App.tsx`), added 4 new everyday household items (`Old Switch`, `Smart Mini`, `Power Bank`, `Earbuds Case` → 13 catalog `$0` builds), added live `?webcam=<slug>` Studio Webcam & Ring-Light revival mode (`src/components/WebcamStudioPage.tsx`), added top-right live 3D CAD engineering spec HUD, isolated per-session visitor drawer slugs to prevent concurrent judging collisions, renamed `AI Audit` to `Load Audit` for transparency, and published `docs/PROOF.md`.
