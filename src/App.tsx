import { useEffect, useMemo, useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  Sparkles,
  Leaf,
  Share2,
  Link2,
  Layers,
  Eye,
  RotateCcw,
  Monitor,
  Check,
  Wrench,
  Loader2,
  ScanLine,
  Dices,
  Users,
} from "lucide-react";
import { api } from "../convex/_generated/api";
import {
  DEFAULT_INVENTORY_IDS,
  HOUSEHOLD_CATALOG,
  getItemById,
  type HouseholdItem,
} from "../convex/lib/inventory";
import {
  autoFixPartParams,
  evaluateConnectorPrint,
  generateBuildOptions,
  type PartParams,
} from "../convex/lib/partEngine";
import { SparesScene3D, type SparesSceneHandle } from "./components/SparesScene3D";
import { EinkDashboardPage } from "./components/EinkDashboardPage";
import { HomeHubPage } from "./components/HomeHubPage";
import { WebcamStudioPage } from "./components/WebcamStudioPage";
import { ScanDrawerModal } from "./components/ScanDrawerModal";

const PLA_COLORS = [
  { name: "Terracotta", hex: "#d96b43" },
  { name: "Cobalt", hex: "#3b6fd8" },
  { name: "Forest Sage", hex: "#3d8b6c" },
  { name: "Charcoal", hex: "#30353d" },
];

function getRoomSlug(): string {
  const params = new URLSearchParams(window.location.search);
  const existing =
    params.get("drawer") || params.get("eink") || params.get("hub") || params.get("webcam");
  if (existing && /^[a-z0-9-]{3,32}$/i.test(existing)) return existing;
  // Isolate every fresh visitor on their own drawer slug so concurrent judges never overwrite each other
  const key = "spares_local_drawer_slug";
  try {
    const saved = sessionStorage.getItem(key);
    if (saved && /^[a-z0-9-]{3,32}$/i.test(saved)) return saved;
    const fresh = `drawer-${Math.random().toString(36).slice(2, 7)}`;
    sessionStorage.setItem(key, fresh);
    return fresh;
  } catch {
    return `drawer-${Math.random().toString(36).slice(2, 7)}`;
  }
}

function getRevivalRoute(): "studio" | "eink" | "hub" | "webcam" {
  const params = new URLSearchParams(window.location.search);
  if (params.has("eink")) return "eink";
  if (params.has("hub")) return "hub";
  if (params.has("webcam")) return "webcam";
  return "studio";
}

function isViewOnlyUrl(): boolean {
  return new URLSearchParams(window.location.search).get("view") === "1";
}

interface ActiveVisitor {
  clientId: string;
  name: string;
  color: string;
}

function ConvexSyncBridge({
  slug,
  viewOnly,
  inventoryIds,
  customItems,
  selectedBuildId,
  params,
  onHydrate,
  onVisitors,
}: {
  slug: string;
  viewOnly: boolean;
  inventoryIds: string[];
  customItems: HouseholdItem[];
  selectedBuildId: string;
  params: PartParams;
  onHydrate: (data: {
    inventoryIds: string[];
    customItems: HouseholdItem[];
    selectedBuildId: string;
    params: PartParams;
  }) => void;
  onVisitors: (visitors: ActiveVisitor[]) => void;
}) {
  const remote = useQuery(api.drawers.getDrawer, { slug });
  const visitors = useQuery(api.drawers.getActiveVisitors, { slug });
  const ensureDefault = useMutation(api.drawers.ensureDefaultDrawer);
  const saveDrawer = useMutation(api.drawers.saveDrawer);
  const heartbeat = useMutation(api.drawers.heartbeatPresence);
  const clientIdRef = useRef(`c-${Math.random().toString(36).slice(2, 9)}`);
  const lastRemoteUpdatedRef = useRef<number>(0);
  const lastSavedPayloadRef = useRef<string>("");
  const readyToSaveRef = useRef(false);

  useEffect(() => {
    if (Array.isArray(visitors)) {
      onVisitors(visitors);
    }
  }, [visitors, onVisitors]);

  useEffect(() => {
    const ping = () => void heartbeat({ slug, clientId: clientIdRef.current });
    ping();
    const id = setInterval(ping, 10_000);
    return () => clearInterval(id);
  }, [slug, heartbeat]);

  // Reset sync trackers when slug changes (e.g. Share Drawer creates a new room)
  useEffect(() => {
    lastRemoteUpdatedRef.current = 0;
    lastSavedPayloadRef.current = "";
    readyToSaveRef.current = false;
  }, [slug]);

  useEffect(() => {
    if (remote === null) {
      // Persist current state into this new slug immediately so shared links always work!
      readyToSaveRef.current = true;
      const payload = JSON.stringify({ inventoryIds, customItems, selectedBuildId, params });
      lastSavedPayloadRef.current = payload;
      void saveDrawer({
        slug,
        title: "My House Drawer",
        inventoryIds,
        customItemsJson: JSON.stringify(customItems),
        selectedBuildId,
        paramsJson: JSON.stringify(params),
      });
    } else if (remote && remote.updatedAt !== lastRemoteUpdatedRef.current) {
      lastRemoteUpdatedRef.current = remote.updatedAt;
      readyToSaveRef.current = true;
      try {
        const parsedCustom = JSON.parse(remote.customItemsJson) as HouseholdItem[];
        const parsedParams = JSON.parse(remote.paramsJson) as PartParams;
        const incomingPayload = JSON.stringify({
          inventoryIds: remote.inventoryIds,
          customItems: parsedCustom,
          selectedBuildId: remote.selectedBuildId,
          params: parsedParams,
        });
        if (incomingPayload !== lastSavedPayloadRef.current && typeof parsedParams?.wallMm === "number") {
          lastSavedPayloadRef.current = incomingPayload;
          onHydrate({
            inventoryIds: remote.inventoryIds,
            customItems: parsedCustom,
            selectedBuildId: remote.selectedBuildId,
            params: parsedParams,
          });
        }
      } catch {
        // Ignore malformed remote JSON
      }
    }
  }, [remote, slug, ensureDefault, saveDrawer, onHydrate, inventoryIds, customItems, selectedBuildId, params]);

  useEffect(() => {
    if (!readyToSaveRef.current || viewOnly) return;
    const payload = JSON.stringify({
      inventoryIds,
      customItems,
      selectedBuildId,
      params,
    });
    if (payload === lastSavedPayloadRef.current) return;
    const t = setTimeout(() => {
      lastSavedPayloadRef.current = payload;
      void saveDrawer({
        slug,
        title: "My House Drawer",
        inventoryIds,
        customItemsJson: JSON.stringify(customItems),
        selectedBuildId,
        paramsJson: JSON.stringify(params),
      });
    }, 300);
    return () => clearTimeout(t);
  }, [slug, inventoryIds, customItems, selectedBuildId, params, saveDrawer]);

  return null;
}

