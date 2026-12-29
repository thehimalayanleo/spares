import { useEffect, useMemo, useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import {
  Camera,
  Check,
  Download,
  ExternalLink,
  Loader2,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { api } from "../convex/_generated/api";
import type { AiPhotoIdea } from "../convex/actions";
import {
  HOUSEHOLD_CATALOG,
  getItemById,
  type HouseholdItem,
} from "../convex/lib/inventory";
import {
  autoFixPartParams,
  evaluateConnectorPrint,
  generateBuildOptions,
  type PartParams,
  type UpcycleBuildOption,
} from "../convex/lib/partEngine";
import { SparesScene3D, type SparesSceneHandle } from "./components/SparesScene3D";
import { EinkDashboardPage } from "./components/EinkDashboardPage";
import { HomeHubPage } from "./components/HomeHubPage";
import { WebcamStudioPage } from "./components/WebcamStudioPage";
import { ScanDrawerModal } from "./components/ScanDrawerModal";

const ALL_CATALOG_IDS = HOUSEHOLD_CATALOG.map((i) => i.id);

const PLA_SWATCHES = [
  { name: "Safety Orange", hex: "#FF5A1F" },
  { name: "Matte Black", hex: "#1A1A1A" },
  { name: "Cobalt", hex: "#2563EB" },
  { name: "Forest", hex: "#2F7D5C" },
];

const FIT_PRESETS = [
  { id: "snug", label: "Snug", clearanceMm: 0.25 },
  { id: "normal", label: "Normal", clearanceMm: 0.35 },
  { id: "loose", label: "Loose", clearanceMm: 0.55 },
] as const;

const STARTER_CHIPS = [
  {
    label: "Old iPhone → 4K webcam",
    oldItemId: "old-iphone",
    buildId: "iphone-monitor-webcam",
  },
  {
    label: "Mason jar → wall planter",
    oldItemId: "mason-jar",
    buildId: "jar-skadis-planter",
  },
  {
    label: "Old iPad → kitchen timer",
    oldItemId: "old-ipad-mini",
    buildId: "ipad-skadis-hub",
  },
];

function getRoomSlug(): string {
  const params = new URLSearchParams(window.location.search);
  const existing =
    params.get("drawer") || params.get("eink") || params.get("hub") || params.get("webcam");
  if (existing && /^[a-z0-9-]{3,32}$/i.test(existing)) return existing;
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

function ConvexSyncBridge({
  slug,
  inventoryIds,
  customItems,
  selectedBuildId,
  params,
  onHydrate,
}: {
  slug: string;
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
}) {
  const remote = useQuery(api.drawers.getDrawer, { slug });
  const saveDrawer = useMutation(api.drawers.saveDrawer);
  const heartbeat = useMutation(api.drawers.heartbeatPresence);
  const clientIdRef = useRef(`c-${Math.random().toString(36).slice(2, 9)}`);
  const lastRemoteUpdatedRef = useRef<number>(0);
  const lastSavedPayloadRef = useRef<string>("");
  const readyToSaveRef = useRef(false);

  useEffect(() => {
    const ping = () => void heartbeat({ slug, clientId: clientIdRef.current });
    ping();
    const id = setInterval(ping, 12_000);
    return () => clearInterval(id);
  }, [slug, heartbeat]);

  useEffect(() => {
    lastRemoteUpdatedRef.current = 0;
    lastSavedPayloadRef.current = "";
    readyToSaveRef.current = false;
  }, [slug]);

  useEffect(() => {
    if (remote === null) {
      readyToSaveRef.current = true;
      const payload = JSON.stringify({ inventoryIds, customItems, selectedBuildId, params });
      lastSavedPayloadRef.current = payload;
      void saveDrawer({
        slug,
        title: "My House",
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
        const incoming = JSON.stringify({
          inventoryIds: remote.inventoryIds,
          customItems: parsedCustom,
          selectedBuildId: remote.selectedBuildId,
          params: parsedParams,
        });
        if (incoming !== lastSavedPayloadRef.current && typeof parsedParams?.wallMm === "number") {
          lastSavedPayloadRef.current = incoming;
          onHydrate({
            inventoryIds: remote.inventoryIds,
            customItems: parsedCustom,
            selectedBuildId: remote.selectedBuildId,
            params: parsedParams,
          });
        }
      } catch {
        // Ignore malformed JSON
      }
    }
  }, [remote, slug, saveDrawer, onHydrate, inventoryIds, customItems, selectedBuildId, params]);

  useEffect(() => {
    if (!readyToSaveRef.current) return;
    const payload = JSON.stringify({ inventoryIds, customItems, selectedBuildId, params });
    if (payload === lastSavedPayloadRef.current) return;
    const t = setTimeout(() => {
      lastSavedPayloadRef.current = payload;
      void saveDrawer({
        slug,
        title: "My House",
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

export default function App({ hasConvex }: { hasConvex: boolean }) {
  const [slug] = useState<string>(() => getRoomSlug());
  const [revivalRoute, setRevivalRoute] = useState<"studio" | "eink" | "hub" | "webcam">(() =>
    getRevivalRoute()
  );
  const sceneRef = useRef<SparesSceneHandle>(null);

  const [inventoryIds, setInventoryIds] = useState<string[]>(ALL_CATALOG_IDS);
  const [customItems, setCustomItems] = useState<HouseholdItem[]>([]);
  const [aiBuilds, setAiBuilds] = useState<UpcycleBuildOption[]>([]);
  const [oldInput, setOldInput] = useState("Old Kindle");
  const [ideaInput, setIdeaInput] = useState("Desk E-Ink Dashboard");
  const [buildingCustom, setBuildingCustom] = useState(false);

  const synthesizeAny = useAction(api.actions.synthesizeAnyBuild);

  const allBuilds = useMemo(
    () => [...aiBuilds, ...generateBuildOptions(inventoryIds, customItems)],
    [aiBuilds, inventoryIds, customItems]
  );

  const [selectedBuildId, setSelectedBuildId] = useState<string>("kindle-desk-eink");

  const activeBuild = useMemo(
    () => allBuilds.find((b) => b.id === selectedBuildId) ?? allBuilds[0],
    [allBuilds, selectedBuildId]
  );

  const [params, setParams] = useState<PartParams>(() => ({
    ...(activeBuild?.defaultParams ?? {
      clearanceMm: 0.35,
      wallMm: 3.2,
      surfaceThicknessMm: 28,
      tiltDeg: 14,
      cableSlot: true,
      filamentColor: "#FF5A1F",
    }),
    filamentColor: "#FF5A1F",
  }));

  const [explode, setExplode] = useState(0);
  const [showAdjust, setShowAdjust] = useState(false);
  const [showHouseSheet, setShowHouseSheet] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  // Close sheets/popovers on Escape (Opus spec!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowHouseSheet(false);
        setShowAdjust(false);
        setShowScanModal(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const oldItem = useMemo(
    () =>
      (activeBuild && getItemById(activeBuild.oldItemId, customItems)) ?? HOUSEHOLD_CATALOG[0],
    [activeBuild, customItems]
  );

  const mountItem = useMemo(
    () =>
      (activeBuild && getItemById(activeBuild.mountItemId, customItems)) ??
      HOUSEHOLD_CATALOG.find((i) => i.id === "desk-edge")!,
    [activeBuild, customItems]
  );

  // Unique old items that have at least one build
  const selectableOldItems = useMemo(() => {
    const seen = new Set<string>();
    const list: HouseholdItem[] = [];
    for (const b of allBuilds) {
      if (!seen.has(b.oldItemId)) {
        const it = getItemById(b.oldItemId, customItems);
        if (it) {
          seen.add(b.oldItemId);
          list.push(it);
        }
      }
    }
    return list;
  }, [allBuilds, customItems]);

  // Jobs ranked for the currently selected old item
  const jobsForCurrentItem = useMemo(
    () => allBuilds.filter((b) => b.oldItemId === oldItem.id),
    [allBuilds, oldItem.id]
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

  const applyBuild = (buildId: string) => {
    const next = allBuilds.find((b) => b.id === buildId);
    if (!next) return;
    setSelectedBuildId(next.id);
    setParams({
      ...next.defaultParams,
      filamentColor: params.filamentColor || "#FF5A1F",
    });
    const item = getItemById(next.oldItemId, customItems);
    if (item) setOldInput(item.shortName);
    setIdeaInput(next.title);
    // Subtle spring drop animation
    setExplode(0.55);
    setTimeout(() => setExplode(0), 280);
  };

  const handleBuildAnyIdea = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const oldText = oldInput.trim();
    const ideaText = ideaInput.trim();
    if (!oldText || !ideaText || buildingCustom) return;

    // If it matches an existing build title exactly, jump right to it
    const exactMatch = allBuilds.find(
      (b) => b.title.toLowerCase() === ideaText.toLowerCase()
    );
    if (exactMatch && getItemById(exactMatch.oldItemId, customItems)?.shortName.toLowerCase() === oldText.toLowerCase()) {
      applyBuild(exactMatch.id);
      return;
    }

    setBuildingCustom(true);
    try {
      const res = await synthesizeAny({ oldThing: oldText, targetIdea: ideaText });
      const newItem: HouseholdItem = {
        id: `any-item-${Date.now()}`,
        name: res.oldItemName,
        shortName: res.oldItemName.slice(0, 22),
        role: "old_item",
        shape: res.shape,
        category: "Custom",
        widthMm: res.widthMm,
        heightMm: res.heightMm,
        depthMm: res.depthMm,
        weightG: res.weightG,
        co2SavedKg: Math.round((res.weightG / 140) * 10) / 10,
        ewasteGrams: res.weightG,
        portLocation: res.shape === "mason_jar" ? "none" : "bottom",
        colorHex: "#2b3038",
        extractionMode: "custom",
      };

      const newBuild: UpcycleBuildOption = {
        id: `any-build-${Date.now()}`,
        title: res.title,
        tagline: res.tagline,
        oldItemId: newItem.id,
        mountItemId: res.mountItemId,
        connectorStyle: res.connectorStyle,
        replacesProduct: res.replacesProduct,
        moneySavedUsd: res.moneySavedUsd,
        extraPurchaseUsd: 0,
        extraPurchaseNote: "$0 new purchases",
        co2SavedKg: newItem.co2SavedKg,
        ewasteGrams: newItem.ewasteGrams,
        defaultParams: {
          clearanceMm: 0.35,
          wallMm: 3.2,
          surfaceThicknessMm:
            res.mountItemId === "skadis-pegboard"
              ? 5
              : res.mountItemId === "monitor-bezel"
              ? 18
              : res.mountItemId === "bike-handlebar"
              ? 31.8
              : 28,
          tiltDeg: res.connectorStyle === "desk_stand_clamp" ? 12 : 0,
          cableSlot: res.shape !== "mason_jar",
          filamentColor: params.filamentColor || "#FF5A1F",
        },
        revivalSteps: res.revivalSteps,
        hasEinkDashboard: res.liveAppMode === "eink",
        hasHomeHub: res.liveAppMode === "hub",
        hasWebcamGuide: res.liveAppMode === "webcam",
      };

      setCustomItems((prev) => [newItem, ...prev]);
      setInventoryIds((prev) => Array.from(new Set([newItem.id, res.mountItemId, ...prev])));
      setAiBuilds((prev) => [newBuild, ...prev]);
      setSelectedBuildId(newBuild.id);
      setParams(newBuild.defaultParams);
      setExplode(0.6);
      setTimeout(() => setExplode(0), 320);
    } finally {
      setBuildingCustom(false);
    }
  };

  const handleSelectAiIdea = (idea: AiPhotoIdea) => {
    const matched =
      idea.matchedCatalogId &&
      HOUSEHOLD_CATALOG.find((x) => x.id === idea.matchedCatalogId);

    let itemId: string;
    if (matched) {
      itemId = matched.id;
    } else {
      const customItem: HouseholdItem = {
        id: `ai-item-${Date.now()}`,
        name: idea.oldItemName,
        shortName: idea.oldItemName.split(/\s+/).slice(0, 3).join(" ").slice(0, 22),
        role: "old_item",
        shape: "custom_box",
        category: "Photo AI",
        widthMm: idea.widthMm,
        heightMm: idea.heightMm,
        depthMm: idea.depthMm,
        weightG: idea.weightG,
        co2SavedKg: Math.round((idea.weightG / 140) * 10) / 10,
        ewasteGrams: idea.weightG,
        portLocation: "bottom",
        colorHex: "#334155",
        extractionMode: "custom",
      };
      itemId = customItem.id;
      setCustomItems((prev) => [customItem, ...prev]);
      setInventoryIds((prev) => Array.from(new Set([customItem.id, idea.mountItemId, ...prev])));
    }

    const newBuild: UpcycleBuildOption = {
      id: `ai-build-${Date.now()}`,
      title: idea.title,
      tagline: idea.tagline,
      oldItemId: itemId,
      mountItemId: idea.mountItemId,
      connectorStyle: idea.connectorStyle,
      replacesProduct: idea.replacesProduct,
      moneySavedUsd: idea.moneySavedUsd,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases",
      co2SavedKg: Math.round((idea.weightG / 140) * 10) / 10,
      ewasteGrams: idea.weightG,
      defaultParams: {
        clearanceMm: 0.35,
        wallMm: 3.2,
        surfaceThicknessMm:
          idea.mountItemId === "skadis-pegboard"
            ? 5
            : idea.mountItemId === "monitor-bezel"
            ? 18
            : idea.mountItemId === "bike-handlebar"
            ? 31.8
            : 28,
        tiltDeg: 10,
        cableSlot: true,
        filamentColor: params.filamentColor || "#FF5A1F",
      },
      revivalSteps: idea.revivalSteps,
      hasEinkDashboard: itemId === "kindle-paperwhite",
      hasHomeHub: itemId === "old-ipad-mini",
      hasWebcamGuide: itemId === "old-iphone",
    };

    setAiBuilds((prev) => [newBuild, ...prev]);
    setSelectedBuildId(newBuild.id);
    setParams(newBuild.defaultParams);
    setExplode(0.55);
    setTimeout(() => setExplode(0), 280);
  };
  const handleDownloadStl = () => {
    sceneRef.current?.exportStl(`spares-${activeBuild?.id ?? "connector"}.stl`);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2000);
  };

  const handleShare = () => {
    const url = `${window.location.origin}${window.location.pathname}?drawer=${slug}`;
    window.history.replaceState(null, "", `?drawer=${slug}`);
    void navigator.clipboard?.writeText(url);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  const openRevival = () => {
    if (!activeBuild) return;
    const mode = activeBuild.hasEinkDashboard
      ? "eink"
      : activeBuild.hasHomeHub
      ? "hub"
      : activeBuild.hasWebcamGuide
      ? "webcam"
      : "eink";
    window.history.replaceState(null, "", `?${mode}=${slug}`);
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

  const hasLiveApp = Boolean(
    activeBuild?.hasEinkDashboard || activeBuild?.hasHomeHub || activeBuild?.hasWebcamGuide
  );

  return (
    <div className="h-screen w-screen relative bg-[#F1F0EC] text-[#111111] overflow-hidden select-none">
      {hasConvex && (
        <ConvexSyncBridge
          slug={slug}
          inventoryIds={inventoryIds}
          customItems={customItems}
          selectedBuildId={selectedBuildId}
          params={params}
          onHydrate={(data) => {
            setInventoryIds(data.inventoryIds);
            setCustomItems(data.customItems);
            setSelectedBuildId(data.selectedBuildId);
            setParams(data.params);
          }}
        />
      )}

      {/* FULL-BLEED GALLERY 3D STAGE (#F1F0EC, zero grid, idle turntable) */}
      <div className="absolute inset-0">
        <SparesScene3D
          ref={sceneRef}
          oldItem={oldItem}
          mountItem={mountItem}
          connectorStyle={activeBuild?.connectorStyle ?? "desk_stand_clamp"}
          params={params}
          printable={printReport.printable}
          explode={explode}
          showOnlyPart={false}
        />
      </div>

      {/* 1. COMPACT TOP ROW — Wordmark left, Share right (zero fake login links!) */}
      <div className="absolute top-3.5 left-5 right-5 z-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF5A1F]" />
          <span className="text-[15px] font-semibold tracking-tight text-[#111111]">Spares</span>
        </div>

        <button
          onClick={handleShare}
          className="text-[12px] font-medium text-[#6B6B6B] hover:text-[#111111] transition cursor-pointer"
        >
          {copiedShare ? "Link copied ✓" : "Share"}
        </button>
      </div>

      {/* 2. UNIVERSAL GOOGLE-FLIGHTS SENTENCE BAR — TYPE ANY ITEM + ANY IDEA! */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-24px)] max-w-[780px] flex flex-col items-center gap-2">
        <form
          onSubmit={handleBuildAnyIdea}
          className="w-full bg-[#FAFAF7] border border-[#E4E2DD] rounded-3xl sm:rounded-full px-4 py-2 shadow-[0_4px_24px_rgba(0,0,0,0.04)] flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-[15px] sm:text-[18px] font-medium tracking-[-0.02em] text-[#111111]"
        >
          <span className="text-[#6B6B6B]">Turn my</span>

          {/* Field 1: Free-text Old Thing input + autocomplete + Camera icon */}
          <div className="inline-flex items-center bg-[#F1F0EC] rounded-full pl-3 pr-1 py-1 border border-transparent focus-within:border-[#FF5A1F] transition">
            <input
              list="spares-old-items"
              aria-label="Any old item you own"
              value={oldInput}
              onChange={(e) => setOldInput(e.target.value)}
              placeholder="old Kindle, Pringles can..."
              className="bg-transparent font-semibold text-[#111111] placeholder:text-[#9a9892] focus:outline-none w-[132px] sm:w-[155px]"
            />
            <datalist id="spares-old-items">
              {selectableOldItems.map((item) => (
                <option key={item.id} value={item.shortName} />
              ))}
            </datalist>
            <button
              type="button"
              onClick={() => setShowScanModal(true)}
              title="Add a photo & get AI build ideas"
              className="ml-0.5 p-1 rounded-full hover:bg-white text-[#FF5A1F] hover:text-[#111111] transition cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <span className="text-[#6B6B6B]">into</span>

          {/* Field 2: Free-text ANY Idea input */}
          <div className="inline-flex items-center bg-[#F1F0EC] rounded-full px-3 py-1 border border-transparent focus-within:border-[#FF5A1F] transition">
            <input
              list="spares-idea-suggestions"
              aria-label="Any idea you want to build"
              value={ideaInput}
              onChange={(e) => setIdeaInput(e.target.value)}
              placeholder="bike tool tube, kitchen timer..."
              className="bg-transparent font-semibold text-[#111111] placeholder:text-[#9a9892] focus:outline-none w-[170px] sm:w-[220px]"
            />
            <datalist id="spares-idea-suggestions">
              {allBuilds.map((b) => (
                <option key={b.id} value={b.title} />
              ))}
            </datalist>
          </div>

          <button
            type="submit"
            disabled={buildingCustom}
            className="px-4 py-1.5 rounded-full bg-[#111111] hover:bg-[#2a2a2a] text-[#FAFAF7] text-[13px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            {buildingCustom && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Build
          </button>
        </form>

        {/* NATURAL POP-UP IDEA PILLS — Ideas surface immediately right below the bar! */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 px-2">
          {jobsForCurrentItem.map((job) => {
            const active = job.id === activeBuild?.id;
            return (
              <button
                key={job.id}
                onClick={() => applyBuild(job.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium transition cursor-pointer border ${
                  active
                    ? "bg-[#111111] text-[#FAFAF7] border-[#111111]"
                    : "bg-[#FAFAF7]/90 text-[#444444] border-[#E4E2DD] hover:border-[#111111]"
                }`}
              >
                {job.title}
                <span className={`ml-1.5 font-mono text-[10px] ${active ? "text-[#FF5A1F]" : "text-[#6B6B6B]"}`}>
                  −${job.moneySavedUsd}
                </span>
              </button>
            );
          })}
          {STARTER_CHIPS.filter((c) => c.oldItemId !== oldItem.id)
            .slice(0, 2)
            .map((chip) => (
              <button
                key={chip.buildId}
                onClick={() => applyBuild(chip.buildId)}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium text-[#6B6B6B] hover:text-[#111111] bg-[#F1F0EC]/80 hover:bg-[#FAFAF7] border border-transparent hover:border-[#E4E2DD] transition cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
        </div>
      </div>

      {/* 3. BOTTOM CENTER STAGE CONTROLS — Safe on narrow split panes too! */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2.5 w-full max-w-xl px-4">
        {!printReport.printable && (
          <div className="flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FDECEC] text-[#D93025] text-[12px] font-medium">
            <span>{printReport.issues[0]?.title}</span>
            <button
              onClick={() => setParams(autoFixPartParams(oldItem, params))}
              className="underline font-semibold cursor-pointer"
            >
              Fix
            </button>
          </div>
        )}

        <div className="font-mono text-[12px] sm:text-[13px] text-[#555555] tracking-[-0.01em] text-center bg-[#F1F0EC]/85 backdrop-blur-xs px-3 py-1 rounded-full">
          {printReport.filamentGrams}g PLA · {printReport.printTimeMin} min ·{" "}
          <span className="text-[#111111] font-semibold">
            $0 to buy (saves ${activeBuild?.moneySavedUsd ?? 0})
          </span>{" "}
          · fits 220mm bed ✓
        </div>

        <div className="flex items-center justify-center gap-2.5">
          <button
            onClick={handleDownloadStl}
            className="h-11 px-6 rounded-full bg-[#111111] hover:bg-[#2a2a2a] text-[#FAFAF7] text-[14px] font-semibold inline-flex items-center gap-2 shadow-[0_6px_20px_rgba(0,0,0,0.12)] transition cursor-pointer"
          >
            {downloaded ? (
              <>
                <Check className="w-4 h-4 text-[#FF5A1F]" /> In Downloads
              </>
            ) : (
              <>
                <Download className="w-4 h-4" /> Download .STL
              </>
            )}
          </button>

          {hasLiveApp && (
            <button
              onClick={openRevival}
              className="h-11 px-5 rounded-full bg-[#FAFAF7] hover:bg-white border border-[#D4D1CA] text-[#111111] text-[14px] font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              Open live app <ExternalLink className="w-4 h-4 text-[#6B6B6B]" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-5 text-[12px] font-medium text-[#6B6B6B]">
          <button
            onClick={() => setShowHouseSheet(true)}
            className="hover:text-[#111111] transition cursor-pointer"
          >
            Your house ({selectableOldItems.length})
          </button>
          <div className="relative">
            <button
              onClick={() => setShowAdjust((v) => !v)}
              className="hover:text-[#111111] inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Adjust
            </button>

            {showAdjust && (
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[280px] rounded-2xl bg-[#FAFAF7] border border-[#E4E2DD] shadow-[0_12px_36px_rgba(0,0,0,0.09)] p-4 space-y-3.5 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#6B6B6B]">
                    Fit
                  </span>
                  <div className="flex bg-[#F1F0EC] p-0.5 rounded-full">
                    {FIT_PRESETS.map((f) => {
                      const active = Math.abs(params.clearanceMm - f.clearanceMm) < 0.06;
                      return (
                        <button
                          key={f.id}
                          onClick={() => setParams((p) => ({ ...p, clearanceMm: f.clearanceMm }))}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                            active ? "bg-white text-[#111111] shadow-2xs" : "text-[#6B6B6B]"
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#6B6B6B]">
                    Color
                  </span>
                  <div className="flex items-center gap-2">
                    {PLA_SWATCHES.map((s) => (
                      <button
                        key={s.hex}
                        onClick={() => setParams((p) => ({ ...p, filamentColor: s.hex }))}
                        title={s.name}
                        className={`w-5 h-5 rounded-full cursor-pointer transition ${
                          params.filamentColor.toLowerCase() === s.hex.toLowerCase()
                            ? "ring-2 ring-offset-2 ring-[#111111]"
                            : ""
                        }`}
                        style={{ backgroundColor: s.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#6B6B6B]">
                    View
                  </span>
                  <div className="flex bg-[#F1F0EC] p-0.5 rounded-full">
                    {[
                      { label: "Assembled", val: 0 },
                      { label: "Exploded", val: 0.72 },
                    ].map((v) => (
                      <button
                        key={v.label}
                        onClick={() => setExplode(v.val)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                          (v.val === 0 ? explode < 0.2 : explode >= 0.2)
                            ? "bg-white text-[#111111] shadow-2xs"
                            : "text-[#6B6B6B]"
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 360px SLIDE-OVER HOUSE SHEET (Closes on Esc) */}
      {showHouseSheet && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px]"
          onClick={() => setShowHouseSheet(false)}
        >
          <div
            className="absolute top-4 bottom-4 left-4 w-[360px] max-w-[calc(100vw-32px)] rounded-2xl bg-[#FAFAF7] border border-[#E4E2DD] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E4E2DD] flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#111111]">
                Your house ({allBuilds.length} builds)
              </span>
              <button
                onClick={() => setShowHouseSheet(false)}
                className="p-1 rounded-lg text-[#6B6B6B] hover:text-[#111111] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {allBuilds.map((b) => {
                const active = b.id === activeBuild?.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => {
                      applyBuild(b.id);
                      setShowHouseSheet(false);
                    }}
                    className={`w-full text-left px-3.5 py-3 rounded-xl transition cursor-pointer flex items-center justify-between gap-3 ${
                      active
                        ? "bg-[#F1F0EC] text-[#111111]"
                        : "hover:bg-[#F1F0EC]/60 text-[#333333]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold truncate">{b.title}</div>
                      <div className="text-[11px] text-[#6B6B6B] truncate">
                        {getItemById(b.oldItemId, customItems)?.shortName} →{" "}
                        {getItemById(b.mountItemId, customItems)?.shortName}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-[#6B6B6B] shrink-0">
                      −${b.moneySavedUsd}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showScanModal && (
        <ScanDrawerModal
          hasConvex={hasConvex}
          currentInventoryIds={inventoryIds}
          onApplyInventory={(ids, custom) => {
            setInventoryIds(ids);
            if (custom.length > 0) setCustomItems((prev) => [...custom, ...prev]);
          }}
          onSelectAiIdea={handleSelectAiIdea}
          onClose={() => setShowScanModal(false)}
        />
      )}
    </div>
  );
}
