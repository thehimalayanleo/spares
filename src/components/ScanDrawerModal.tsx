import { useRef, useState } from "react";
import { useAction } from "convex/react";
import { ArrowRight, Camera, Loader2, Sparkles, X } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { AiPhotoIdea } from "../../convex/actions";
import { HOUSEHOLD_CATALOG, type HouseholdItem } from "../../convex/lib/inventory";

let cachedMobilenetPromise: Promise<{
  classify: (
    img: HTMLImageElement,
    topk?: number
  ) => Promise<Array<{ className: string; probability: number }>>;
}> | null = null;

async function getOnDeviceVisionModel() {
  if (!cachedMobilenetPromise) {
    cachedMobilenetPromise = (async () => {
      const tf = await import("@tensorflow/tfjs");
      await tf.ready();
      const mobilenet = await import("@tensorflow-models/mobilenet");
      return await mobilenet.load({ version: 2, alpha: 0.5 });
    })();
  }
  return cachedMobilenetPromise;
}

interface ScanDrawerModalProps {
  hasConvex: boolean;
  currentInventoryIds: string[];
  onApplyInventory: (ids: string[], customItems: HouseholdItem[], summary: string) => void;
  onSelectAiIdea: (idea: AiPhotoIdea) => void;
  onClose: () => void;
}

const KEYWORD_MATCHERS: Array<{ id: string; words: string[] }> = [
  { id: "kindle-paperwhite", words: ["kindle", "ereader", "e-reader", "paperwhite", "kobo"] },
  { id: "old-iphone", words: ["iphone", "phone", "pixel", "samsung", "galaxy", "android"] },
  { id: "old-ipad-mini", words: ["ipad", "tablet", "fire tablet"] },
  { id: "bt-speaker", words: ["speaker", "jbl", "boombox", "bluetooth", "ue boom", "bose"] },
  { id: "usbc-hub", words: ["hub", "dongle", "usb", "power bank", "charger brick", "anker"] },
  { id: "magsafe-puck", words: ["magsafe", "watch charger", "puck", "wireless charger"] },
  { id: "mason-jar", words: ["jar", "mason", "glass", "mug", "cup", "tin"] },
  { id: "old-gopro", words: ["gopro", "action cam", "camera", "osmo", "insta360"] },
  { id: "old-switch", words: ["switch", "nintendo", "steam deck", "handheld", "gameboy"] },
  { id: "mini-speaker", words: ["echo", "alexa", "homepod", "google home", "nest mini"] },
  { id: "power-bank", words: ["power bank", "battery pack", "portable charger"] },
  { id: "earbuds-case", words: ["airpods", "earbuds", "galaxy buds", "pods"] },
  { id: "desk-edge", words: ["desk", "table", "counter", "shelf"] },
  { id: "monitor-bezel", words: ["monitor", "display", "screen", "imac", "tv"] },
  { id: "skadis-pegboard", words: ["skadis", "pegboard", "ikea", "wall"] },
  { id: "bike-handlebar", words: ["bike", "handlebar", "rail", "pole", "scooter", "stroller"] },
];

export function parseBrainDump(text: string): string[] {
  const lower = text.toLowerCase();
  const matched = new Set<string>();
  for (const m of KEYWORD_MATCHERS) {
    if (m.words.some((w) => lower.includes(w))) {
      matched.add(m.id);
    }
  }
  const hasSurface = ["desk-edge", "monitor-bezel", "skadis-pegboard", "bike-handlebar"].some((s) =>
    matched.has(s)
  );
  if (matched.size > 0 && !hasSurface) {
    matched.add("desk-edge");
  }
  return Array.from(matched);
}

async function downscaleToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      URL.revokeObjectURL(url);
      resolve({ base64: dataUrl, mimeType: "image/jpeg" });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

