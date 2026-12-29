import { useState } from "react";
import { X, Sparkles, Mic, Check, Wand2, Camera } from "lucide-react";
import { HOUSEHOLD_CATALOG, type HouseholdItem } from "../../convex/lib/inventory";

interface ScanDrawerModalProps {
  currentInventoryIds: string[];
  onApplyInventory: (ids: string[], customItems: HouseholdItem[], summary: string) => void;
  onClose: () => void;
}

const SAMPLE_DRAWERS = [
  {
    id: "tech-drawer",
    title: "Messy Tech & Desk Drawer",
    subtitle: "Old Kindle, Spare iPhone 12, USB-C Hub, MagSafe Puck + Desk & Monitor",
    ids: ["kindle-paperwhite", "old-iphone", "usbc-hub", "magsafe-puck", "desk-edge", "monitor-bezel"],
    badge: "4 unique spares · $568 saved",
  },
  {
    id: "kitchen-wall",
    title: "Kitchen & Apartment Wall",
    subtitle: "Glass Mason Jar, Old iPad Mini, Old Kindle + IKEA Skadis Pegboard",
    ids: ["mason-jar", "old-ipad-mini", "kindle-paperwhite", "skadis-pegboard", "desk-edge"],
    badge: "3 unique spares · $512 saved",
  },
  {
    id: "garage-bike",
    title: "Closet & Bike Commuter",
    subtitle: "Spare BT Speaker, Old GoPro, Old iPhone + Bike Handlebar & Monitor",
    ids: ["bt-speaker", "old-gopro", "old-iphone", "bike-handlebar", "monitor-bezel"],
    badge: "3 unique spares · $306 saved",
  },
];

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