function ConvexActionControls({
  urlInput,
  setUrlInput,
  onAddCustomItem,
  inventoryIds,
  customItems,
  oldItemId,
  style,
  params,
  onApplyOptimized,
}: {
  urlInput: string;
  setUrlInput: (s: string) => void;
  onAddCustomItem: (item: HouseholdItem, note: string) => void;
  inventoryIds: string[];
  customItems: HouseholdItem[];
  oldItemId: string;
  style: string;
  params: PartParams;
  onApplyOptimized: (fixed: PartParams, note: string) => void;
}) {
  const extractItem = useAction(api.actions.extractItemFromUrl);
  const verifyPart = useAction(api.actions.verifyAndOptimizePart);
  const [busyUrl, setBusyUrl] = useState(false);
  const [busyOpt, setBusyOpt] = useState(false);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim() || busyUrl) return;
    setBusyUrl(true);
    try {
      const res = await extractItem({ urlOrText: urlInput.trim() });
      onAddCustomItem(res.item, res.note);
      setUrlInput("");
    } catch (err) {
      console.error(err);
    } finally {
      setBusyUrl(false);
    }
  };

  const handleOptimize = async () => {
    if (busyOpt) return;
    setBusyOpt(true);
    try {
      const res = await verifyPart({
        inventoryIds,
        customItemsJson: JSON.stringify(customItems),
        oldItemId,
        style,
        paramsJson: JSON.stringify(params),
      });
      onApplyOptimized(JSON.parse(res.fixedParamsJson) as PartParams, res.recommendation);
    } catch (err) {
      console.error(err);
    } finally {
      setBusyOpt(false);
    }
  };

  return (
    <div className="flex items-center gap-2 flex-1 max-w-xl">
      <form
        onSubmit={handleExtract}
        className="flex items-center gap-1.5 flex-1 bg-white border border-[#ded8cc] rounded-full pl-3.5 pr-1.5 py-1 shadow-xs focus-within:border-[#d96b43]"
      >
        <Link2 className="w-3.5 h-3.5 text-[#7a7468] shrink-0" />
        <input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder='Paste product URL or "Old Radio 120x80x40mm"'
          className="flex-1 bg-transparent text-xs text-[#1a1d21] placeholder:text-[#8c8577] focus:outline-none min-w-0"
        />
        <button
          type="submit"
          disabled={busyUrl}
          className="px-3 py-1 rounded-full bg-[#1a1d21] text-[#f5f2eb] text-xs font-medium hover:bg-[#32373e] transition cursor-pointer disabled:opacity-50 shrink-0 inline-flex items-center gap-1"
        >
          {busyUrl && <Loader2 className="w-3 h-3 animate-spin" />}
          Add Item
        </button>
      </form>
      <button
        onClick={handleOptimize}
        disabled={busyOpt}
        title="Run Mastra Upcycle & Printability Architect"
        className="px-3 py-1.5 rounded-full bg-[#2f7d5c] text-white text-xs font-medium hover:bg-[#25654a] transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 shadow-xs"
      >
        {busyOpt ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
        Load Audit
      </button>
    </div>
  );
}

