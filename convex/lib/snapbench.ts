import type { ItemShape } from "./inventory";

export type BrickType = "hug" | "stand" | "clamp" | "collar" | "hook" | "bridge";

export interface GhostItem {
  id: string;
  name: string;
  shape: ItemShape;
  widthMm: number;
  heightMm: number;
  depthMm: number;
  weightG: number;
  retailReplacedUsd: number;
  screenApp?: "eink" | "hub" | "webcam" | null;
}

export interface BrickMeta {
  type: BrickType;
  label: string;
  shortDesc: string;
  colorHex: string;
  gramsBase: number;
  role: "capture" | "anchor" | "reinforce";
}

export const BRICK_CATALOG: BrickMeta[] = [
  {
    type: "hug",
    label: "Hug",
    shortDesc: "Auto-fit U-cradle",
    colorHex: "#FF5A1F",
    gramsBase: 14,
    role: "capture",
  },
  {
    type: "stand",
    label: "Stand",
    shortDesc: "Angled desk foot",
    colorHex: "#F59E0B",
    gramsBase: 11,
    role: "anchor",
  },
  {
    type: "clamp",
    label: "Clamp",
    shortDesc: "Desk / rail C-clamp",
    colorHex: "#2563EB",
    gramsBase: 15,
    role: "anchor",
  },
  {
    type: "collar",
    label: "Collar",
    shortDesc: "Cylinder ring + cup",
    colorHex: "#10B981",
    gramsBase: 13,
    role: "capture",
  },
  {
    type: "hook",
    label: "Hook",
    shortDesc: "Skadis / wall hooks",
    colorHex: "#8B5CF6",
    gramsBase: 9,
    role: "anchor",
  },
  {
    type: "bridge",
    label: "Bridge",
    shortDesc: "Reinforcing spine",
    colorHex: "#374151",
    gramsBase: 6,
    role: "reinforce",
  },
];

export const STARTER_GHOSTS: GhostItem[] = [
  {
    id: "kindle",
    name: "Old Kindle Paperwhite",
    shape: "tablet_eink",
    widthMm: 116,
    heightMm: 167,
    depthMm: 8.2,
    weightG: 182,
    retailReplacedUsd: 249,
    screenApp: "eink",
  },
  {
    id: "iphone",
    name: "Spare iPhone 12",
    shape: "smartphone",
    widthMm: 71.5,
    heightMm: 146.7,
    depthMm: 7.4,
    weightG: 164,
    retailReplacedUsd: 199,
    screenApp: "webcam",
  },
  {
    id: "mason-jar",
    name: "Glass Mason Jar",
    shape: "mason_jar",
    widthMm: 80,
    heightMm: 132,
    depthMm: 80,
    weightG: 230,
    retailReplacedUsd: 34,
    screenApp: null,
  },
  {
    id: "ipad",
    name: "Old iPad Mini",
    shape: "tablet_large",
    widthMm: 134.8,
    heightMm: 203.2,
    depthMm: 6.1,
    weightG: 300,
    retailReplacedUsd: 229,
    screenApp: "hub",
  },
  {
    id: "speaker",
    name: "Spare Bluetooth Speaker",
    shape: "cylinder_speaker",
    widthMm: 178,
    heightMm: 68,
    depthMm: 68,
    weightG: 540,
    retailReplacedUsd: 59,
    screenApp: null,
  },
  {
    id: "usbc-hub",
    name: "Spare USB-C Hub",
    shape: "usb_hub",
    widthMm: 115,
    heightMm: 16,
    depthMm: 44,
    weightG: 110,
    retailReplacedUsd: 55,
    screenApp: null,
  },
];

export interface DailyChallenge {
  id: string;
  title: string;
  goalText: string;
  ghost: GhostItem;
  requiredAnchor: BrickType;
  maxGrams: number;
}

export const DAILY_RESCUE: DailyChallenge = {
  id: "daily-2026-12-28",
  title: "Daily Junk Rescue",
  goalText: "Mount an Old Kindle to a Desk Edge under 38g PLA",
  ghost: STARTER_GHOSTS[0],
  requiredAnchor: "clamp",
  maxGrams: 38,
};

export interface MultiplierBadge {
  label: string;
  mult: number;
}

