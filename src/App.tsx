import { useEffect, useMemo, useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import {
  Camera,
  Check,
  Download,
  ExternalLink,
  Flame,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  ThumbsUp,
  Trophy,
  Undo2,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import type { AiPhotoIdea } from "../convex/actions";
import {
  BRICK_CATALOG,
  DAILY_RESCUE,
  PLA_COLORS,
  STARTER_GHOSTS,
  evaluateSnapBenchBuild,
  inferGhostFromText,
  planDeterministicRedesign,
  type BrickType,
  type GhostItem,
  type SnapBenchState,
} from "../convex/lib/snapbench";
import type { ItemShape } from "../convex/lib/inventory";
import { SnapBench3D, type SnapBench3DHandle, type TestPhase } from "./components/SnapBench3D";
import { EinkDashboardPage } from "./components/EinkDashboardPage";
import { HomeHubPage } from "./components/HomeHubPage";
import { WebcamStudioPage } from "./components/WebcamStudioPage";
import { ScanDrawerModal } from "./components/ScanDrawerModal";
import { playClack, playPop, playStamp, playThock, playWobble } from "./lib/soundFx";

function getRoomSlug(): string {
  const params = new URLSearchParams(window.location.search);
  const existing =
    params.get("drawer") || params.get("eink") || params.get("hub") || params.get("webcam");
  if (existing && /^[a-z0-9-]{3,32}$/i.test(existing)) return existing;
  return `bench-${Math.random().toString(36).slice(2, 7)}`;
}

function getRevivalRoute(): "game" | "eink" | "hub" | "webcam" {
  const params = new URLSearchParams(window.location.search);
  if (params.has("eink")) return "eink";
  if (params.has("hub")) return "hub";
  if (params.has("webcam")) return "webcam";
  return "game";
}

function RemixShelfModal({
  onRemix,
  onClose,
}: {
  onRemix: (ghost: GhostItem, bricks: BrickType[]) => void;
  onClose: () => void;
}) {
  const remixes = useQuery(api.remixes.listRemixes);
  const ensureSeed = useMutation(api.remixes.ensureSeedRemixes);
  const upvote = useMutation(api.remixes.upvoteRemix);

  useEffect(() => {
    if (remixes && remixes.length === 0) {
      void ensureSeed({});
    }
  }, [remixes, ensureSeed]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAFAF7] text-[#111111] w-full max-w-xl rounded-2xl border border-[#E4E2DD] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E4E2DD] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#FF5A1F]" />
            <span className="text-[14px] font-bold">Community Remix Shelf (Live Convex)</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#6B6B6B] hover:text-[#111111] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 max-h-[65vh] overflow-y-auto space-y-2.5">
          {!remixes ? (
            <div className="text-center py-8 text-xs text-[#6B6B6B]">Loading live builds...</div>
          ) : (
            remixes.map((r) => (
              <div
                key={r._id}
                className="p-3.5 rounded-xl bg-white border border-[#E4E2DD] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-[#111111] truncate">{r.title}</div>
                  <div className="text-[11px] text-[#6B6B6B] mt-0.5">
                    {r.ghostName} · {r.bricks.join(" + ")} ·{" "}
                    <span className="font-mono">{r.filamentGrams}g PLA</span> · by {r.creator}
                  </div>
                  <div className="text-[11px] font-mono text-[#2F7D5C] font-semibold mt-0.5">
                    {r.score} pts · saves ${r.retailReplacedUsd}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => void upvote({ id: r._id as Id<"remixes"> })}
                    className="px-2.5 py-1.5 rounded-full bg-[#F1F0EC] hover:bg-[#E4E2DD] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ThumbsUp className="w-3 h-3" /> {r.upvotes}
                  </button>
                  <button
                    onClick={() => {
                      onRemix(
                        {
                          id: `remix-${r._id}`,
                          name: r.ghostName,
                          shape: r.ghostShape as ItemShape,
                          widthMm: r.widthMm,
                          heightMm: r.heightMm,
                          depthMm: r.depthMm,
                          weightG: r.weightG,
                          retailReplacedUsd: r.retailReplacedUsd,
                          screenApp: (r.screenApp as GhostItem["screenApp"]) ?? null,
                        },
                        r.bricks as BrickType[]
                      );
                      onClose();
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#111111] hover:bg-[#2a2a2a] text-[#FAFAF7] text-[12px] font-semibold cursor-pointer"
                  >
                    Remix
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function PublishButton({
  ghost,
  bricks,
  filamentGrams,
  score,
}: {
  ghost: GhostItem;
  bricks: BrickType[];
  filamentGrams: number;
  score: number;
}) {
  const publish = useMutation(api.remixes.publishRemix);
  const [published, setPublished] = useState(false);

  return (
    <button
      onClick={async () => {
        if (published) return;
        await publish({
          title: `${ghost.name} (${bricks.join(" + ")})`,
          creator: "Maker",
          ghostName: ghost.name,
          ghostShape: ghost.shape,
          widthMm: ghost.widthMm,
          heightMm: ghost.heightMm,
          depthMm: ghost.depthMm,
          weightG: ghost.weightG,
          retailReplacedUsd: ghost.retailReplacedUsd,
          screenApp: ghost.screenApp ?? undefined,
          bricks,
          filamentGrams,
          score,
        });
        setPublished(true);
      }}
      className="h-10 px-4 rounded-full bg-[#F1F0EC] hover:bg-[#E4E2DD] text-[#111111] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
    >
      {published ? (
        <>
          <Check className="w-3.5 h-3.5 text-[#2F7D5C]" /> On Remix Shelf
        </>
      ) : (
        <>
          <Sparkles className="w-3.5 h-3.5 text-[#FF5A1F]" /> Publish Remix
        </>
      )}
    </button>
  );
}

export default function App({ hasConvex }: { hasConvex: boolean }) {
  const [slug] = useState<string>(() => getRoomSlug());
  const [route, setRoute] = useState<"game" | "eink" | "hub" | "webcam">(() => getRevivalRoute());
  const sceneRef = useRef<SnapBench3DHandle>(null);

  // 0-second playable puzzle on load: Old Kindle with Hug pre-snapped, pulsing slot invites Stand or Clamp!
  const [ghost, setGhost] = useState<GhostItem>(STARTER_GHOSTS[0]);
  const [bricks, setBricks] = useState<BrickType[]>(["hug"]);
  const [plaColor, setPlaColor] = useState<string>("#FF5A1F");
  const [wallMm, setWallMm] = useState<number>(3.2);
  const [showScreen, setShowScreen] = useState(true);
  const [isDailyMode, setIsDailyMode] = useState(false);
  const [testPhase, setTestPhase] = useState<TestPhase>("idle");

  // HouseOS-style Verified AI Redesign state + Undo / Before-After toggle
  const [barMode, setBarMode] = useState<"drop" | "redesign">("drop");
  const [redesigning, setRedesigning] = useState(false);
  const [redesignBanner, setRedesignBanner] = useState<{
    summary: string;
    model: string;
    before: SnapBenchState;
    after: SnapBenchState;
    showingBefore: boolean;
  } | null>(null);
  const redesignAction = useAction(api.actions.redesignSnapBench);
  const synthesizeAction = useAction(api.actions.synthesizeAnyObject);
  const [showDimEditor, setShowDimEditor] = useState(false);

  // Rescue Ledger (persisted locally during session)
  const [ledgerScore, setLedgerScore] = useState(0);
  const [ledgerSavedUsd, setLedgerSavedUsd] = useState(0);
  const [streak, setStreak] = useState(0);

  // Popovers / Modals
  const [showDropModal, setShowDropModal] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showRemixModal, setShowRemixModal] = useState(false);
  const [dropText, setDropText] = useState("");
  const [downloaded, setDownloaded] = useState(false);

  const evalResult = useMemo(
    () => evaluateSnapBenchBuild(ghost, bricks, isDailyMode, wallMm),
    [ghost, bricks, isDailyMode, wallMm]
  );

  // Escape closes modals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowDropModal(false);
        setShowPhotoModal(false);
        setShowRemixModal(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleBrick = (type: BrickType) => {
    setTestPhase("idle");
    setBricks((prev) => {
      if (prev.includes(type)) {
        playPop();
        return prev.filter((b) => b !== type);
      }
      playClack();
      return [...prev, type];
    });
  };

  const dropGhost = (nextGhost: GhostItem, starterBricks: BrickType[] = []) => {
    playThock();
    setGhost(nextGhost);
    setBricks(starterBricks);
    setTestPhase("idle");
    setIsDailyMode(false);
  };

  const handleRunTest = () => {
    if (testPhase === "shaking") return;
    setTestPhase("shaking");
    playThock();

    setTimeout(() => {
      const check = evaluateSnapBenchBuild(ghost, bricks, isDailyMode, wallMm);
      if (check.passed) {
        playStamp();
        setTestPhase("stamped");
        setLedgerScore((s) => s + check.finalScore);
        setLedgerSavedUsd((u) => u + check.moneySavedUsd);
        setStreak((st) => st + 1);
      } else {
        playWobble();
        setTestPhase("wobble");
      }
    }, 950);
  };

  const handleQuickTextDrop = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = dropText.trim();
    if (!raw || redesigning) return;

    // Auto-detect redesign intent even in Drop mode (e.g. "make it lighter", "change color to blue", "hang on wall")
    const looksLikeRedesign =
      barMode === "redesign" ||
      /^(make it|redesign|change |switch |turn it|resize|lighter|stronger|thicker|thinner|wider|smaller|cobalt|sage|charcoal|amber|violet|hang on|add a bridge|under \d+g)/i.test(
        raw
      );

    if (looksLikeRedesign) {
      const before: SnapBenchState = { ghost, bricks, plaColor, wallMm };
      setRedesigning(true);
      setTestPhase("idle");
      try {
        const res = hasConvex
          ? await redesignAction({
              instruction: raw,
              currentStateJson: JSON.stringify(before),
            })
          : planDeterministicRedesign(before, raw);

        setGhost(res.nextState.ghost);
        setBricks(res.nextState.bricks);
        setPlaColor(res.nextState.plaColor);
        setWallMm(res.nextState.wallMm);
        setRedesignBanner({
          summary: res.summary,
          model: res.model,
          before,
          after: res.nextState,
          showingBefore: false,
        });
        playClack();
      } catch {
        const fallback = planDeterministicRedesign(before, raw);
        setGhost(fallback.nextState.ghost);
        setBricks(fallback.nextState.bricks);
        setPlaColor(fallback.nextState.plaColor);
        setWallMm(fallback.nextState.wallMm);
        setRedesignBanner({
          summary: fallback.summary,
          model: fallback.model,
          before,
          after: fallback.nextState,
          showingBefore: false,
        });
        playClack();
      } finally {
        setRedesigning(false);
        setDropText("");
      }
      return;
    }

    const lower = raw.toLowerCase();
    const nextGhost = inferGhostFromText(raw);
    const isRound =
      nextGhost.shape === "mason_jar" ||
      nextGhost.shape === "cylinder_speaker" ||
      nextGhost.shape === "puck_charger";

    // Auto-snap smart starter bricks so ANY typed item immediately gets a fitted bracket!
    const autoBricks: BrickType[] = [];
    if (/wall|skadis|pegboard|hook|hang|planter|kitchen/.test(lower)) {
      autoBricks.push(isRound ? "collar" : "hug", "hook");
      if (nextGhost.weightG > 350) autoBricks.push("bridge");
    } else if (/desk|clamp|edge|bike|rail|handlebar|monitor|webcam/.test(lower)) {
      autoBricks.push(isRound ? "collar" : "hug", "clamp");
      if (nextGhost.weightG > 350) autoBricks.push("bridge");
    } else {
      // Default for any bare item (e.g. "keyboard", "headphones", "Nintendo DS"):
      // snap a fitted capture cradle + angled display stand right away!
      autoBricks.push(isRound ? "collar" : "hug", "stand");
    }

    setRedesignBanner(null);
    dropGhost(nextGhost, autoBricks);
    if (autoBricks.length > 0) {
      setTimeout(() => playClack(), 110);
    }
    setDropText("");

    if (hasConvex) {
      void synthesizeAction({ query: raw })
        .then((res) => {
          if (res.mode !== "local") {
            setGhost(res.ghost);
            setBricks(res.bricks);
            playClack();
          }
        })
        .catch(() => {});
    }
  };
  const handleDownloadStl = () => {
    sceneRef.current?.exportStl(`spares-${ghost.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.stl`);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2000);
  };

  const handleSelectAiIdea = (idea: AiPhotoIdea) => {
    const inferred = inferGhostFromText(idea.oldItemName);
    const nextGhost: GhostItem = {
      ...inferred,
      name: idea.oldItemName,
      widthMm: idea.widthMm,
      heightMm: idea.heightMm,
      depthMm: idea.depthMm,
      weightG: idea.weightG,
      retailReplacedUsd: idea.moneySavedUsd,
    };
    const starter: BrickType[] =
      idea.connectorStyle === "skadis_hook_dock"
        ? [nextGhost.shape === "mason_jar" ? "collar" : "hug", "hook"]
        : idea.connectorStyle === "desk_stand_clamp"
        ? ["hug", "clamp"]
        : ["hug", "stand"];
    dropGhost(nextGhost, starter);
  };

  if (route === "eink") {
    return (
      <EinkDashboardPage
        slug={slug}
        hasConvex={hasConvex}
        onExit={() => {
          window.history.replaceState(null, "", window.location.pathname);
          setRoute("game");
        }}
      />
    );
  }
  if (route === "hub") {
    return (
      <HomeHubPage
        slug={slug}
        hasConvex={hasConvex}
        onExit={() => {
          window.history.replaceState(null, "", window.location.pathname);
          setRoute("game");
        }}
      />
    );
  }
  if (route === "webcam") {
    return (
      <WebcamStudioPage
        onExit={() => {
          window.history.replaceState(null, "", window.location.pathname);
          setRoute("game");
        }}
      />
    );
  }

  return (
    <div className="h-screen w-screen relative bg-[#f4f1ea] text-[#111111] overflow-hidden select-none">
      {/* 90% SUNLIT 10MM CUTTING-MAT 3D WORKBENCH */}
      <div className="absolute inset-0">
        <SnapBench3D
          ref={sceneRef}
          ghost={ghost}
          bricks={bricks}
          showScreenSticker={showScreen}
          testPhase={testPhase}
          plaColor={plaColor}
          wallMm={wallMm}
        />
      </div>

      {/* TOP FLOATING PILL BAR — DIRECT FREE-TEXT INPUT RIGHT ON SCREEN! */}
      <header className="absolute top-4 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-24px)] max-w-[920px] flex items-center justify-between gap-2 bg-[#FAFAF7]/92 backdrop-blur-md border border-[#E4E2DD] rounded-full px-3 py-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-2 pl-1.5 shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF5A1F]" />
          <span className="text-[14px] font-bold tracking-tight">Spares</span>
        </div>

        <form
          onSubmit={(e) => void handleQuickTextDrop(e)}
          className="flex items-center gap-1 flex-1 max-w-[440px] bg-white border border-[#E4E2DD] focus-within:border-[#FF5A1F] rounded-full pl-1.5 pr-1 py-1 transition"
        >
          <button
            type="button"
            onClick={() => setBarMode((m) => (m === "drop" ? "redesign" : "drop"))}
            title="Switch between Drop New Item and AI Redesign"
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer shrink-0 ${
              barMode === "redesign"
                ? "bg-[#FFF1EB] text-[#FF5A1F]"
                : "bg-[#F1F0EC] text-[#333333] hover:bg-[#E4E2DD]"
            }`}
          >
            {barMode === "redesign" ? (
              <>
                <Wand2 className="w-3 h-3" /> Redesign
              </>
            ) : (
              <>
                <Plus className="w-3 h-3" /> New
              </>
            )}
          </button>
          <input
            value={dropText}
            onChange={(e) => setDropText(e.target.value)}
            placeholder={
              barMode === "redesign"
                ? 'e.g. "hang on wall", "lighter under 28g", "cobalt 4mm walls"...'
                : 'Type any item or redesign: "Sriracha bottle", "make it cobalt"...'
            }
            className="flex-1 bg-transparent text-[12px] text-[#111111] placeholder:text-[#8c8c8c] focus:outline-none min-w-0 px-1.5"
          />
          <button
            type="button"
            onClick={() => setShowPhotoModal(true)}
            title="Snap or drop a photo (Zero-Key Vision AI)"
            className="p-1.5 rounded-full hover:bg-[#F1F0EC] text-[#FF5A1F] transition cursor-pointer shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
          <button
            type="submit"
            disabled={redesigning}
            className="px-3 py-1 rounded-full bg-[#111111] hover:bg-[#2a2a2a] text-[#FAFAF7] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-60"
          >
            {redesigning ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : barMode === "redesign" ? (
              "Apply"
            ) : (
              "Go"
            )}
          </button>
        </form>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setShowDropModal(true)}
            title="Browse starter household ghosts"
            className="hidden sm:inline-flex px-2.5 py-1.5 rounded-full bg-[#F1F0EC] hover:bg-[#E4E2DD] text-[#333333] text-[11px] font-semibold items-center gap-1 transition cursor-pointer"
          >
            <Plus className="w-3 h-3 text-[#FF5A1F]" /> Starters
          </button>

          <button
            onClick={() => {
              playThock();
              setGhost(DAILY_RESCUE.ghost);
              setBricks([]);
              setIsDailyMode(true);
              setTestPhase("idle");
            }}
            className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer border ${
              isDailyMode
                ? "bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]"
                : "bg-[#F1F0EC] text-[#333333] border-transparent hover:border-[#D4D1CA]"
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-[#FF5A1F]" /> Daily
          </button>

          {hasConvex && (
            <button
              onClick={() => setShowRemixModal(true)}
              className="px-2.5 py-1.5 rounded-full bg-[#F1F0EC] hover:bg-[#E4E2DD] text-[#333333] text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-[#2F7D5C]" /> Remix
            </button>
          )}

          <button
            onClick={() => {
              playPop();
              setBricks([]);
              setTestPhase("idle");
            }}
            title="Clear bricks"
            className="p-1.5 rounded-full text-[#6B6B6B] hover:text-[#111111] hover:bg-[#F1F0EC] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Rescue Ledger */}
        <div className="hidden lg:flex items-center gap-1.5 pr-1 font-mono text-[11px] shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-[#E6F3EC] text-[#1E5C41] font-bold">
            ${ledgerSavedUsd}
          </span>
          <span className="text-[#6B6B6B] font-semibold">{ledgerScore} pts</span>
          {streak > 0 && <span className="text-[#FF5A1F] font-bold">🔥{streak}</span>}
        </div>
      </header>

      {/* FLOATING SUBTLE GUIDANCE + QUICK COLOR DOTS + VERIFIED REDESIGN BANNER */}
      <div className="absolute top-[72px] left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 px-4 max-w-[95vw]">
        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1 rounded-full bg-[#FAFAF7]/90 backdrop-blur-xs border border-[#E4E2DD] text-[12px] text-[#444444] shadow-2xs">
          <span className="font-semibold text-[#111111]">{ghost.name}</span>
          <button
            type="button"
            onClick={() => setShowDimEditor((s) => !s)}
            title="Click to tune exact W × H × D millimeters for any object"
            className="font-mono text-[11px] text-[#6B6B6B] hover:text-[#FF5A1F] underline decoration-dotted underline-offset-2 cursor-pointer"
          >
            {ghost.widthMm}×{ghost.heightMm}×{ghost.depthMm}mm · {wallMm}mm wall
          </button>
          <span className="text-[#C8C5BE]">·</span>
          {isDailyMode ? (
            <span className="text-[#B45309] font-semibold">{DAILY_RESCUE.goalText}</span>
          ) : bricks.length === 1 && bricks[0] === "hug" ? (
            <span>
              Snap <strong className="text-[#FF5A1F]">Stand</strong> or{" "}
              <strong className="text-[#2563EB]">Clamp</strong> below, then hit{" "}
              <strong>Test &amp; Stamp</strong>
            </span>
          ) : (
            <span className="font-mono text-[11px]">
              {evalResult.filamentGrams}g PLA · ${evalResult.filamentCostUsd.toFixed(2)}
            </span>
          )}
          <span className="text-[#C8C5BE]">·</span>
          <div className="inline-flex items-center gap-1">
            {PLA_COLORS.map((c) => (
              <button
                key={c.hex}
                onClick={() => {
                  playPop();
                  setPlaColor(c.hex);
                }}
                title={`PLA Filament: ${c.name}`}
                className={`w-3.5 h-3.5 rounded-full transition cursor-pointer ${
                  plaColor === c.hex ? "ring-2 ring-offset-1 ring-[#111111] scale-110" : "opacity-75 hover:opacity-100"
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>

        {showDimEditor && (
          <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E4E2DD] text-[11px] shadow-md">
            <span className="font-semibold text-[#6B6B6B]">Exact mm:</span>
            {(
              [
                ["W", "widthMm", 35, 340],
                ["H", "heightMm", 24, 280],
                ["D", "depthMm", 6, 120],
              ] as const
            ).map(([label, key, min, max]) => (
              <label key={key} className="inline-flex items-center gap-1 font-mono">
                <span className="text-[#6B6B6B]">{label}</span>
                <input
                  type="number"
                  min={min}
                  max={max}
                  value={ghost[key]}
                  onChange={(e) => {
                    const val = Math.max(min, Math.min(max, Number(e.target.value) || min));
                    setGhost((g) => ({ ...g, [key]: val }));
                    setTestPhase("idle");
                  }}
                  className="w-14 px-1.5 py-0.5 rounded bg-[#F1F0EC] border border-[#E4E2DD] text-[#111111] text-center focus:outline-none focus:border-[#FF5A1F]"
                />
              </label>
            ))}
            <button
              onClick={() => setShowDimEditor(false)}
              className="px-2 py-0.5 rounded-full bg-[#111111] text-white font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        )}

        {redesignBanner && (
          <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111111] text-[#FAFAF7] text-[11px] shadow-md">
            <Wand2 className="w-3 h-3 text-[#FF5A1F] shrink-0" />
            <span className="font-medium">
              {redesignBanner.showingBefore ? "Showing BEFORE redesign" : redesignBanner.summary}
            </span>
            <button
              onClick={() => {
                playPop();
                const nextShowingBefore = !redesignBanner.showingBefore;
                const target = nextShowingBefore ? redesignBanner.before : redesignBanner.after;
                setGhost(target.ghost);
                setBricks(target.bricks);
                setPlaColor(target.plaColor);
                setWallMm(target.wallMm);
                setRedesignBanner({ ...redesignBanner, showingBefore: nextShowingBefore });
              }}
              className="px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 font-semibold cursor-pointer"
            >
              {redesignBanner.showingBefore ? "Show After" : "Before"}
            </button>
            <button
              onClick={() => {
                playPop();
                setGhost(redesignBanner.before.ghost);
                setBricks(redesignBanner.before.bricks);
                setPlaColor(redesignBanner.before.plaColor);
                setWallMm(redesignBanner.before.wallMm);
                setRedesignBanner(null);
              }}
              className="px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Undo2 className="w-3 h-3" /> Undo
            </button>
            <button
              onClick={() => setRedesignBanner(null)}
              className="text-white/60 hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* WOBBLE FAILURE POPUP (1-TAP FIX) */}
      {testPhase === "wobble" && !evalResult.passed && (
        <div className="absolute bottom-[106px] left-1/2 -translate-x-1/2 z-30 bg-[#FFFBEB] border border-[#F59E0B] rounded-2xl px-4 py-3 shadow-lg flex items-center gap-3 max-w-md">
          <div className="text-[12px] text-[#92400E] font-medium leading-snug">
            {evalResult.reason}
          </div>
          {evalResult.fixBrick && (
            <button
              onClick={() => toggleBrick(evalResult.fixBrick!)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-white text-[12px] font-bold cursor-pointer"
            >
              {evalResult.fixLabel}
            </button>
          )}
        </div>
      )}

      {/* BALATRO-STYLE STAMPED CELEBRATION CARD */}
      {testPhase === "stamped" && evalResult.passed && (
        <div className="absolute bottom-[106px] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-lg bg-[#FAFAF7] border-2 border-[#111111] rounded-2xl p-4 shadow-[0_18px_48px_rgba(0,0,0,0.16)] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FF5A1F] text-white text-[10px] font-black uppercase tracking-wider">
                STAMPED ✓ · +{evalResult.finalScore} PTS
              </div>
              <div className="text-[15px] font-bold text-[#111111] mt-1">
                {evalResult.reason}
              </div>
            </div>
            <button
              onClick={() => setTestPhase("idle")}
              className="p-1 rounded-lg text-[#6B6B6B] hover:text-[#111111] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Multiplier Pills */}
          <div className="flex flex-wrap gap-1.5">
            {evalResult.multipliers.map((m) => (
              <span
                key={m.label}
                className="px-2.5 py-0.5 rounded-full bg-[#F1F0EC] border border-[#E4E2DD] font-mono text-[11px] font-bold text-[#111111]"
              >
                {m.label} <span className="text-[#FF5A1F]">×{m.mult}</span>
              </span>
            ))}
            <span className="px-2.5 py-0.5 rounded-full bg-[#E6F3EC] font-mono text-[11px] font-bold text-[#1E5C41]">
              Saves ${evalResult.moneySavedUsd} · {evalResult.ewasteGrams}g e-waste rescued
            </span>
          </div>

          {/* Real Output Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={handleDownloadStl}
              className="h-10 px-5 rounded-full bg-[#111111] hover:bg-[#2a2a2a] text-[#FAFAF7] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {downloaded ? (
                <>
                  <Check className="w-4 h-4 text-[#FF5A1F]" /> In Downloads
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Export 1:1 .STL
                </>
              )}
            </button>

            {ghost.screenApp && (
              <button
                onClick={() => {
                  window.history.replaceState(null, "", `?${ghost.screenApp}=${slug}`);
                  setRoute(ghost.screenApp!);
                }}
                className="h-10 px-4 rounded-full bg-white hover:bg-[#F1F0EC] border border-[#D4D1CA] text-[#111111] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                Open Live App <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}

            {hasConvex && (
              <PublishButton
                ghost={ghost}
                bricks={bricks}
                filamentGrams={evalResult.filamentGrams}
                score={evalResult.finalScore}
              />
            )}
          </div>
        </div>
      )}

      {/* BOTTOM TOY DOCK — 6 COLOR-CODED AUTO-HUGGING BRICKS + SCREEN + TEST & STAMP */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-16px)] bg-[#FAFAF7]/95 backdrop-blur-md border border-[#E4E2DD] rounded-2xl sm:rounded-full px-3 py-2 shadow-[0_10px_32px_rgba(0,0,0,0.08)] flex flex-wrap items-center justify-center gap-1.5">
        {BRICK_CATALOG.map((b) => {
          const snapped = bricks.includes(b.type);
          return (
            <button
              key={b.type}
              onClick={() => toggleBrick(b.type)}
              title={b.shortDesc}
              className={`px-3 py-2 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer border ${
                snapped
                  ? "bg-[#111111] text-[#FAFAF7] border-[#111111] shadow-xs scale-[1.03]"
                  : "bg-white text-[#222222] border-[#E4E2DD] hover:border-[#111111]"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: b.colorHex }}
              />
              {b.label}
              {snapped && <Check className="w-3 h-3 text-[#FF5A1F]" />}
            </button>
          );
        })}

        <div className="hidden sm:block h-5 w-px bg-[#E4E2DD] mx-1" />

        {ghost.screenApp && (
          <button
            onClick={() => {
              playClack();
              setShowScreen((s) => !s);
            }}
            title="Toggle live screen sticker preview"
            className={`px-3 py-2 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 transition cursor-pointer border ${
              showScreen
                ? "bg-[#E6F3EC] text-[#1E5C41] border-[#A9CFB9]"
                : "bg-white text-[#6B6B6B] border-[#E4E2DD]"
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> Screen
          </button>
        )}

        <button
          onClick={handleRunTest}
          disabled={testPhase === "shaking"}
          className="px-5 py-2 rounded-full bg-[#FF5A1F] hover:bg-[#e34b14] text-white text-[13px] font-extrabold tracking-tight inline-flex items-center gap-1.5 shadow-[0_4px_14px_rgba(255,90,31,0.35)] transition cursor-pointer disabled:opacity-60"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          {testPhase === "shaking" ? "Testing..." : "TEST & STAMP"}
        </button>
      </div>

      {/* DROP ANYTHING MODAL — TYPE ANY OBJECT, PICK STARTER, OR SNAP PHOTO */}
      {showDropModal && (
        <div
          className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowDropModal(false)}
        >
          <div
            className="bg-[#FAFAF7] text-[#111111] w-full max-w-md rounded-2xl border border-[#E4E2DD] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E4E2DD] flex items-center justify-between">
              <span className="text-[14px] font-bold">Drop anything onto the cutting mat</span>
              <button
                onClick={() => setShowDropModal(false)}
                className="p-1 rounded-lg text-[#6B6B6B] hover:text-[#111111] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!dropText.trim()) return;
                  dropGhost(inferGhostFromText(dropText), []);
                  setDropText("");
                  setShowDropModal(false);
                }}
                className="flex gap-2"
              >
                <input
                  autoFocus
                  value={dropText}
                  onChange={(e) => setDropText(e.target.value)}
                  placeholder='Type anything: "Sriracha bottle", "Nintendo DS"...'
                  className="flex-1 rounded-full bg-white border border-[#E4E2DD] px-4 py-2 text-[13px] focus:outline-none focus:border-[#FF5A1F]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-full bg-[#111111] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Drop
                </button>
              </form>

              <button
                onClick={() => {
                  setShowDropModal(false);
                  setShowPhotoModal(true);
                }}
                className="w-full py-2.5 rounded-xl bg-[#F1F0EC] hover:bg-[#E4E2DD] text-[#111111] text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-[#FF5A1F]" /> Or Snap a Photo (Zero-Key Vision AI)
              </button>

              <div className="space-y-2 pt-2 border-t border-[#E4E2DD]">
                <div className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#6B6B6B]">
                  Quick Household Ghosts
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {STARTER_GHOSTS.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => {
                        dropGhost(g, []);
                        setShowDropModal(false);
                      }}
                      className="text-left p-2.5 rounded-xl bg-white border border-[#E4E2DD] hover:border-[#FF5A1F] transition cursor-pointer"
                    >
                      <div className="text-[12px] font-semibold truncate">{g.name}</div>
                      <div className="text-[10px] font-mono text-[#6B6B6B]">
                        {g.widthMm}×{g.heightMm}mm
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPhotoModal && (
        <ScanDrawerModal
          hasConvex={hasConvex}
          currentInventoryIds={[]}
          onApplyInventory={() => {}}
          onSelectAiIdea={handleSelectAiIdea}
          onClose={() => setShowPhotoModal(false)}
        />
      )}

      {showRemixModal && hasConvex && (
        <RemixShelfModal
          onRemix={(g, b) => dropGhost(g, b)}
          onClose={() => setShowRemixModal(false)}
        />
      )}
    </div>
  );
}