export function ScanDrawerModal({
  currentInventoryIds,
  onApplyInventory,
  onClose,
}: ScanDrawerModalProps) {
  const [tab, setTab] = useState<"sample" | "dump" | "photo">("sample");
  const [dumpText, setDumpText] = useState(
    "I have an old Kindle, a cracked iPhone 12, two glass mason jars, an IKEA Skadis pegboard, and my desk."
  );
  const [listening, setListening] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [taggedIds, setTaggedIds] = useState<string[]>(currentInventoryIds);

  const detectedFromDump = parseBrainDump(dumpText);

  const handleVoice = () => {
    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => unknown;
          webkitSpeechRecognition?: new () => unknown;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec() as {
      lang: string;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onend: () => void;
      start: () => void;
    };
    rec.lang = "en-US";
    setListening(true);
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript;
      if (transcript) setDumpText(transcript);
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#faf8f3] text-[#1a1d21] w-full max-w-xl rounded-2xl border border-[#dcd6c9] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e3ded4] flex items-center justify-between">
          <div>
            <h2 className="font-bold text-sm tracking-tight flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#d96b43]" /> Quick House Inventory (Zero Ruler Needed)
            </h2>
            <p className="text-[11px] text-[#6e685d]">
              Pick a sample drawer or tell Spares what you own — mapped directly to real manufacturer mm specs.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#ece7dc] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 flex gap-1.5">
          {[
            { id: "sample", label: "Sample Drawers (1-Click)" },
            { id: "photo", label: "Snap Photo + Tag" },
            { id: "dump", label: "Brain Dump / Voice" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as "sample" | "dump" | "photo")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                tab === t.id
                  ? "bg-[#1a1d21] text-[#faf8f3]"
                  : "bg-[#efeae0] text-[#575249] hover:bg-[#e5dfd2]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === "sample" && (
            <div className="space-y-2.5">
              {SAMPLE_DRAWERS.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    onApplyInventory(d.ids, [], `Loaded "${d.title}" (${d.ids.length} items)`);
                    onClose();
                  }}
                  className="w-full text-left p-3.5 rounded-xl bg-white border border-[#e3ded4] hover:border-[#d96b43] transition cursor-pointer flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-xs text-[#1a1d21]">{d.title}</div>
                    <div className="text-[11px] text-[#6e685d] mt-0.5">{d.subtitle}</div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#e6f3ec] text-[#226146] text-[10px] font-bold">
                    {d.badge}
                  </span>
                </button>
              ))}
            </div>
          )}

          {tab === "photo" && (
            <div className="space-y-3">
              <label className="block border-2 border-dashed border-[#d6cfc2] hover:border-[#d96b43] rounded-xl p-4 text-center cursor-pointer bg-white transition">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setPhotoUrl(URL.createObjectURL(file));
                  }}
                  className="hidden"
                />
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt="Your drawer reference"
                    className="max-h-36 mx-auto rounded-lg object-contain"
                  />
                ) : (
                  <div className="space-y-1">
                    <Camera className="w-5 h-5 mx-auto text-[#d96b43]" />
                    <div className="text-xs font-semibold text-[#1a1d21]">
                      Snap or drop a photo of your drawer / desk
                    </div>
                    <div className="text-[11px] text-[#6e685d]">
                      Use your photo as a visual checklist below to lock in exact manufacturer mm specs
                    </div>
                  </div>
                )}
              </label>

              <div className="flex flex-wrap gap-1.5">
                {HOUSEHOLD_CATALOG.map((item) => {
                  const active = taggedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() =>
                        setTaggedIds((prev) =>
                          prev.includes(item.id)
                            ? prev.filter((x) => x !== item.id)
                            : [...prev, item.id]
                        )
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                        active
                          ? "bg-[#1a1d21] text-white border-[#1a1d21]"
                          : "bg-white text-[#575249] border-[#dcd6c9]"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {item.shortName}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => {
                  onApplyInventory(
                    taggedIds,
                    [],
                    `Locked in ${taggedIds.length} tagged items from your drawer`
                  );
                  onClose();
                }}
                disabled={taggedIds.length === 0}
                className="w-full py-2.5 rounded-xl bg-[#d96b43] hover:bg-[#c25933] text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
              >
                Generate Same-Day Builds ({taggedIds.length} items)
              </button>
            </div>
          )}

          {tab === "dump" && (
            <div className="space-y-3">
              <div className="relative">
                <textarea
                  value={dumpText}
                  onChange={(e) => setDumpText(e.target.value)}
                  rows={3}
                  placeholder='Type or speak what is sitting around: "old Kindle, spare iPhone, mason jar, IKEA Skadis, bike"'
                  className="w-full rounded-xl bg-white border border-[#dcd6c9] p-3 text-xs text-[#1a1d21] focus:outline-none focus:border-[#d96b43] resize-none"
                />
                <button
                  type="button"
                  onClick={handleVoice}
                  title="Speak your drawer inventory"
                  className={`absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition ${
                    listening
                      ? "bg-[#dc2626] text-white"
                      : "bg-[#efeae0] text-[#4b473e] hover:bg-[#e2dbd0]"
                  }`}
                >
                  <Mic className="w-3 h-3" /> {listening ? "Listening..." : "Speak"}
                </button>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#8c8577] mb-1.5">
                  Matched Manufacturer Specs ({detectedFromDump.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {detectedFromDump.map((id) => {
                    const item = HOUSEHOLD_CATALOG.find((x) => x.id === id);
                    if (!item) return null;
                    return (
                      <span
                        key={id}
                        className="px-2.5 py-1 rounded-full bg-[#e6f3ec] text-[#1e5c41] text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> {item.shortName} ({item.widthMm}×{item.depthMm}mm)
                      </span>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={() => {
                  const merged = Array.from(new Set([...currentInventoryIds, ...detectedFromDump]));
                  onApplyInventory(
                    merged,
                    [],
                    `Added ${detectedFromDump.length} items from brain dump`
                  );
                  onClose();
                }}
                disabled={detectedFromDump.length === 0}
                className="w-full py-2.5 rounded-xl bg-[#d96b43] hover:bg-[#c25933] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Wand2 className="w-3.5 h-3.5" /> Unlock Builds For These {detectedFromDump.length} Items
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
