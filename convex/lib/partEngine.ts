import type { HouseholdItem } from "./inventory";

export type ConnectorStyle =
  | "desk_stand_clamp"
  | "monitor_clip"
  | "skadis_hook_dock"
  | "under_desk_rail"
  | "bar_saddle_clamp";

export interface PartParams {
  clearanceMm: number; // fit tolerance (0.1 - 1.2 mm)
  wallMm: number; // structural wall thickness (1.6 - 5.0 mm)
  surfaceThicknessMm: number; // desk thickness, bezel depth, or bar diameter
  tiltDeg: number; // viewing angle (0 - 30 deg)
  cableSlot: boolean; // charging cable relief cutout
  filamentColor: string; // visual PLA color hex
  embossText?: string; // optional personalized 3D-printed stamp label
}

export interface PrintIssue {
  id: string;
  severity: "error" | "warning";
  title: string;
  detail: string;
}

export interface PrintReport {
  printable: boolean;
  issues: PrintIssue[];
  partWidthMm: number;
  partHeightMm: number;
  partDepthMm: number;
  filamentGrams: number;
  filamentCostUsd: number;
  printTimeMin: number;
  needsSupports: boolean;
}

export interface UpcycleBuildOption {
  id: string;
  title: string;
  tagline: string;
  oldItemId: string;
  mountItemId: string;
  connectorStyle: ConnectorStyle;
  replacesProduct: string;
  moneySavedUsd: number;
  extraPurchaseUsd: number;
  extraPurchaseNote: string;
  co2SavedKg: number;
  ewasteGrams: number;
  defaultParams: PartParams;
  revivalSteps: string[];
  hasEinkDashboard?: boolean;
  hasHomeHub?: boolean;
  hasWebcamGuide?: boolean;
}