function PhotoAiAnalyzer({
  onSelectAiIdea,
  onClose,
}: {
  onSelectAiIdea: (idea: AiPhotoIdea) => void;
  onClose: () => void;
}) {
  const analyzePhoto = useAction(api.actions.analyzeDrawerPhoto);
  const generateFromDetections = useAction(api.actions.generateIdeasFromDetections);
  const imgRef = useRef<HTMLImageElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [base64Payload, setBase64Payload] = useState<{ base64: string; mimeType: string } | null>(
    null
  );
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState("Thinking...");
  const [result, setResult] = useState<{
    mode: string;
    model?: string;
    detectedSummary: string;
    ideas: AiPhotoIdea[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setResult(null);
    setPreviewUrl(URL.createObjectURL(file));
    try {
      const payload = await downscaleToBase64(file);
      setBase64Payload(payload);
    } catch {
      setError("Could not process that image file.");
    }
  };

  const handleAnalyze = async () => {
    if (!base64Payload || busy) return;
    setBusy(true);
    setError(null);
    setStatusText("Analyzing photo...");
    try {
      // 1. Try cloud Vision AI if a server key is configured in Convex env
      const cloudRes = await analyzePhoto({
        imageBase64: base64Payload.base64,
        mimeType: base64Payload.mimeType,
        userNote: note.trim() || undefined,
      });

      if (cloudRes.mode !== "needs_key" && cloudRes.ideas.length > 0) {
        setResult(cloudRes);
        return;
      }

      // 2. Zero-key real Vision AI: run MobileNet v2 neural net on-device -> Convex backend idea generator!
      setStatusText("Running on-device Vision AI...");
      const model = await getOnDeviceVisionModel();
      const imgEl = imgRef.current;
      if (!imgEl) throw new Error("Image preview not ready");
      const preds = await model.classify(imgEl, 5);

      setStatusText("Generating build ideas...");
      const localAiRes = await generateFromDetections({
        detections: preds.map((p) => ({
          label: p.className,
          confidence: p.probability,
        })),
        userNote: note.trim() || undefined,
      });
      setResult(localAiRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vision AI request failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border border-dashed border-[#D4D1CA] hover:border-[#FF5A1F] bg-[#F1F0EC]/70 p-6 text-center cursor-pointer transition">
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFile}
          className="hidden"
        />
        {previewUrl ? (
          <img
            ref={imgRef}
            src={previewUrl}
            alt="Uploaded items"
            crossOrigin="anonymous"
            className="max-h-48 mx-auto rounded-xl object-contain"
          />
        ) : (
          <div className="space-y-2 py-2">
            <Camera className="w-6 h-6 mx-auto text-[#111111]" />
            <div className="text-[14px] font-semibold text-[#111111]">
              Drop or snap a photo of your stuff
            </div>
            <div className="text-[12px] text-[#6B6B6B]">
              Real Vision AI identifies what&apos;s in your photo and generates 3–5 custom builds — zero API key needed
            </div>
          </div>
        )}
      </label>

      {previewUrl && (
        <div className="flex gap-2">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional goal (e.g. for my desk, kitchen, or bike)"
            className="flex-1 rounded-full bg-white border border-[#E4E2DD] px-4 py-2 text-[13px] text-[#111111] placeholder:text-[#8c8c8c] focus:outline-none focus:border-[#FF5A1F]"
          />
          <button
            onClick={handleAnalyze}
            disabled={busy}
            className="px-5 py-2 rounded-full bg-[#111111] hover:bg-[#2a2a2a] text-[#FAFAF7] text-[13px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 shrink-0"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#FF5A1F]" />}
            {busy ? statusText : "Get AI Ideas"}
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-[#FDECEC] text-[#D93025] px-4 py-3 text-[12px] font-medium">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#6B6B6B]">
            <span>{result.detectedSummary}</span>
            {result.model && <span className="shrink-0 ml-2 uppercase">{result.model}</span>}
          </div>

          {result.ideas.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {result.ideas.map((idea, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    onSelectAiIdea(idea);
                    onClose();
                  }}
                  className="w-full text-left p-3.5 rounded-xl bg-white border border-[#E4E2DD] hover:border-[#FF5A1F] transition cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#111111]">{idea.title}</div>
                    <div className="text-[12px] text-[#6B6B6B] mt-0.5 line-clamp-2">
                      {idea.tagline}
                    </div>
                    <div className="text-[11px] font-mono text-[#6B6B6B] mt-1">
                      {idea.oldItemName} ({idea.widthMm}×{idea.heightMm}×{idea.depthMm}mm) · saves $
                      {idea.moneySavedUsd}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ScanDrawerModal({
  hasConvex,
  currentInventoryIds,
  onApplyInventory,
  onSelectAiIdea,
  onClose,
}: ScanDrawerModalProps) {
  const [dumpText, setDumpText] = useState("");
  const detected = parseBrainDump(dumpText);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAFAF7] text-[#111111] w-full max-w-lg rounded-2xl border border-[#E4E2DD] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E4E2DD] flex items-center justify-between">
          <span className="text-[14px] font-semibold">Add a photo &amp; get AI build ideas</span>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#6B6B6B] hover:text-[#111111] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {hasConvex ? (
            <PhotoAiAnalyzer onSelectAiIdea={onSelectAiIdea} onClose={onClose} />
          ) : (
            <div className="text-[12px] text-[#6B6B6B]">
              Connect Convex backend to run live Vision AI photo analysis.
            </div>
          )}

          {/* Subtle text fallback divider */}
          <div className="pt-4 border-t border-[#E4E2DD] space-y-2">
            <div className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#6B6B6B]">
              Or type what you have
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (detected.length === 0) return;
                const merged = Array.from(new Set([...currentInventoryIds, ...detected]));
                onApplyInventory(merged, [], `Added ${detected.length} items`);
                onClose();
              }}
              className="flex gap-2"
            >
              <input
                value={dumpText}
                onChange={(e) => setDumpText(e.target.value)}
                placeholder="e.g. old Kindle, cracked iPhone, mason jar, Skadis"
                className="flex-1 rounded-full bg-white border border-[#E4E2DD] px-4 py-2 text-[13px] text-[#111111] placeholder:text-[#8c8c8c] focus:outline-none focus:border-[#FF5A1F]"
              />
              <button
                type="submit"
                disabled={detected.length === 0}
                className="px-4 py-2 rounded-full bg-[#F1F0EC] hover:bg-[#E4E2DD] text-[#111111] text-[13px] font-semibold cursor-pointer disabled:opacity-40"
              >
                Add ({detected.length})
              </button>
            </form>
            {detected.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {detected.map((id) => {
                  const it = HOUSEHOLD_CATALOG.find((x) => x.id === id);
                  return it ? (
                    <span
                      key={id}
                      className="px-2.5 py-0.5 rounded-full bg-[#F1F0EC] text-[11px] font-medium text-[#111111]"
                    >
                      {it.shortName}
                    </span>
                  ) : null;
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