export default function App({ hasConvex }: { hasConvex: boolean }) {
  const [slug, setSlug] = useState<string>(() => getRoomSlug());
  const [viewOnly] = useState<boolean>(() => isViewOnlyUrl());
  const [revivalRoute, setRevivalRoute] = useState<"studio" | "eink" | "hub" | "webcam">(() =>
    getRevivalRoute()
  );
  const [visitors, setVisitors] = useState<ActiveVisitor[]>([]);
  const sceneRef = useRef<SparesSceneHandle>(null);

  const [inventoryIds, setInventoryIds] = useState<string[]>(DEFAULT_INVENTORY_IDS);
  const [customItems, setCustomItems] = useState<HouseholdItem[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const buildOptions = useMemo(
    () => generateBuildOptions(inventoryIds, customItems),
    [inventoryIds, customItems]
  );

  const [selectedBuildId, setSelectedBuildId] = useState<string>(
    buildOptions[0]?.id ?? "kindle-desk-eink"
  );

  const activeBuild = useMemo(
    () => buildOptions.find((b) => b.id === selectedBuildId) ?? buildOptions[0],
    [buildOptions, selectedBuildId]
  );

  const [params, setParams] = useState<PartParams>(
    activeBuild?.defaultParams ?? {
      clearanceMm: 0.35,
      wallMm: 3.2,
      surfaceThicknessMm: 28,
      tiltDeg: 14,
      cableSlot: true,
      filamentColor: "#d96b43",
    }
  );

  const [explode, setExplode] = useState(0);
  const [showOnlyPart, setShowOnlyPart] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [leftTab, setLeftTab] = useState<"builds" | "house">("builds");
  const [showQr, setShowQr] = useState(false);
  const [camPreset, setCamPreset] = useState<"hero" | "side" | "top">("hero");
  const [goalFilter, setGoalFilter] = useState<"all" | "desk" | "wall" | "bike">("all");

  const filteredBuildOptions = useMemo(() => {
    if (goalFilter === "all") return buildOptions;
    if (goalFilter === "desk") {
      return buildOptions.filter(
        (b) => b.mountItemId === "desk-edge" || b.mountItemId === "monitor-bezel"
      );
    }
    if (goalFilter === "wall") {
      return buildOptions.filter((b) => b.mountItemId === "skadis-pegboard");
    }
    return buildOptions.filter((b) => b.mountItemId === "bike-handlebar");
  }, [buildOptions, goalFilter]);

  const triggerSurpriseRemix = () => {
    const pool = filteredBuildOptions.length > 0 ? filteredBuildOptions : buildOptions;
    if (pool.length === 0) return;
    const candidates = pool.filter((b) => b.id !== activeBuild?.id);
    const pick =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : pool[0];
    setSelectedBuildId(pick.id);
    setParams(pick.defaultParams);
    // Catchy Explode -> Snap animation reveal!
    setExplode(0.85);
    setTimeout(() => setExplode(0), 650);
    showToast(`Don't buy a ${pick.replacesProduct} — remix what you own for +$0!`);
  };

  const oldItem = useMemo(
    () =>
      (activeBuild && getItemById(activeBuild.oldItemId, customItems)) ??
      HOUSEHOLD_CATALOG[0],
    [activeBuild, customItems]
  );

  const mountItem = useMemo(
    () =>
      (activeBuild && getItemById(activeBuild.mountItemId, customItems)) ??
      HOUSEHOLD_CATALOG.find((i) => i.id === "desk-edge")!,
    [activeBuild, customItems]
  );

  const printReport = useMemo(
    () =>
      evaluateConnectorPrint(
        oldItem,
        params,
        activeBuild?.connectorStyle ?? "desk_stand_clamp"
      ),
    [oldItem, params, activeBuild]
  );

  // Deduplicate CO2e & savings by oldItemId so one Kindle isn't double-counted across builds
  const { totalSavingsUsd, totalCo2Kg } = useMemo(() => {
    const bestSave = new Map<string, number>();
    const bestCo2 = new Map<string, number>();
    for (const o of buildOptions) {
      bestSave.set(o.oldItemId, Math.max(bestSave.get(o.oldItemId) ?? 0, o.moneySavedUsd));
      bestCo2.set(o.oldItemId, Math.max(bestCo2.get(o.oldItemId) ?? 0, o.co2SavedKg));
    }
    return {
      totalSavingsUsd: Array.from(bestSave.values()).reduce((a, b) => a + b, 0),
      totalCo2Kg: Math.round(Array.from(bestCo2.values()).reduce((a, b) => a + b, 0) * 10) / 10,
    };
  }, [buildOptions]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4500);
  };

  const toggleInventoryItem = (id: string) => {
    setInventoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectBuild = (buildId: string) => {
    setSelectedBuildId(buildId);
    const next = buildOptions.find((b) => b.id === buildId);
    if (next) {
      setParams(next.defaultParams);
      setExplode(0);
    }
  };

  const handleLocalAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) return;
    const dimMatch = raw.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)(?:\s*[x×]\s*(\d+(?:\.\d+)?))?\s*(mm|cm|in)?/i);
    const scale = dimMatch?.[4]?.toLowerCase() === "in" ? 25.4 : dimMatch?.[4]?.toLowerCase() === "cm" ? 10 : 1;
    const widthMm = dimMatch ? Math.min(240, Math.max(40, parseFloat(dimMatch[1]) * scale)) : 112;
    const heightMm = dimMatch ? Math.min(220, Math.max(25, parseFloat(dimMatch[2]) * scale)) : 148;
    const depthMm = dimMatch?.[3] ? Math.min(100, Math.max(6, parseFloat(dimMatch[3]) * scale)) : 16;
    const label = raw.replace(/^https?:\/\/(www\.)?/i, "").slice(0, 38);
    const item: HouseholdItem = {
      id: `custom-${Date.now()}`,
      name: label,
      shortName: label.split(/[\s/-]+/).slice(0, 2).join(" ") || "Custom Item",
      role: "old_item",
      shape: "custom_box",
      category: "Custom",
      widthMm: Math.round(widthMm),
      heightMm: Math.round(heightMm),
      depthMm: Math.round(depthMm),
      weightG: 165,
      co2SavedKg: 0.9,
      ewasteGrams: 165,
      portLocation: "bottom",
      colorHex: "#334155",
      extractionMode: "custom",
    };
    setCustomItems((prev) => [item, ...prev]);
    setInventoryIds((prev) => [item.id, ...prev]);
    setSelectedBuildId(`custom-${item.id}-${inventoryIds.find((id) => ["desk-edge", "monitor-bezel", "skadis-pegboard", "bike-handlebar"].includes(id)) ?? "desk-edge"}`);
    setUrlInput("");
    showToast(`Added "${item.shortName}" (${item.widthMm}×${item.heightMm}×${item.depthMm}mm) to your house drawer.`);
  };

  const handleShare = () => {
    const shareSlug =
      slug === "home-starter" ? `drawer-${Math.random().toString(36).slice(2, 7)}` : slug;
    if (shareSlug !== slug) {
      setSlug(shareSlug);
    }
    const url = `${window.location.origin}${window.location.pathname}?drawer=${shareSlug}`;
    window.history.replaceState(null, "", `?drawer=${shareSlug}`);
    void navigator.clipboard?.writeText(url);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2200);
    showToast("Live Convex drawer link copied — syncs in real time across tabs!");
  };

  const openRevivalRoute = (mode: "eink" | "hub" | "webcam") => {
    const targetSlug =
      slug === "home-starter" ? `drawer-${Math.random().toString(36).slice(2, 7)}` : slug;
    if (targetSlug !== slug) setSlug(targetSlug);
    window.history.replaceState(null, "", `?${mode}=${targetSlug}`);
    setRevivalRoute(mode);
  };

  if (revivalRoute === "eink") {
    return (
      <EinkDashboardPage
        slug={slug}
        hasConvex={hasConvex}
        onExit={() => {
          window.history.replaceState(null, "", `?drawer=${slug}`);
          setRevivalRoute("studio");
        }}
      />
    );
  }

  if (revivalRoute === "hub") {
    return (
      <HomeHubPage
        slug={slug}
        hasConvex={hasConvex}
        onExit={() => {
          window.history.replaceState(null, "", `?drawer=${slug}`);
          setRevivalRoute("studio");
        }}
      />
    );
  }

  if (revivalRoute === "webcam") {
    return (
      <WebcamStudioPage
        onExit={() => {
          window.history.replaceState(null, "", `?drawer=${slug}`);
          setRevivalRoute("studio");
        }}
      />
    );
  }

  const oldCatalog = HOUSEHOLD_CATALOG.filter((i) => i.role === "old_item");
  const mountCatalog = HOUSEHOLD_CATALOG.filter((i) => i.role === "mount_surface");

  return (
    <div className="h-screen w-screen relative bg-[#f2eee5] text-[#1a1d21] overflow-hidden">
      {hasConvex && (
        <ConvexSyncBridge
          slug={slug}
          viewOnly={viewOnly}
          inventoryIds={inventoryIds}
          customItems={customItems}
          selectedBuildId={selectedBuildId}
          params={params}
          onVisitors={setVisitors}
          onHydrate={(data) => {
            setInventoryIds(data.inventoryIds);
            setCustomItems(data.customItems);
            setSelectedBuildId(data.selectedBuildId);
            setParams(data.params);
          }}
        />
      )}

      {/* FULL-BLEED 100vw x 100vh DAYLIGHT 3D STUDIO */}
      <div className="absolute inset-0">
        <SparesScene3D
          ref={sceneRef}
          oldItem={oldItem}
          mountItem={mountItem}
          connectorStyle={activeBuild?.connectorStyle ?? "desk_stand_clamp"}
          params={params}
          printable={printReport.printable}
          explode={explode}
          showOnlyPart={showOnlyPart}
        />
      </div>

      {/* FLOATING GOOGLE-FLIGHTS-STYLE TOP BAR */}
      <header className="absolute top-3.5 left-4 right-4 h-12 px-3 rounded-2xl border border-[#dfd9cc]/90 bg-[#faf8f3]/88 backdrop-blur-md shadow-sm flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#d96b43] text-[#faf8f3] flex items-center justify-center font-black text-sm tracking-tight shadow-xs">
              S
            </div>
            <span className="font-bold text-sm tracking-tight">Spares</span>
          </div>
          <div className="hidden xl:flex items-center gap-1.5 pl-2.5 border-l border-[#e3ded4] text-[11px]">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e6f3ec] text-[#1e5c41] font-semibold">
              <Leaf className="w-3 h-3" /> {totalCo2Kg} kg CO₂e
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#efeae0] text-[#4b473e] font-semibold">
              ${totalSavingsUsd} saved
            </span>
          </div>
        </div>

        {hasConvex ? (
          <ConvexActionControls
            urlInput={urlInput}
            setUrlInput={setUrlInput}
            onAddCustomItem={(item, note) => {
              const lower = item.name.toLowerCase();
              const interceptMatch =
                (lower.includes("trmnl") || lower.includes("e-ink") || lower.includes("eink")) &&
                inventoryIds.includes("kindle-paperwhite")
                  ? "kindle-desk-eink"
                  : (lower.includes("webcam") || lower.includes("brio") || lower.includes("logitech")) &&
                    inventoryIds.includes("old-iphone")
                  ? "iphone-monitor-webcam"
                  : (lower.includes("planter") || lower.includes("caddy")) &&
                    inventoryIds.includes("mason-jar")
                  ? "jar-skadis-planter"
                  : null;

              if (interceptMatch) {
                setSelectedBuildId(interceptMatch);
                const found = buildOptions.find((b) => b.id === interceptMatch);
                if (found) setParams(found.defaultParams);
                setExplode(0.8);
                setTimeout(() => setExplode(0), 650);
                showToast(
                  `Don't buy "${item.shortName}"! Your drawer already unlocks this build for $0!`
                );
                return;
              }

              const mountId =
                inventoryIds.find((id) =>
                  ["desk-edge", "monitor-bezel", "skadis-pegboard", "bike-handlebar"].includes(id)
                ) ?? "desk-edge";
              setCustomItems((prev) => [item, ...prev]);
              setInventoryIds((prev) => [item.id, ...prev]);
              setSelectedBuildId(`custom-${item.id}-${mountId}`);
              showToast(note);
            }}
            inventoryIds={inventoryIds}
            customItems={customItems}
            oldItemId={oldItem.id}
            style={activeBuild?.connectorStyle ?? "desk_stand_clamp"}
            params={params}
            onApplyOptimized={(fixed, note) => {
              setParams(fixed);
              showToast(note);
            }}
          />
        ) : (
          <form
            onSubmit={handleLocalAddItem}
            className="flex items-center gap-1.5 flex-1 max-w-md bg-white/90 border border-[#ded8cc] rounded-full pl-3.5 pr-1.5 py-1 focus-within:border-[#d96b43]"
          >
            <Link2 className="w-3.5 h-3.5 text-[#7a7468] shrink-0" />
            <input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder='Paste product URL or "Old Radio 120x80x40mm"'
              className="flex-1 bg-transparent text-xs text-[#1a1d21] placeholder:text-[#8c8577] focus:outline-none min-w-0"
            />
            <button
              type="submit"
              className="px-3 py-1 rounded-full bg-[#1a1d21] text-[#f5f2eb] text-xs font-medium hover:bg-[#32373e] transition cursor-pointer shrink-0"
            >
              Add Item
            </button>
          </form>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {hasConvex && (
            <div
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#efeae0]/90 text-[#4b473e] text-[11px] font-semibold"
              title="Live Convex realtime presence"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#2f7d5c] animate-pulse" />
              <Users className="w-3 h-3" />
              <span>{Math.max(1, visitors.length)} live</span>
              {visitors.length > 0 && (
                <span className="hidden 2xl:inline text-[10px] text-[#7a7468]">
                  · {visitors.slice(0, 2).map((v) => v.name).join(", ")}
                </span>
              )}
            </div>
          )}
          {viewOnly && (
            <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
              View Only
            </span>
          )}
          <button
            onClick={handleShare}
            className="px-3 py-1.5 rounded-full border border-[#d6cfc2] bg-white hover:bg-[#f2ede3] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            {copiedShare ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#2f7d5c]" /> Copied
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" /> Share
              </>
            )}
          </button>
        </div>
      </header>

      {/* FLOATING LEFT FROSTED CARD — CLEAN SEGMENTED BUILDS | MY HOUSE */}
      <aside className="absolute top-[74px] bottom-4 left-4 w-[288px] rounded-2xl border border-[#dfd9cc]/90 bg-[#faf8f3]/86 backdrop-blur-md shadow-sm flex flex-col overflow-hidden z-10">
        <div className="p-2.5 border-b border-[#e5dfd4] flex items-center justify-between gap-1.5">
          <div className="flex bg-[#ede8dd] p-0.5 rounded-xl flex-1">
            <button
              onClick={() => setLeftTab("builds")}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                leftTab === "builds"
                  ? "bg-white text-[#1a1d21] shadow-2xs"
                  : "text-[#6e685d] hover:text-[#1a1d21]"
              }`}
            >
              Builds ({filteredBuildOptions.length})
            </button>
            <button
              onClick={() => setLeftTab("house")}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                leftTab === "house"
                  ? "bg-white text-[#1a1d21] shadow-2xs"
                  : "text-[#6e685d] hover:text-[#1a1d21]"
              }`}
            >
              My House ({inventoryIds.length})
            </button>
          </div>
          <button
            onClick={() => setShowScanModal(true)}
            title="Quick Scan Drawer (Sample, Photo + Tag, Voice)"
            className="p-2 rounded-xl bg-white border border-[#ded8cc] hover:border-[#d96b43] text-[#1a1d21] transition cursor-pointer shrink-0"
          >
            <ScanLine className="w-3.5 h-3.5 text-[#d96b43]" />
          </button>
        </div>

        {leftTab === "house" ? (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8c8577]">
                Spare Items Around The House
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[...customItems, ...oldCatalog].map((item) => {
                  const active = inventoryIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => toggleInventoryItem(item.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer border ${
                        active
                          ? "bg-[#1a1d21] text-[#faf8f3] border-[#1a1d21]"
                          : "bg-white text-[#575249] border-[#dcd6c9] hover:border-[#b9b1a2]"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {item.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#e5dfd4]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8c8577]">
                Surfaces &amp; Mounts
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mountCatalog.map((item) => {
                  const active = inventoryIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => toggleInventoryItem(item.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer border ${
                        active
                          ? "bg-[#e7efe9] text-[#1f573e] border-[#a9cfb9]"
                          : "bg-white text-[#6e685d] border-[#dcd6c9] hover:border-[#b9b1a2]"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {item.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => setLeftTab("builds")}
              className="w-full py-2 rounded-xl bg-[#1a1d21] text-white text-xs font-semibold cursor-pointer"
            >
              See {buildOptions.length} $0 Builds →
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <div className="flex gap-1">
                {[
                  { id: "all", label: "All" },
                  { id: "desk", label: "Desk" },
                  { id: "wall", label: "Wall" },
                  { id: "bike", label: "Bike" },
                ].map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setGoalFilter(g.id as "all" | "desk" | "wall" | "bike")}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition cursor-pointer ${
                      goalFilter === g.id
                        ? "bg-[#1a1d21] text-[#faf8f3]"
                        : "bg-[#efeae0] text-[#6e685d] hover:bg-[#e5dfd2]"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
              <button
                onClick={triggerSurpriseRemix}
                className="px-2 py-0.5 rounded-full bg-[#d96b43]/14 hover:bg-[#d96b43]/22 text-[#b84d27] text-[10px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                title="Remix a surprise combo from your house drawer"
              >
                <Dices className="w-3 h-3" /> Surprise
              </button>
            </div>

            {filteredBuildOptions.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#d4cdc0] text-xs text-[#6e685d] text-center">
                No builds in this category yet — tap <strong>My House</strong> or <strong>Scan Drawer</strong>.
              </div>
            ) : (
              filteredBuildOptions.map((opt) => {
                const selected = activeBuild?.id === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => selectBuild(opt.id)}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                      selected
                        ? "bg-white border-[#d96b43] ring-1 ring-[#d96b43]/25 shadow-xs"
                        : "bg-white/65 border-[#e6e0d5] hover:bg-white hover:border-[#cfc7b8]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-xs leading-snug text-[#1a1d21]">
                        {opt.title}
                      </div>
                      <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[#e6f3ec] text-[#1e5c41] text-[10px] font-bold">
                        <span className="line-through opacity-55 mr-1">${opt.moneySavedUsd}</span>$0
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#6e685d] line-clamp-2 leading-relaxed">
                      {opt.tagline}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px] font-medium text-[#847e72]">
                      <span>{opt.replacesProduct.split(" (")[0]}</span>
                      <span className="text-[#2f7d5c] font-semibold">
                        −{opt.co2SavedKg} kg CO₂e
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </aside>

      {/* CENTER-TOP SUBTLE HERO TITLE PILL (ZERO OVERLAP WITH 3D MODEL) */}
      {activeBuild && (
        <div className="hidden lg:flex flex-col items-center absolute top-[74px] left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center">
          <div className="px-3.5 py-1.5 rounded-full bg-[#faf8f3]/86 backdrop-blur-md border border-[#dfd9cc]/90 shadow-2xs flex items-center gap-2.5">
            <span className="text-xs font-bold text-[#1a1d21]">{activeBuild.title}</span>
            <span className="text-[11px] text-[#8c8577]">·</span>
            <span className="text-[11px] font-mono text-[#575249]">
              {oldItem.shortName} + {mountItem.shortName}
            </span>
            <span className="text-[11px] text-[#8c8577]">·</span>
            <span className="text-[11px] font-semibold text-[#2f7d5c]">
              {printReport.filamentGrams}g PLA (${printReport.filamentCostUsd.toFixed(2)})
            </span>
          </div>
        </div>
      )}

      {/* TOAST FEEDBACK */}
      {toast && (
        <div className="absolute top-[118px] left-1/2 -translate-x-1/2 bg-[#1a1d21] text-[#faf8f3] text-xs px-4 py-2 rounded-full shadow-lg z-30">
          {toast}
        </div>
      )}

      {/* BOTTOM-CENTER FLOATING STUDIO DOCK */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#faf8f3]/92 backdrop-blur-md border border-[#dcd6c9] rounded-full px-3.5 py-2 shadow-sm flex items-center gap-3 z-20">
        <div className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-[#6e685d]" />
          <span className="text-[11px] font-semibold text-[#575249]">Snap</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={explode}
            onChange={(e) => setExplode(parseFloat(e.target.value))}
            className="w-20 cursor-pointer"
            aria-label="Explode assembly view"
          />
          <span className="text-[11px] font-semibold text-[#575249]">Explode</span>
        </div>

        <div className="h-4 w-px bg-[#dcd6c9]" />

        <div className="hidden md:flex items-center gap-1">
          {(["hero", "side", "top"] as const).map((p) => (
            <button
              key={p}
              onClick={() => {
                setCamPreset(p);
                sceneRef.current?.setCameraPreset(p);
              }}
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize transition cursor-pointer ${
                camPreset === p
                  ? "bg-[#1a1d21] text-white"
                  : "text-[#6e685d] hover:bg-[#ece7dc]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowOnlyPart((v) => !v)}
          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1 transition cursor-pointer ${
            showOnlyPart
              ? "bg-[#d96b43] text-white"
              : "bg-[#efeae0] text-[#4b473e] hover:bg-[#e5dfd2]"
          }`}
        >
          <Eye className="w-3 h-3" /> {showOnlyPart ? "220mm Bed" : "Full Build"}
        </button>

        <div className="h-4 w-px bg-[#dcd6c9]" />

        <div className="flex items-center gap-1.5" title="PLA filament color">
          {PLA_COLORS.map((c) => (
            <button
              key={c.hex}
              onClick={() => setParams((p) => ({ ...p, filamentColor: c.hex }))}
              className={`w-4 h-4 rounded-full cursor-pointer transition ${
                params.filamentColor === c.hex ? "ring-2 ring-offset-1 ring-[#1a1d21]" : ""
              }`}
              style={{ backgroundColor: c.hex }}
              title={c.name}
            />
          ))}
        </div>

        <button
          onClick={() => {
            setCamPreset("hero");
            sceneRef.current?.resetCamera();
          }}
          className="p-1 text-[#6e685d] hover:text-[#1a1d21] cursor-pointer"
          title="Reset 3D camera"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* FLOATING RIGHT FROSTED CARD — PRINT SPECS, .STL EXPORT & REVIVAL APP */}
      <aside className="absolute top-[74px] bottom-4 right-4 w-[280px] rounded-2xl border border-[#dfd9cc]/90 bg-[#faf8f3]/86 backdrop-blur-md shadow-sm flex flex-col overflow-y-auto z-10">
        {/* Printability Verdict */}
        <div
          className={`p-3.5 border-b ${
            printReport.printable
              ? "bg-[#e9f5ee]/85 border-[#c4e3d0]"
              : "bg-[#fdecec]/90 border-[#f5c2c2]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div
              className={`flex items-center gap-1.5 font-bold text-xs tracking-wide ${
                printReport.printable ? "text-[#1e5c41]" : "text-[#a61d24]"
              }`}
            >
              {printReport.printable ? (
                <>
                  <CheckCircle2 className="w-4 h-4" /> READY TO PRINT
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4" /> {printReport.issues.length} PRINT ISSUE
                  {printReport.issues.length > 1 ? "S" : ""}
                </>
              )}
            </div>
            {!printReport.printable && (
              <button
                onClick={() => setParams(autoFixPartParams(oldItem, params))}
                className="px-2 py-0.5 rounded-md bg-[#a61d24] text-white text-[10px] font-bold hover:bg-[#86161c] cursor-pointer"
              >
                Auto-Fix
              </button>
            )}
          </div>

          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
            <div className="bg-white/80 rounded-lg py-1.5 px-1">
              <div className="text-[9px] font-bold text-[#7a7468]">TIME</div>
              <div className="text-xs font-bold">{printReport.printTimeMin}m</div>
            </div>
            <div className="bg-white/80 rounded-lg py-1.5 px-1">
              <div className="text-[9px] font-bold text-[#7a7468]">PLA</div>
              <div className="text-xs font-bold">{printReport.filamentGrams}g</div>
            </div>
            <div className="bg-white/80 rounded-lg py-1.5 px-1">
              <div className="text-[9px] font-bold text-[#7a7468]">COST</div>
              <div className="text-xs font-bold">${printReport.filamentCostUsd.toFixed(2)}</div>
            </div>
          </div>

          {printReport.issues.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {printReport.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="p-2 rounded-lg bg-white/90 border border-[#f0c5c5] text-[11px]"
                >
                  <div className="font-semibold text-[#991b1b]">{issue.title}</div>
                  <div className="text-[#575249] mt-0.5">{issue.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Parametric Part Sliders */}
        <div className="p-3.5 border-b border-[#e5dfd4] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#7a7468]">
              Tune Connector (1:1 mm)
            </h3>
            <span className="text-[10px] font-mono text-[#8c8577]">
              {printReport.partWidthMm}×{printReport.partHeightMm}mm
            </span>
          </div>

          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#4b473e]">Mount Thickness</span>
              <span className="font-mono font-semibold">{params.surfaceThicknessMm} mm</span>
            </div>
            <input
              type="range"
              min={4}
              max={45}
              step={1}
              value={params.surfaceThicknessMm}
              onChange={(e) =>
                setParams((p) => ({ ...p, surfaceThicknessMm: parseFloat(e.target.value) }))
              }
              className="w-full cursor-pointer"
            />
          </label>

          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#4b473e]">Wall Strength</span>
              <span className="font-mono font-semibold">{params.wallMm.toFixed(1)} mm</span>
            </div>
            <input
              type="range"
              min={1.6}
              max={5.0}
              step={0.2}
              value={params.wallMm}
              onChange={(e) => setParams((p) => ({ ...p, wallMm: parseFloat(e.target.value) }))}
              className="w-full cursor-pointer"
            />
          </label>

          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#4b473e]">Fit Clearance</span>
              <span className="font-mono font-semibold">{params.clearanceMm.toFixed(2)} mm</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1.0}
              step={0.05}
              value={params.clearanceMm}
              onChange={(e) =>
                setParams((p) => ({ ...p, clearanceMm: parseFloat(e.target.value) }))
              }
              className="w-full cursor-pointer"
            />
          </label>

          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#4b473e]">Tilt Angle</span>
              <span className="font-mono font-semibold">{params.tiltDeg}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={32}
              step={2}
              value={params.tiltDeg}
              onChange={(e) => setParams((p) => ({ ...p, tiltDeg: parseFloat(e.target.value) }))}
              className="w-full cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between text-[11px] pt-0.5 cursor-pointer">
            <span className="text-[#4b473e]">USB-C Cable Relief Slot</span>
            <input
              type="checkbox"
              checked={params.cableSlot}
              onChange={(e) => setParams((p) => ({ ...p, cableSlot: e.target.checked }))}
              className="w-3.5 h-3.5 accent-[#d96b43] cursor-pointer"
            />
          </label>

          <button
            onClick={() => {
              sceneRef.current?.exportStl(`spares-${activeBuild?.id ?? "connector"}.stl`);
              showToast(`Exported Z-up 1:1 mm .STL (${printReport.filamentGrams}g PLA)!`);
            }}
            className="w-full py-2.5 rounded-xl bg-[#d96b43] hover:bg-[#c25933] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
          >
            <Download className="w-4 h-4" /> Download .STL (1:1 mm)
          </button>
        </div>

        {/* Same-Day Revival App + Steps */}
        {activeBuild && (
          <div className="p-3.5 space-y-2.5">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#7a7468] flex items-center gap-1.5">
              <Wrench className="w-3 h-3" /> Make It Alive Today
            </h3>

            {activeBuild.hasEinkDashboard && (
              <button
                onClick={() => openRevivalRoute("eink")}
                className="w-full py-2 rounded-xl bg-[#1a1d21] hover:bg-[#32373e] text-[#faf8f3] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Monitor className="w-3.5 h-3.5" /> Launch Kindle E-Ink App
              </button>
            )}
            {activeBuild.hasHomeHub && (
              <button
                onClick={() => openRevivalRoute("hub")}
                className="w-full py-2 rounded-xl bg-[#1a1d21] hover:bg-[#32373e] text-[#faf8f3] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Monitor className="w-3.5 h-3.5" /> Launch Kitchen &amp; Home Hub
              </button>
            )}
            {activeBuild.hasWebcamGuide && (
              <button
                onClick={() => openRevivalRoute("webcam")}
                className="w-full py-2 rounded-xl bg-[#1a1d21] hover:bg-[#32373e] text-[#faf8f3] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Monitor className="w-3.5 h-3.5" /> Launch Studio Ring-Light
              </button>
            )}

            {(activeBuild.hasEinkDashboard ||
              activeBuild.hasHomeHub ||
              activeBuild.hasWebcamGuide) && (
              <div className="pt-0.5">
                <button
                  onClick={() => setShowQr((q) => !q)}
                  className="text-[11px] font-semibold text-[#575249] hover:text-[#1a1d21] underline underline-offset-2 cursor-pointer"
                >
                  {showQr ? "Hide QR code" : "Scan QR to open on your old device"}
                </button>
                {showQr && (
                  <div className="mt-2 p-2.5 rounded-xl bg-white border border-[#e3ded4] flex items-center gap-2.5">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=96x96&bgcolor=faf8f3&color=1a1d21&data=${encodeURIComponent(
                        `${window.location.origin}${window.location.pathname}?${
                          activeBuild.hasEinkDashboard
                            ? "eink"
                            : activeBuild.hasHomeHub
                            ? "hub"
                            : "webcam"
                        }=${slug}`
                      )}`}
                      alt="Scan on spare device"
                      className="w-14 h-14 rounded-md border border-[#e3ded4] shrink-0"
                    />
                    <div className="text-[10px] leading-snug text-[#575249]">
                      Point your Kindle, iPad, or phone camera here to open synced live.
                    </div>
                  </div>
                )}
              </div>
            )}

            <ol className="space-y-1.5 text-[11px] text-[#575249] pt-1">
              {activeBuild.revivalSteps.map((step, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="w-4 h-4 rounded-full bg-[#e8e2d6] text-[#4b473e] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </aside>

      {showScanModal && (
        <ScanDrawerModal
          currentInventoryIds={inventoryIds}
          onApplyInventory={(ids, custom, summary) => {
            setInventoryIds(ids);
            if (custom.length > 0) setCustomItems((prev) => [...custom, ...prev]);
            setGoalFilter("all");
            setLeftTab("builds");
            showToast(summary);
          }}
          onClose={() => setShowScanModal(false)}
        />
      )}
    </div>
  );
}