export function generateBuildOptions(
  inventoryIds: string[],
  customItems: HouseholdItem[] = []
): UpcycleBuildOption[] {
  const has = (id: string) => inventoryIds.includes(id);
  const options: UpcycleBuildOption[] = [];

  if (has("kindle-paperwhite") && has("desk-edge")) {
    options.push({
      id: "kindle-desk-eink",
      title: "Zero-Glare E-Ink Desk Dashboard",
      tagline: "Turn your old Kindle into a live weather, calendar & focus display clamped to your desk.",
      oldItemId: "kindle-paperwhite",
      mountItemId: "desk-edge",
      connectorStyle: "desk_stand_clamp",
      replacesProduct: "TRMNL / E-Ink Desk Display ($249)",
      moneySavedUsd: 249,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases",
      co2SavedKg: 1.4,
      ewasteGrams: 182,
      defaultParams: {
        clearanceMm: 0.35,
        wallMm: 3.2,
        surfaceThicknessMm: 28,
        tiltDeg: 14,
        cableSlot: true,
        filamentColor: "#d96b43",
      },
      revivalSteps: [
        "Export the 1:1 mm .STL desk clamp and slice in PLA (20% gyroid infill, 0 supports).",
        "Slide your Kindle into the full-width cradle and route your USB cable through the bottom relief slot.",
        "Open your live ?eink= dashboard URL in the Kindle browser for an always-on desk display.",
      ],
      hasEinkDashboard: true,
    });
  }

  if (has("old-iphone") && has("monitor-bezel")) {
    options.push({
      id: "iphone-monitor-webcam",
      title: "4K Studio Continuity Webcam Rig",
      tagline: "Clip your spare iPhone onto your monitor bezel instead of buying a $199 webcam.",
      oldItemId: "old-iphone",
      mountItemId: "monitor-bezel",
      connectorStyle: "monitor_clip",
      replacesProduct: "4K Studio Webcam ($199)",
      moneySavedUsd: 199,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases · 14g PLA (~$0.28)",
      co2SavedKg: 1.1,
      ewasteGrams: 164,
      defaultParams: {
        clearanceMm: 0.35,
        wallMm: 3.0,
        surfaceThicknessMm: 18,
        tiltDeg: 6,
        cableSlot: true,
        filamentColor: "#3b6fd8",
      },
      revivalSteps: [
        "Print the bezel-hook cradle on its side for maximum layer strength (~31 min).",
        "Hook over your monitor top bezel and drop the iPhone in with the rear camera facing you.",
        "Enable Continuity Camera (macOS) or Camo/DroidCam for instant 4K portrait-lit video calls.",
      ],
      hasWebcamGuide: true,
    });
  }

  if (has("mason-jar") && has("skadis-pegboard")) {
    options.push({
      id: "jar-skadis-planter",
      title: "Hanging Herb Planter / Tool Caddy",
      tagline: "Reuse a kitchen glass jar as a modular wall organizer or desk herb pot on IKEA Skadis.",
      oldItemId: "mason-jar",
      mountItemId: "skadis-pegboard",
      connectorStyle: "skadis_hook_dock",
      replacesProduct: "Modular Wall Planter Set ($34)",
      moneySavedUsd: 34,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases · 21g PLA (~$0.42)",
      co2SavedKg: 0.4,
      ewasteGrams: 230,
      defaultParams: {
        clearanceMm: 0.45,
        wallMm: 3.4,
        surfaceThicknessMm: 5,
        tiltDeg: 0,
        cableSlot: false,
        filamentColor: "#3d8b6c",
      },
      revivalSteps: [
        "Export the collar + bottom catch cup .STL with dual 40mm Skadis hooks (0 supports).",
        "Snap both L-hooks into adjacent IKEA Skadis slots.",
        "Drop your glass mason jar onto the bottom support cup — ideal for herbs, pens, or tools.",
      ],
    });
  }

  if (has("usbc-hub") && has("desk-edge")) {
    options.push({
      id: "hub-under-desk",
      title: "Zero-Clutter Under-Desk Hub Dock",
      tagline: "Hide your spare USB-C hub cleanly beneath your desk edge with a slide-in C-clamp.",
      oldItemId: "usbc-hub",
      mountItemId: "desk-edge",
      connectorStyle: "under_desk_rail",
      replacesProduct: "Under-Desk Thunderbolt Dock ($55)",
      moneySavedUsd: 55,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases · 22g PLA (~$0.44)",
      co2SavedKg: 0.5,
      ewasteGrams: 110,
      defaultParams: {
        clearanceMm: 0.35,
        wallMm: 3.2,
        surfaceThicknessMm: 28,
        tiltDeg: 0,
        cableSlot: true,
        filamentColor: "#4f5d75",
      },
      revivalSteps: [
        "Print the under-desk C-clamp sleeve on its side so the clamp jaws are strongest (~48 min).",
        "Slide onto your desk edge — no screws or adhesive tape needed.",
        "Slide your USB-C hub into the ventilated tray with all ports facing forward.",
      ],
    });
  }

  if (has("kindle-paperwhite") && has("skadis-pegboard")) {
    options.push({
      id: "kindle-skadis-wall",
      title: "Wall-Mounted E-Ink Calendar & Kitchen List",
      tagline: "Hang your old Kindle on an IKEA Skadis pegboard as a family grocery & calendar screen.",
      oldItemId: "kindle-paperwhite",
      mountItemId: "skadis-pegboard",
      connectorStyle: "skadis_hook_dock",
      replacesProduct: "Skylight Wall Calendar ($179)",
      moneySavedUsd: 179,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases · 18g PLA (~$0.36)",
      co2SavedKg: 1.4,
      ewasteGrams: 182,
      defaultParams: {
        clearanceMm: 0.35,
        wallMm: 3.0,
        surfaceThicknessMm: 5,
        tiltDeg: 0,
        cableSlot: true,
        filamentColor: "#d96b43",
      },
      revivalSteps: [
        "Print the Skadis E-Ink dock flat on its back (~39 min, no supports).",
        "Hook onto your pegboard near a wall outlet.",
        "Load the built-in E-Ink Dashboard URL to turn your pegboard into a silent wall display.",
      ],
      hasEinkDashboard: true,
    });
  }

  if (has("old-ipad-mini") && has("skadis-pegboard")) {
    options.push({
      id: "ipad-skadis-hub",
      title: "Smart Home & Recipe Wall Control Hub",
      tagline: "Mount an old iPad Mini onto IKEA Skadis for Home Assistant, Spotify, or kitchen recipes.",
      oldItemId: "old-ipad-mini",
      mountItemId: "skadis-pegboard",
      connectorStyle: "skadis_hook_dock",
      replacesProduct: "Wall Smart Display ($229)",
      moneySavedUsd: 229,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases · 26g PLA (~$0.52)",
      co2SavedKg: 2.3,
      ewasteGrams: 300,
      defaultParams: {
        clearanceMm: 0.4,
        wallMm: 3.4,
        surfaceThicknessMm: 5,
        tiltDeg: 0,
        cableSlot: true,
        filamentColor: "#3d8b6c",
      },
      revivalSteps: [
        "Export the reinforced dual-hook tablet cradle .STL (~0.2mm layers, 0 supports).",
        "Snap onto IKEA Skadis and run a charging cable through the bottom relief slot.",
        "Open the built-in Home & Kitchen Hub (?hub) for live clock, weather, timer & synced list.",
      ],
      hasHomeHub: true,
    });
  }

  if (has("bt-speaker") && has("bike-handlebar")) {
    options.push({
      id: "speaker-bike-mount",
      title: "Clip-On Bike / Patio Rail Boombox",
      tagline: "Strap your spare Bluetooth speaker to a bike handlebar or balcony rail.",
      oldItemId: "bt-speaker",
      mountItemId: "bike-handlebar",
      connectorStyle: "bar_saddle_clamp",
      replacesProduct: "Handlebar Bike Speaker ($59)",
      moneySavedUsd: 59,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases · 28g PLA/PETG (~$0.56)",
      co2SavedKg: 0.9,
      ewasteGrams: 540,
      defaultParams: {
        clearanceMm: 0.4,
        wallMm: 3.6,
        surfaceThicknessMm: 31.8,
        tiltDeg: 10,
        cableSlot: false,
        filamentColor: "#d96b43",
      },
      revivalSteps: [
        "Print the dual-saddle rail clamp (~60 min, PETG recommended for outdoor rides).",
        "Snap around your 31.8mm handlebar and seat the cylinder speaker into the upper cradle.",
        "Optional: loop a spare hair tie or rubber band over the nubs for rough trails.",
      ],
    });
  }

  if (has("magsafe-puck") && has("monitor-bezel")) {
    options.push({
      id: "magsafe-monitor-dock",
      title: "Floating Monitor-Side MagSafe Charger",
      tagline: "Turn a spare charging puck into a floating Standby-mode phone dock beside your screen.",
      oldItemId: "magsafe-puck",
      mountItemId: "monitor-bezel",
      connectorStyle: "monitor_clip",
      replacesProduct: "StandBy MagSafe Arm ($65)",
      moneySavedUsd: 65,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases · 12g PLA (~$0.24)",
      co2SavedKg: 0.3,
      ewasteGrams: 42,
      defaultParams: {
        clearanceMm: 0.25,
        wallMm: 2.8,
        surfaceThicknessMm: 18,
        tiltDeg: 10,
        cableSlot: true,
        filamentColor: "#3b6fd8",
      },
      revivalSteps: [
        "Print the recessed friction-fit puck ring (~26 min, 0 supports).",
        "Press your MagSafe puck into the 56mm pocket and route the cord down the rear channel.",
        "Clip onto your monitor bezel — iPhone snaps on magnetically for Standby clock mode.",
      ],
    });
  }

  if (has("old-gopro") && has("bike-handlebar")) {
    options.push({
      id: "gopro-bar-mount",
      title: "Quick-Clip Handlebar / Desk Boom Mount",
      tagline: "Revive an old action camera as a bike dashcam or overhead desk top-down camera.",
      oldItemId: "old-gopro",
      mountItemId: "bike-handlebar",
      connectorStyle: "bar_saddle_clamp",
      replacesProduct: "Action Bar Clamp Kit ($48)",
      moneySavedUsd: 48,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases · 16g PLA (~$0.32)",
      co2SavedKg: 0.8,
      ewasteGrams: 154,
      defaultParams: {
        clearanceMm: 0.35,
        wallMm: 3.2,
        surfaceThicknessMm: 31.8,
        tiltDeg: 0,
        cableSlot: true,
        filamentColor: "#d96b43",
      },
      revivalSteps: [
        "Print the bar-clamp cradle (~36 min, 35% infill for zero vibration).",
        "Snap onto your handlebar or desk lamp arm and slide the GoPro into the protective frame.",
        "Plug in USB power via the side window for continuous dashcam or desk recording.",
      ],
    });
  }

  if (has("old-switch") && has("desk-edge")) {
    options.push({
      id: "switch-desk-dock",
      title: "Angled Desk-Edge Handheld Dock",
      tagline: "Clamp an idle Switch to your desk edge with open USB-C charging and airflow.",
      oldItemId: "old-switch",
      mountItemId: "desk-edge",
      connectorStyle: "desk_stand_clamp",
      replacesProduct: "Adjustable Handheld Dock ($69)",
      moneySavedUsd: 69,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases",
      co2SavedKg: 1.9,
      ewasteGrams: 297,
      defaultParams: {
        clearanceMm: 0.4,
        wallMm: 3.4,
        surfaceThicknessMm: 28,
        tiltDeg: 14,
        cableSlot: true,
        filamentColor: "#3b6fd8",
      },
      revivalSteps: [
        "Export the full-width handheld desk clamp .STL (0 supports, 25% gyroid infill).",
        "Slide your Switch into the soft-clearance cradle and plug USB-C through the bottom slot.",
        "Use as a clean desk-edge gaming display or bedside clock without buying a third-party dock.",
      ],
    });
  }

  if (has("mini-speaker") && has("skadis-pegboard")) {
    options.push({
      id: "mini-skadis-shelf",
      title: "Floating Skadis Smart Speaker Mount",
      tagline: "Lift your spare Echo Dot or HomePod Mini off the counter onto your IKEA Skadis wall.",
      oldItemId: "mini-speaker",
      mountItemId: "skadis-pegboard",
      connectorStyle: "skadis_hook_dock",
      replacesProduct: "Wall Speaker Bracket ($35)",
      moneySavedUsd: 35,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases",
      co2SavedKg: 0.7,
      ewasteGrams: 300,
      defaultParams: {
        clearanceMm: 0.4,
        wallMm: 3.2,
        surfaceThicknessMm: 5,
        tiltDeg: 0,
        cableSlot: true,
        filamentColor: "#3d8b6c",
      },
      revivalSteps: [
        "Export the dual-hook Skadis cradle .STL (40mm pitch, prints flat with 0 supports).",
        "Snap both L-hooks into your Skadis pegboard.",
        "Seat your mini speaker inside and route the power cord cleanly behind the board.",
      ],
    });
  }

  if (has("power-bank") && has("bike-handlebar")) {
    options.push({
      id: "powerbank-bike-clip",
      title: "Clip-On Bike / Rail Battery Pack",
      tagline: "Mount a spare 10,000mAh power bank to your bike handlebar to power lights or GPS.",
      oldItemId: "power-bank",
      mountItemId: "bike-handlebar",
      connectorStyle: "bar_saddle_clamp",
      replacesProduct: "Bike Frame Battery Cage ($42)",
      moneySavedUsd: 42,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases",
      co2SavedKg: 0.6,
      ewasteGrams: 212,
      defaultParams: {
        clearanceMm: 0.4,
        wallMm: 3.4,
        surfaceThicknessMm: 31.8,
        tiltDeg: 0,
        cableSlot: true,
        filamentColor: "#30353d",
      },
      revivalSteps: [
        "Export the handlebar battery cradle .STL (PETG recommended for outdoor rides).",
        "Snap around your 31.8mm handlebar and slide your power bank into the retention cheeks.",
        "Plug in your phone or bike light directly from the exposed side USB port.",
      ],
    });
  }

  if (has("earbuds-case") && has("monitor-bezel")) {
    options.push({
      id: "earbuds-monitor-cradle",
      title: "Monitor-Edge Earbuds Charging Dock",
      tagline: "Keep your AirPods or earbuds clipped right beside your screen so they never vanish.",
      oldItemId: "earbuds-case",
      mountItemId: "monitor-bezel",
      connectorStyle: "monitor_clip",
      replacesProduct: "Desk Earbud Stand ($29)",
      moneySavedUsd: 29,
      extraPurchaseUsd: 0,
      extraPurchaseNote: "$0 new purchases",
      co2SavedKg: 0.2,
      ewasteGrams: 50,
      defaultParams: {
        clearanceMm: 0.3,
        wallMm: 2.8,
        surfaceThicknessMm: 18,
        tiltDeg: 6,
        cableSlot: true,
        filamentColor: "#d96b43",
      },
      revivalSteps: [
        "Export the compact monitor-bezel cradle .STL (prints fast in PLA with 0 supports).",
        "Hook over your monitor top or side bezel.",
        "Drop your earbuds case in and thread your charging cable through the bottom slot.",
      ],
    });
  }

  // Dynamic universal builder for any custom / Firecrawl-imported old item!
  const mountId =
    inventoryIds.find((id) =>
      ["desk-edge", "monitor-bezel", "skadis-pegboard", "bike-handlebar"].includes(id)
    ) ?? "desk-edge";

  for (const custom of customItems) {
    if (custom.role === "old_item" && has(custom.id)) {
      const style: ConnectorStyle =
        mountId === "skadis-pegboard"
          ? "skadis_hook_dock"
          : mountId === "monitor-bezel"
          ? "monitor_clip"
          : mountId === "bike-handlebar"
          ? "bar_saddle_clamp"
          : "desk_stand_clamp";

      options.unshift({
        id: `custom-${custom.id}-${mountId}`,
        title: `Custom ${custom.shortName} Mount`,
        tagline: `Parametric 3D-printable cradle connecting your ${custom.name} (${custom.widthMm}×${custom.heightMm}×${custom.depthMm}mm) with $0 extra hardware.`,
        oldItemId: custom.id,
        mountItemId: mountId,
        connectorStyle: style,
        replacesProduct: "Custom Commercial Mount ($45)",
        moneySavedUsd: 45,
        extraPurchaseUsd: 0,
        extraPurchaseNote: "$0 new purchases · Custom PLA bracket",
        co2SavedKg: Math.max(0.4, custom.co2SavedKg),
        ewasteGrams: Math.max(80, custom.ewasteGrams),
        defaultParams: {
          clearanceMm: 0.35,
          wallMm: 3.2,
          surfaceThicknessMm: mountId === "skadis-pegboard" ? 5 : mountId === "monitor-bezel" ? 18 : 28,
          tiltDeg: 10,
          cableSlot: custom.portLocation !== "none",
          filamentColor: "#d96b43",
        },
        revivalSteps: [
          `Generated exact cradle pocket (${(custom.widthMm + 0.7).toFixed(1)}mm × ${(custom.depthMm + 0.7).toFixed(1)}mm) from extracted specs.`,
          "Export the ready-to-slice .STL and print in PLA (20% gyroid infill, 0 supports).",
          "Snap your item into the custom bracket and clamp onto your household surface.",
        ],
      });
    }
  }

  // Sort by lowest extra purchase, then highest money saved
  return options.sort(
    (a, b) =>
      a.extraPurchaseUsd - b.extraPurchaseUsd ||
      b.moneySavedUsd - a.moneySavedUsd
  );
}

