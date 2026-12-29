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

### 2026-12-29 - working tree
Built Spares end-to-end for Build Break Week 3: household inventory chips + Scan Drawer modal (1-click sample drawers and voice/text brain-dump), "Don't Buy → Make" build matcher with Surprise Me alchemy, daylight Three.js parametric CAD studio with full-width device capture, bottom-cup Mason Jar support, 40mm-aligned IKEA Skadis hooks, smooth Explode/Snap lerp, and 1:1 mm `.STL` export (`src/components/SparesScene3D.tsx`, `src/components/ScanDrawerModal.tsx`, `convex/lib/inventory.ts`, `convex/lib/partEngine.ts`). Added standalone live `?eink=<slug>` dashboard synced via Convex with live Open-Meteo weather (`src/components/EinkDashboardPage.tsx`), two-way Convex `?drawer=<slug>` realtime sync, Firecrawl URL dimension extraction, and 3-step Mastra physics/slicer workflow (`convex/schema.ts`, `convex/drawers.ts`, `convex/actions.ts`).
