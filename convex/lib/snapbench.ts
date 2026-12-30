import type { ItemShape } from "./inventory";

export type BrickType = "hug" | "stand" | "clamp" | "collar" | "hook" | "bridge";

export interface ProceduralPart {
  kind: "box" | "cylinder" | "sphere" | "torus";
  w: number;
  h: number;
  d: number;
  x: number;
  y: number;
  z: number;
  rx?: number;
  ry?: number;
  rz?: number;
  color: string;
}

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
  customParts?: ProceduralPart[];
  ideaTagline?: string;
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

  if (/keyboard|keycap|mech|numpad|macropad|keeb/.test(lower)) {
    shape = "keyboard";
    const isPad = /numpad|macropad/.test(lower);
    widthMm = isPad ? 115 : 295;
    heightMm = isPad ? 132 : 112;
    depthMm = 28;
    weightG = isPad ? 220 : 620;
    retailReplacedUsd = 49;
  } else if (/headphone|headset|airpods max|earmuff|bose|sony xm/.test(lower)) {
    shape = "headphones";
    widthMm = 165;
    heightMm = 195;
    depthMm = 82;
    weightG = 260;
    retailReplacedUsd = 39;
  } else if (/controller|gamepad|xbox|playstation|dualsense|ps5|ps4|joycon/.test(lower)) {
    shape = "controller";
    widthMm = 156;
    heightMm = 105;
    depthMm = 58;
    weightG = 280;
    retailReplacedUsd = 35;
  } else if (/mouse|trackpad|trackball/.test(lower)) {
    shape = "mouse";
    widthMm = 66;
    heightMm = 118;
    depthMm = 38;
    weightG = 95;
    retailReplacedUsd = 29;
  } else if (/laptop|macbook|chromebook|thinkpad/.test(lower)) {
    shape = "laptop";
    widthMm = 304;
    heightMm = 212;
    depthMm = 16;
    weightG = 1240;
    retailReplacedUsd = 59;
  } else if (/remote|roku|firestick|apple tv/.test(lower)) {
    shape = "remote";
    widthMm = 42;
    heightMm = 155;
    depthMm = 18;
    weightG = 75;
    retailReplacedUsd = 22;
  } else if (/book|vinyl|record|cookbook|magazine|journal|diary/.test(lower)) {
    shape = "book";
    widthMm = 155;
    heightMm = 228;
    depthMm = 26;
    weightG = 420;
    retailReplacedUsd = 29;
  } else if (/hair ?dryer|blow ?dryer|dyson|drill|glue ?gun/.test(lower)) {
    shape = "custom_box";
    widthMm = 110;
    heightMm = 215;
    depthMm = 82;
    weightG = 520;
    retailReplacedUsd = 42;
  } else if (/toothbrush|razor|shaver|pen|pencil|marker|stylus|brush|comb|screwdriver|flashlight|torch/.test(lower)) {
    shape = "mason_jar";
    widthMm = 38;
    heightMm = 175;
    depthMm = 38;
    weightG = 110;
    retailReplacedUsd = 24;
  } else if (/watch|smartwatch|apple watch|garmin|fitbit|ring|airpods|earbuds/.test(lower)) {
    shape = "puck_charger";
    widthMm = 54;
    heightMm = 54;
    depthMm = 18;
    weightG = 65;
    retailReplacedUsd = 39;
  } else if (/glasses|sunglasses|eyewear|goggles|vr|quest/.test(lower)) {
    shape = "custom_box";
    widthMm = 152;
    heightMm = 56;
    depthMm = 68;
    weightG = 85;
    retailReplacedUsd = 28;
  } else if (/umbrella|bat|racket|tripod|broom|mop|guitar|ukulele/.test(lower)) {
    shape = "mason_jar";
    widthMm = 62;
    heightMm = 220;
    depthMm = 62;
    weightG = 380;
    retailReplacedUsd = 35;
  } else if (/wallet|card|passport|keys|keychain|airtag|badge/.test(lower)) {
    shape = "custom_box";
    widthMm = 108;
    heightMm = 82;
    depthMm = 18;
    weightG = 95;
    retailReplacedUsd = 29;
  } else if (/jar|bottle|sriracha|mug|cup|can|pringles|thermos|tumbler|stanley|hydroflask|glass|vase|spray|soap|shampoo|lotion|spice|plant|pot/.test(lower)) {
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
    widthMm = Math.round(Math.min(340, Math.max(40, parseFloat(dim[1]) * scale)));
    heightMm = Math.round(Math.min(260, Math.max(24, parseFloat(dim[2]) * scale)));
    if (dim[3]) depthMm = Math.round(Math.min(110, Math.max(6, parseFloat(dim[3]) * scale)));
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

export const PLA_COLORS = [
  { name: "Terracotta", hex: "#FF5A1F" },
  { name: "Cobalt", hex: "#2563EB" },
  { name: "Sage", hex: "#2F7D5C" },
  { name: "Charcoal", hex: "#262A30" },
  { name: "Amber", hex: "#D97706" },
  { name: "Violet", hex: "#7C3AED" },
] as const;

export interface SnapBenchState {
  ghost: GhostItem;
  bricks: BrickType[];
  plaColor: string;
  wallMm: number;
}

export interface RedesignResult {
  mode: "gemini" | "cloudflare" | "openai" | "openrouter" | "local_planner";
  model: string;
  rounds: number;
  summary: string;
  nextState: SnapBenchState;
  verified: boolean;
}

export function evaluateSnapBenchBuild(
  ghost: GhostItem,
  bricks: BrickType[],
  isDailyMode: boolean,
  wallMm = 3.2
): SnapBenchEval {
  const has = (b: BrickType) => bricks.includes(b);
  const isRound = ghost.shape === "mason_jar" || ghost.shape === "cylinder_speaker" || ghost.shape === "puck_charger";
  const hasCapture = has("hug") || has("collar");
  const hasAnchor = has("stand") || has("clamp") || has("hook");

  // Compute realistic PLA mass scaled to ghost size and wall thickness
  const sizeFactor = Math.max(0.75, Math.min(1.45, (ghost.widthMm + ghost.heightMm) / 260));
  const wallFactor = Math.max(0.68, Math.min(1.55, wallMm / 3.2));
  const filamentGrams =
    Math.round(
      bricks.reduce((sum, b) => {
        const meta = BRICK_CATALOG.find((m) => m.type === b);
        return sum + (meta?.gramsBase ?? 10) * sizeFactor * wallFactor;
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

/**
 * Deterministic zero-key redesign planner (also used as verifier & fallback when no cloud LLM key is set).
 * Applies natural-language mutations to bricks, wall thickness, PLA color, or ghost dimensions,
 * then runs evaluateSnapBenchBuild to guarantee the redesigned part passes physics/stability checks.
 */
export function planDeterministicRedesign(
  current: SnapBenchState,
  instruction: string
): RedesignResult {
  const raw = instruction.trim();
  const lower = raw.toLowerCase();
  const nextGhost: GhostItem = { ...current.ghost };
  let nextBricks: BrickType[] = [...current.bricks];
  let nextColor = current.plaColor;
  let nextWall = current.wallMm;
  const notes: string[] = [];

  const isRound =
    nextGhost.shape === "mason_jar" ||
    nextGhost.shape === "cylinder_speaker" ||
    nextGhost.shape === "puck_charger";

  // 1. Explicit color changes
  const colorMap: Array<[RegExp, string, string]> = [
    [/\b(cobalt|blue|navy)\b/, "#2563EB", "Cobalt"],
    [/\b(sage|green|mint|emerald|olive)\b/, "#2F7D5C", "Sage"],
    [/\b(charcoal|black|dark|matte|slate|gray|grey)\b/, "#262A30", "Charcoal"],
    [/\b(amber|yellow|gold|mustard)\b/, "#D97706", "Amber"],
    [/\b(violet|purple|lavender)\b/, "#7C3AED", "Violet"],
    [/\b(orange|terracotta|red|coral)\b/, "#FF5A1F", "Terracotta"],
  ];
  for (const [re, hex, label] of colorMap) {
    if (re.test(lower)) {
      nextColor = hex;
      notes.push(`PLA color → ${label}`);
      break;
    }
  }

  // 2. Explicit dimension resize (e.g., "140x90x15mm" or "make it 130mm wide")
  const dimTriple = lower.match(
    /(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)(?:\s*[x×]\s*(\d+(?:\.\d+)?))?\s*(mm|cm|in)?/i
  );
  if (dimTriple) {
    const scale = dimTriple[4] === "in" ? 25.4 : dimTriple[4] === "cm" ? 10 : 1;
    nextGhost.widthMm = Math.round(Math.min(205, Math.max(40, parseFloat(dimTriple[1]) * scale)));
    nextGhost.heightMm = Math.round(Math.min(210, Math.max(24, parseFloat(dimTriple[2]) * scale)));
    if (dimTriple[3]) {
      nextGhost.depthMm = Math.round(Math.min(100, Math.max(6, parseFloat(dimTriple[3]) * scale)));
    }
    notes.push(`Resized to ${nextGhost.widthMm}×${nextGhost.heightMm}×${nextGhost.depthMm}mm`);
  } else {
    const wideMatch = lower.match(/(\d+(?:\.\d+)?)\s*mm\s*(wide|width)/);
    const tallMatch = lower.match(/(\d+(?:\.\d+)?)\s*mm\s*(tall|height)/);
    const wallMatch = lower.match(/(\d+(?:\.\d+)?)\s*mm\s*(wall|thick)/);
    if (wideMatch) {
      nextGhost.widthMm = Math.round(Math.min(205, Math.max(40, parseFloat(wideMatch[1]))));
      notes.push(`Width → ${nextGhost.widthMm}mm`);
    } else if (/\b(wider|bigger|larger)\b/.test(lower)) {
      nextGhost.widthMm = Math.min(205, Math.round(nextGhost.widthMm * 1.15));
      notes.push(`Widened to ${nextGhost.widthMm}mm`);
    } else if (/\b(narrower|smaller|compact|slim)\b/.test(lower)) {
      nextGhost.widthMm = Math.max(45, Math.round(nextGhost.widthMm * 0.88));
      notes.push(`Slimmed to ${nextGhost.widthMm}mm`);
    }
    if (tallMatch) {
      nextGhost.heightMm = Math.round(Math.min(210, Math.max(24, parseFloat(tallMatch[1]))));
      notes.push(`Height → ${nextGhost.heightMm}mm`);
    }
    if (wallMatch) {
      nextWall = Math.round(Math.min(5.0, Math.max(2.2, parseFloat(wallMatch[1]))) * 10) / 10;
      notes.push(`Wall thickness → ${nextWall}mm`);
    }
  }

  // 3. Mount / anchor style redesign
  const setAnchor = (anchor: BrickType, label: string) => {
    nextBricks = nextBricks.filter((b) => b !== "stand" && b !== "clamp" && b !== "hook");
    nextBricks.push(anchor);
    notes.push(`Anchor → ${label}`);
  };
  if (/\b(wall|skadis|pegboard|hook|hang|hanging|kitchen)\b/.test(lower)) {
    setAnchor("hook", "Wall Hook");
  } else if (/\b(clamp|desk edge|edge|bike|rail|handlebar|clip|monitor)\b/.test(lower)) {
    setAnchor("clamp", "Desk/Rail Clamp");
  } else if (/\b(stand|table|tabletop|desk stand|foot|nightstand|upright)\b/.test(lower)) {
    setAnchor("stand", "Angled Stand");
  }

  // Capture brick switch
  if (/\b(collar|ring|cup|cylinder)\b/.test(lower)) {
    nextBricks = nextBricks.filter((b) => b !== "hug" && b !== "collar");
    nextBricks.unshift("collar");
    notes.push("Capture → Collar");
  } else if (/\b(hug|cradle|u-cradle)\b/.test(lower)) {
    nextBricks = nextBricks.filter((b) => b !== "hug" && b !== "collar");
    nextBricks.unshift("hug");
    notes.push("Capture → Hug cradle");
  }

  // 4. Weight / strength / minimalist redesign
  const gramLimitMatch = lower.match(/(?:under|below|less than|<)\s*(\d+)\s*g/);
  const targetGrams = gramLimitMatch ? parseInt(gramLimitMatch[1], 10) : null;

  if (/\b(stronger|heavier|heavy|sturdier|reinforce|reinforced|bridge|spine|solid|thick)\b/.test(lower)) {
    nextWall = Math.max(nextWall, 4.2);
    if (!nextBricks.includes("bridge")) nextBricks.push("bridge");
    notes.push(`Reinforced (${nextWall}mm walls + Bridge spine)`);
  } else if (/\b(lighter|lightweight|minimal|featherweight|less filament|cheaper|faster|thin)\b/.test(lower) || targetGrams !== null) {
    nextWall = 2.4;
    nextBricks = nextBricks.filter((b) => b !== "bridge");
    if (!nextBricks.includes("hook") && !nextBricks.includes("stand") && nextBricks.includes("clamp")) {
      // Switch heavy clamp to lighter stand if weight budget is tight
      const checkNow = evaluateSnapBenchBuild(nextGhost, nextBricks, false, nextWall);
      if (targetGrams && checkNow.filamentGrams > targetGrams) {
        setAnchor("stand", "Lighter Stand");
      }
    }
    notes.push(`Lightened (${nextWall}mm walls)`);
  }

  // 5. Verify with physics/stability engine and auto-repair if unstable!
  let check = evaluateSnapBenchBuild(nextGhost, nextBricks, false, nextWall);
  let rounds = 1;
  while (!check.passed && check.fixBrick && rounds < 3) {
    if (!nextBricks.includes(check.fixBrick)) {
      nextBricks.push(check.fixBrick);
      notes.push(`Auto-added ${check.fixBrick} for stability`);
    } else if (!nextBricks.includes(isRound ? "collar" : "hug")) {
      nextBricks.unshift(isRound ? "collar" : "hug");
    }
    check = evaluateSnapBenchBuild(nextGhost, nextBricks, false, nextWall);
    rounds++;
  }

  // Deduplicate bricks preserving order
  nextBricks = Array.from(new Set(nextBricks));

  if (notes.length === 0) {
    // General creative redesign tweak if prompt was abstract (e.g. "redesign it" / "try another style")
    const altAnchor: BrickType = nextBricks.includes("clamp")
      ? "hook"
      : nextBricks.includes("hook")
      ? "stand"
      : "clamp";
    setAnchor(altAnchor, altAnchor === "hook" ? "Wall Hook" : altAnchor === "stand" ? "Angled Stand" : "Desk Clamp");
    const nextColorObj = PLA_COLORS[(PLA_COLORS.findIndex((c) => c.hex === nextColor) + 1) % PLA_COLORS.length];
    nextColor = nextColorObj.hex;
    notes.push(`Fresh variant in ${nextColorObj.name}`);
    check = evaluateSnapBenchBuild(nextGhost, nextBricks, false, nextWall);
  }

  return {
    mode: "local_planner",
    model: "Spares Physics Verifier (0-key)",
    rounds,
    summary: `${notes.join(" · ")} (${check.filamentGrams}g PLA · ${check.passed ? "Verified solid" : "Needs fix"})`,
    nextState: {
      ghost: nextGhost,
      bricks: nextBricks,
      plaColor: nextColor,
      wallMm: nextWall,
    },
    verified: check.passed,
  };
}