export function evaluateConnectorPrint(
  oldItem: HouseholdItem,
  params: PartParams,
  style: ConnectorStyle
): PrintReport {
  const issues: PrintIssue[] = [];

  if (params.wallMm < 2.2) {
    issues.push({
      id: "thin-wall",
      severity: "error",
      title: `Wall thickness (${params.wallMm.toFixed(1)}mm) is too brittle`,
      detail: `Holding ${oldItem.weightG}g requires at least 2.4mm PLA walls so the clamp jaws don't snap.`,
    });
  }

  if (params.clearanceMm < 0.2) {
    issues.push({
      id: "tight-tolerance",
      severity: "error",
      title: `Fit clearance (${params.clearanceMm.toFixed(2)}mm) is too tight for FDM`,
      detail: "Standard 0.4mm nozzles need >= 0.25mm clearance so your item slides in cleanly without sanding.",
    });
  }

  if (oldItem.portLocation && oldItem.portLocation !== "none" && !params.cableSlot) {
    issues.push({
      id: "cable-blocked",
      severity: "warning",
      title: "Charging port is covered",
      detail: `${oldItem.shortName} has a ${oldItem.portLocation} power port — toggle Cable Relief Slot ON so it stays powered.`,
    });
  }

  if (params.tiltDeg > 28) {
    issues.push({
      id: "steep-overhang",
      severity: "error",
      title: `Tilt angle (${params.tiltDeg}°) exceeds support-free overhang`,
      detail: "Keep tilt <= 25° so the bracket prints cleanly with zero wasted support material.",
    });
  }

  const partWidthMm = Math.min(
    oldItem.widthMm + params.clearanceMm * 2 + params.wallMm * 2,
    218
  );
  const partHeightMm = Math.min(
    Math.max(oldItem.heightMm * 0.42, 44) + params.surfaceThicknessMm + params.wallMm * 2,
    200
  );
  const partDepthMm = Math.min(
    oldItem.depthMm + params.surfaceThicknessMm + params.wallMm * 4 + 18,
    180
  );

  if (partWidthMm > 215 || partHeightMm > 215 || partDepthMm > 215) {
    issues.push({
      id: "bed-limit",
      severity: "error",
      title: "Exceeds standard 220mm print bed",
      detail: "Reduce wall thickness or surface clamp depth to fit Bambu A1 Mini / Ender 3 beds.",
    });
  }

  // Approximate realistic PLA volume (cm^3) for a shelled cradle + clamp
  const shellAreaCm2 =
    ((partWidthMm * partHeightMm + partWidthMm * partDepthMm * 1.4) / 100) * 0.52;
  const volumeCm3 = shellAreaCm2 * (params.wallMm / 10) * (style === "skadis_hook_dock" ? 0.85 : 1.0);
  const filamentGrams = Math.max(9, Math.round(volumeCm3 * 1.24 * 10) / 10);
  const filamentCostUsd = Math.round(filamentGrams * 0.02 * 100) / 100;
  const printTimeMin = Math.max(18, Math.round(filamentGrams * 2.15));

  const hasError = issues.some((i) => i.severity === "error");

  return {
    printable: !hasError,
    issues,
    partWidthMm: Math.round(partWidthMm * 10) / 10,
    partHeightMm: Math.round(partHeightMm * 10) / 10,
    partDepthMm: Math.round(partDepthMm * 10) / 10,
    filamentGrams,
    filamentCostUsd,
    printTimeMin,
    needsSupports: params.tiltDeg > 28,
  };
}

export function autoFixPartParams(
  oldItem: HouseholdItem,
  params: PartParams
): PartParams {
  return {
    ...params,
    wallMm: Math.max(3.0, Math.min(params.wallMm, 4.5)),
    clearanceMm: Math.max(0.35, Math.min(params.clearanceMm, 0.8)),
    tiltDeg: Math.min(params.tiltDeg, 18),
    cableSlot: oldItem.portLocation !== "none" ? true : params.cableSlot,
  };
}
