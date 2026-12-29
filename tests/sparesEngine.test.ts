import { describe, it, expect } from "vitest";
import {
  DEFAULT_INVENTORY_IDS,
  HOUSEHOLD_CATALOG,
  type HouseholdItem,
} from "../convex/lib/inventory";
import {
  autoFixPartParams,
  evaluateConnectorPrint,
  generateBuildOptions,
} from "../convex/lib/partEngine";
import { parseBrainDump } from "../src/components/ScanDrawerModal";
import {
  STARTER_GHOSTS,
  evaluateSnapBenchBuild,
  planDeterministicRedesign,
} from "../convex/lib/snapbench";

describe("Spares household inventory & 3D connector engine", () => {
  it("generates multiple $0-purchase upcycle builds from the starter house drawer", () => {
    const builds = generateBuildOptions(DEFAULT_INVENTORY_IDS);
    expect(builds.length).toBeGreaterThanOrEqual(4);
    expect(builds.every((b) => b.extraPurchaseUsd === 0)).toBe(true);
    expect(builds.some((b) => b.id === "kindle-desk-eink")).toBe(true);
    expect(builds.some((b) => b.id === "jar-skadis-planter")).toBe(true);
  });

  it("synthesizes a dynamic custom build for any pasted household item", () => {
    const customRadio: HouseholdItem = {
      id: "custom-radio-1",
      name: "Vintage Sony Pocket Radio",
      shortName: "Sony Radio",
      role: "old_item",
      shape: "custom_box",
      category: "Audio",
      widthMm: 92,
      heightMm: 140,
      depthMm: 28,
      weightG: 210,
      co2SavedKg: 1.0,
      ewasteGrams: 210,
      portLocation: "side",
      colorHex: "#334155",
    };

    const builds = generateBuildOptions([...DEFAULT_INVENTORY_IDS, customRadio.id], [customRadio]);
    expect(builds.some((b) => b.oldItemId === customRadio.id)).toBe(true);
  });

  it("flags brittle walls, tight tolerances, and steep overhangs, then auto-fixes cleanly", () => {
    const kindle = HOUSEHOLD_CATALOG[0];
    const broken = {
      clearanceMm: 0.1,
      wallMm: 1.6,
      surfaceThicknessMm: 28,
      tiltDeg: 32,
      cableSlot: false,
      filamentColor: "#d96b43",
    };

    const badReport = evaluateConnectorPrint(kindle, broken, "desk_stand_clamp");
    expect(badReport.printable).toBe(false);
    expect(badReport.issues.length).toBeGreaterThanOrEqual(3);

    const fixed = autoFixPartParams(kindle, broken);
    const goodReport = evaluateConnectorPrint(kindle, fixed, "desk_stand_clamp");
    expect(goodReport.printable).toBe(true);
    expect(goodReport.needsSupports).toBe(false);
    expect(goodReport.partWidthMm).toBeGreaterThan(kindle.widthMm);
  });

  it("parses natural-language house brain dumps into manufacturer-spec inventory IDs", () => {
    const ids = parseBrainDump(
      "I have an old Kindle, cracked iPhone 12, two glass mason jars, and an IKEA Skadis pegboard."
    );
    expect(ids).toContain("kindle-paperwhite");
    expect(ids).toContain("old-iphone");
    expect(ids).toContain("mason-jar");
    expect(ids).toContain("skadis-pegboard");
  });

  it("produces full-width printable dimensions across all 5 connector styles", () => {
    const builds = generateBuildOptions(HOUSEHOLD_CATALOG.map((i) => i.id));
    expect(builds.length).toBeGreaterThanOrEqual(8);
    for (const b of builds) {
      const item = HOUSEHOLD_CATALOG.find((i) => i.id === b.oldItemId)!;
      const report = evaluateConnectorPrint(item, b.defaultParams, b.connectorStyle);
      expect(report.printable).toBe(true);
      expect(report.filamentGrams).toBeGreaterThan(8);
      expect(report.printTimeMin).toBeGreaterThan(15);
    }
  });

  it("redesigns SnapBench builds via natural language and verifies stability", () => {
    const start = {
      ghost: STARTER_GHOSTS[0],
      bricks: ["hug" as const],
      plaColor: "#FF5A1F",
      wallMm: 3.2,
    };

    const res = planDeterministicRedesign(start, "hang on wall, make it lighter under 25g, cobalt blue");
    expect(res.verified).toBe(true);
    expect(res.nextState.bricks).toContain("hug");
    expect(res.nextState.bricks).toContain("hook");
    expect(res.nextState.plaColor).toBe("#2563EB");
    expect(res.nextState.wallMm).toBe(2.4);

    const evalAfter = evaluateSnapBenchBuild(
      res.nextState.ghost,
      res.nextState.bricks,
      false,
      res.nextState.wallMm
    );
    expect(evalAfter.passed).toBe(true);
    expect(evalAfter.filamentGrams).toBeLessThan(25);
  });
});