export interface SnapBenchEval {
  passed: boolean;
  reason: string;
  fixBrick?: BrickType;
  fixLabel?: string;
  filamentGrams: number;
  filamentCostUsd: number;
  printTimeMin: number;
  moneySavedUsd: number;
  ewasteGrams: number;
  multipliers: MultiplierBadge[];
  finalScore: number;
  beatDaily: boolean;
}

export function inferGhostFromText(text: string): GhostItem {
  const raw = text.trim() || "Mystery Gadget";
  const lower = raw.toLowerCase();

  // Check explicit mm dimensions e.g. "120x80x30mm"
  const dim = lower.match(
    /(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)(?:\s*[x×]\s*(\d+(?:\.\d+)?))?\s*(mm|cm|in)?/i
  );

  let shape: ItemShape = "custom_box";
  let widthMm = 105;
  let heightMm = 140;
  let depthMm = 20;
  let weightG = 185;
  let retailReplacedUsd = 59;
  let screenApp: GhostItem["screenApp"] = null;

  if (/jar|bottle|sriracha|mug|cup|can|pringles|thermos|glass|vase/.test(lower)) {
    shape = "mason_jar";
    widthMm = 76;
    heightMm = 138;
    depthMm = 76;
    weightG = 220;
    retailReplacedUsd = 34;
  } else if (/kindle|kobo|ereader|e-reader|eink/.test(lower)) {
    shape = "tablet_eink";
    widthMm = 116;
    heightMm = 167;
    depthMm = 8.2;
    weightG = 182;
    retailReplacedUsd = 249;
    screenApp = "eink";
  } else if (/iphone|phone|pixel|android|galaxy|ipod/.test(lower)) {
    shape = "smartphone";
    widthMm = 72;
    heightMm = 147;
    depthMm = 7.8;
    weightG = 165;
    retailReplacedUsd = 199;
    screenApp = "webcam";
  } else if (/ipad|tablet|switch|ds|gameboy|steam deck/.test(lower)) {
    shape = "tablet_large";
    widthMm = 138;
    heightMm = 196;
    depthMm = 7.5;
    weightG = 295;
    retailReplacedUsd = 229;
    screenApp = "hub";
  } else if (/speaker|boombox|flashlight|tube|pump/.test(lower)) {
    shape = "cylinder_speaker";
    widthMm = 172;
    heightMm = 68;
    depthMm = 68;
    weightG = 460;
    retailReplacedUsd = 59;
  } else if (/puck|magsafe|watch|echo|homepod|mini|coaster/.test(lower)) {
    shape = "puck_charger";
    widthMm = 62;
    heightMm = 62;
    depthMm = 14;
    weightG = 85;
    retailReplacedUsd = 49;
  } else if (/gopro|camera|polaroid|lens|dashcam/.test(lower)) {
    shape = "action_cam";
    widthMm = 72;
    heightMm = 56;
    depthMm = 34;
    weightG = 155;
    retailReplacedUsd = 65;
  } else if (/hub|router|pi|raspberry|power bank|ssd|brick/.test(lower)) {
    shape = "usb_hub";
    widthMm = 115;
    heightMm = 20;
    depthMm = 48;
    weightG = 130;
    retailReplacedUsd = 55;
  }

  if (dim) {
    const scale = dim[4] === "in" ? 25.4 : dim[4] === "cm" ? 10 : 1;
    widthMm = Math.round(Math.min(205, Math.max(40, parseFloat(dim[1]) * scale)));
    heightMm = Math.round(Math.min(210, Math.max(24, parseFloat(dim[2]) * scale)));
    if (dim[3]) depthMm = Math.round(Math.min(100, Math.max(6, parseFloat(dim[3]) * scale)));
  }

  return {
    id: `ghost-${Date.now()}`,
    name: raw.charAt(0).toUpperCase() + raw.slice(1),
    shape,
    widthMm,
    heightMm,
    depthMm,
    weightG,
    retailReplacedUsd,
    screenApp,
  };
}

export function evaluateSnapBenchBuild(
  ghost: GhostItem,
  bricks: BrickType[],
  isDailyMode: boolean
): SnapBenchEval {
  const has = (b: BrickType) => bricks.includes(b);
  const isRound = ghost.shape === "mason_jar" || ghost.shape === "cylinder_speaker" || ghost.shape === "puck_charger";
  const hasCapture = has("hug") || has("collar");
  const hasAnchor = has("stand") || has("clamp") || has("hook");

  // Compute realistic PLA mass scaled to ghost size
  const sizeFactor = Math.max(0.75, Math.min(1.45, (ghost.widthMm + ghost.heightMm) / 260));
  const filamentGrams =
    Math.round(
      bricks.reduce((sum, b) => {
        const meta = BRICK_CATALOG.find((m) => m.type === b);
        return sum + (meta?.gramsBase ?? 10) * sizeFactor;
      }, 0) * 10
    ) / 10;
  const filamentCostUsd = Math.round(filamentGrams * 0.02 * 100) / 100;
  const printTimeMin = Math.max(12, Math.round(filamentGrams * 2.05));

  // Analytical stability & capture checks
  if (bricks.length === 0) {
    return {
      passed: false,
      reason: "Your workbench is empty — snap a brick onto the glowing slot!",
      fixBrick: isRound ? "collar" : "hug",
      fixLabel: isRound ? "Snap Collar" : "Snap Hug",
      filamentGrams: 0,
      filamentCostUsd: 0,
      printTimeMin: 0,
      moneySavedUsd: ghost.retailReplacedUsd,
      ewasteGrams: ghost.weightG,
      multipliers: [],
      finalScore: 0,
      beatDaily: false,
    };
  }

  if (!hasCapture) {
    return {
      passed: false,
      reason: `${ghost.name} slipped right off during the bump test — add a cradle!`,
      fixBrick: isRound ? "collar" : "hug",
      fixLabel: isRound ? "+ Add Collar" : "+ Add Hug",
      filamentGrams,
      filamentCostUsd,
      printTimeMin,
      moneySavedUsd: ghost.retailReplacedUsd,
      ewasteGrams: ghost.weightG,
      multipliers: [],
      finalScore: 0,
      beatDaily: false,
    };
  }

  if (!hasAnchor) {
    return {
      passed: false,
      reason: "It holds the item, but tips forward! Snap a Stand, Clamp, or Hook to anchor it.",
      fixBrick: "stand",
      fixLabel: "+ Add Stand",
      filamentGrams,
      filamentCostUsd,
      printTimeMin,
      moneySavedUsd: ghost.retailReplacedUsd,
      ewasteGrams: ghost.weightG,
      multipliers: [],
      finalScore: 0,
      beatDaily: false,
    };
  }

  // Heavy items (>350g) mounted to a Clamp or Hook benefit from a Bridge spine
  if (ghost.weightG > 350 && (has("clamp") || has("hook")) && !has("bridge")) {
    return {
      passed: false,
      reason: `${ghost.name} (${ghost.weightG}g) flexed the joint! Snap a Bridge spine to lock it solid.`,
      fixBrick: "bridge",
      fixLabel: "+ Add Bridge",
      filamentGrams,
      filamentCostUsd,
      printTimeMin,
      moneySavedUsd: ghost.retailReplacedUsd,
      ewasteGrams: ghost.weightG,
      multipliers: [],
      finalScore: 0,
      beatDaily: false,
    };
  }

  // PASSED — Balatro-style multiplier tally!
  const multipliers: MultiplierBadge[] = [
    { label: "Support-Free", mult: 1.5 },
    { label: "Zero Screws", mult: 1.2 },
  ];
  if (filamentGrams <= 40) {
    multipliers.push({ label: "Featherweight <40g", mult: 1.3 });
  }
  if (bricks.length === 2) {
    multipliers.push({ label: "Minimalist 2-Brick", mult: 1.25 });
  }

  const beatDaily =
    isDailyMode &&
    has(DAILY_RESCUE.requiredAnchor) &&
    filamentGrams <= DAILY_RESCUE.maxGrams;

  if (beatDaily) {
    multipliers.push({ label: "Daily Rescue!", mult: 2.0 });
  }

  const basePts = Math.round(ghost.retailReplacedUsd * 2 + ghost.weightG * 0.5);
  const totalMult = multipliers.reduce((acc, m) => acc * m.mult, 1);
  const finalScore = Math.round(basePts * totalMult);

  return {
    passed: true,
    reason: beatDaily
      ? `DAILY RESCUE CLEARED! Held rock-solid at ${filamentGrams}g PLA.`
      : `Held rock-solid! Ready to slice at ${filamentGrams}g PLA ($${filamentCostUsd.toFixed(2)}).`,
    filamentGrams,
    filamentCostUsd,
    printTimeMin,
    moneySavedUsd: ghost.retailReplacedUsd,
    ewasteGrams: ghost.weightG,
    multipliers,
    finalScore,
    beatDaily,
  };
}
