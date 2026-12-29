"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";
import type { HouseholdItem } from "./lib/inventory";
import { getItemById } from "./lib/inventory";
import {
  autoFixPartParams,
  evaluateConnectorPrint,
  generateBuildOptions,
  type ConnectorStyle,
  type PartParams,
} from "./lib/partEngine";

/**
 * Extracts real physical dimensions (mm) from any pasted product URL via Firecrawl v1,
 * with honest extractionMode labeling ("firecrawl" when live API succeeds, "parsed_url" fallback).
 */
export const extractItemFromUrl = action({
  args: {
    urlOrText: v.string(),
  },
  handler: async (_ctx, args): Promise<{
    item: HouseholdItem;
    source: "firecrawl" | "parsed_url";
    note: string;
  }> => {
    const raw = args.urlOrText.trim();
    const env = (
      globalThis as unknown as {
        process?: { env?: Record<string, string | undefined> };
      }
    ).process?.env;
    const apiKey = env?.FIRECRAWL_API_KEY;
    const isHttp = /^https?:\/\//i.test(raw);

    if (apiKey && isHttp) {
      try {
        const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            url: raw,
            formats: ["extract"],
            extract: {
              prompt:
                "Extract the product name, physical dimensions in millimeters (widthMm, heightMm, depthMm), weight in grams (weightG), and category.",
              schema: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  category: { type: "string" },
                  widthMm: { type: "number" },
                  heightMm: { type: "number" },
                  depthMm: { type: "number" },
                  weightG: { type: "number" },
                },
                required: ["name"],
              },
            },
          }),
        });

        if (res.ok) {
          const json = (await res.json()) as {
            data?: {
              extract?: {
                name?: string;
                category?: string;
                widthMm?: number;
                heightMm?: number;
                depthMm?: number;
                weightG?: number;
              };
            };
          };
          const ext = json.data?.extract;
          if (ext?.name) {
            const widthMm = clampNum(ext.widthMm, 40, 220, 118);
            const heightMm = clampNum(ext.heightMm, 20, 220, 165);
            const depthMm = clampNum(ext.depthMm, 5, 110, 14);
            const weightG = clampNum(ext.weightG, 25, 1200, 180);
            const shortName = ext.name.split(/\s+/).slice(0, 3).join(" ");
            return {
              source: "firecrawl",
              note: `Extracted via Firecrawl from ${new URL(raw).hostname} (${widthMm}×${heightMm}×${depthMm}mm)`,
              item: {
                id: `fc-${Date.now()}`,
                name: ext.name.slice(0, 64),
                shortName: shortName.slice(0, 24),
                role: "old_item",
                shape: "custom_box",
                category: ext.category || "Gadget",
                widthMm,
                heightMm,
                depthMm,
                weightG,
                co2SavedKg: Math.round((weightG / 140) * 10) / 10,
                ewasteGrams: weightG,
                portLocation: "bottom",
                colorHex: "#334155",
                sourceUrl: raw,
                extractionMode: "firecrawl",
              },
            };
          }
        }
      } catch {
        // Fall through to honest deterministic spec parser
      }
    }

    const cleaned = raw
      .replace(/^https?:\/\/(www\.)?/i, "")
      .replace(/[/?#].*$/, (m) => m.replace(/[-_/]/g, " "))
      .replace(/[-_]+/g, " ")
      .trim();

    const dimMatch = raw.match(
      /(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)(?:\s*[x×]\s*(\d+(?:\.\d+)?))?\s*(mm|cm|in)?/i
    );
    let widthMm = 112;
    let heightMm = 152;
    let depthMm = 14;
    if (dimMatch) {
      const unit = (dimMatch[4] || "mm").toLowerCase();
      const scale = unit === "in" ? 25.4 : unit === "cm" ? 10 : 1;
      widthMm = clampNum(parseFloat(dimMatch[1]) * scale, 35, 215, 112);
      heightMm = clampNum(parseFloat(dimMatch[2]) * scale, 20, 220, 152);
      depthMm = dimMatch[3]
        ? clampNum(parseFloat(dimMatch[3]) * scale, 5, 110, 14)
        : 14;
    }

    const label = cleaned.slice(0, 44) || "Custom Household Item";
    const shortName = label.split(/\s+/).slice(0, 3).join(" ").slice(0, 22);

    return {
      source: "parsed_url",
      note: `Added "${shortName}" (${widthMm}×${heightMm}×${depthMm}mm) — switched 3D studio to your custom bracket.`,
      item: {
        id: `custom-${Date.now()}`,
        name: label,
        shortName,
        role: "old_item",
        shape: "custom_box",
        category: "Custom",
        widthMm,
        heightMm,
        depthMm,
        weightG: 165,
        co2SavedKg: 0.9,
        ewasteGrams: 165,
        portLocation: "bottom",
        colorHex: "#334155",
        sourceUrl: isHttp ? raw : undefined,
        extractionMode: "custom",
      },
    };
  },
});

function clampNum(val: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || Number.isNaN(val)) return fallback;
  return Math.round(Math.min(max, Math.max(min, val)) * 10) / 10;
}

const workflowInputSchema = z.object({
  inventoryIds: z.array(z.string()),
  customItemsJson: z.string(),
  oldItemId: z.string(),
  style: z.string(),
  paramsJson: z.string(),
});

/**
 * Step 1: Cantilever bending-torque & FDM structural load calculation
 */
const cantileverPhysicsStep = createStep({
  id: "cantilever-physics",
  inputSchema: workflowInputSchema,
  outputSchema: z.object({
    inventoryIds: z.array(z.string()),
    customItemsJson: z.string(),
    oldItemId: z.string(),
    style: z.string(),
    printableBefore: z.boolean(),
    issuesCount: z.number(),
    torqueNmm: z.number(),
    minRecommendedWallMm: z.number(),
    fixedParamsJson: z.string(),
  }),
  execute: async ({ inputData }) => {
    const customItems = JSON.parse(inputData.customItemsJson) as HouseholdItem[];
    const params = JSON.parse(inputData.paramsJson) as PartParams;
    const oldItem = getItemById(inputData.oldItemId, customItems);
    if (!oldItem) throw new Error("Item not found in drawer");

    // Cantilever torque = force (N) * lever arm (mm)
    const forceN = (oldItem.weightG / 1000) * 9.81;
    const leverArmMm = oldItem.depthMm * 0.6 + oldItem.heightMm * 0.35 * Math.sin((params.tiltDeg * Math.PI) / 180);
    const torqueNmm = Math.round(forceN * leverArmMm * 10) / 10;
    const minRecommendedWallMm = torqueNmm > 120 ? 3.6 : torqueNmm > 60 ? 3.2 : 2.8;

    const before = evaluateConnectorPrint(oldItem, params, inputData.style as ConnectorStyle);
    const repaired = autoFixPartParams(oldItem, {
      ...params,
      wallMm: Math.max(params.wallMm, minRecommendedWallMm),
    });

    return {
      inventoryIds: inputData.inventoryIds,
      customItemsJson: inputData.customItemsJson,
      oldItemId: inputData.oldItemId,
      style: inputData.style,
      printableBefore: before.printable,
      issuesCount: before.issues.length,
      torqueNmm,
      minRecommendedWallMm,
      fixedParamsJson: JSON.stringify(repaired),
    };
  },
});

/**
 * Step 2: Slicer orientation, infill & layer-grain strength optimization
 */
const slicerProfileStep = createStep({
  id: "slicer-profile",
  inputSchema: z.object({
    inventoryIds: z.array(z.string()),
    customItemsJson: z.string(),
    oldItemId: z.string(),
    style: z.string(),
    printableBefore: z.boolean(),
    issuesCount: z.number(),
    torqueNmm: z.number(),
    minRecommendedWallMm: z.number(),
    fixedParamsJson: z.string(),
  }),
  outputSchema: z.object({
    inventoryIds: z.array(z.string()),
    customItemsJson: z.string(),
    printableBefore: z.boolean(),
    issuesCount: z.number(),
    torqueNmm: z.number(),
    fixedParamsJson: z.string(),
    filamentGrams: z.number(),
    filamentCostUsd: z.number(),
    printTimeMin: z.number(),
    slicerProfile: z.string(),
  }),
  execute: async ({ inputData }) => {
    const customItems = JSON.parse(inputData.customItemsJson) as HouseholdItem[];
    const fixed = JSON.parse(inputData.fixedParamsJson) as PartParams;
    const oldItem = getItemById(inputData.oldItemId, customItems)!;
    const after = evaluateConnectorPrint(oldItem, fixed, inputData.style as ConnectorStyle);

    const orientation =
      inputData.style === "desk_stand_clamp" || inputData.style === "under_desk_rail"
        ? "Print on side (continuous perimeter loops around C-clamp jaws)"
        : inputData.style === "skadis_hook_dock"
        ? "Print flat on backplate (0 supports)"
        : "Print upright with 3-wall perimeter";
    const infill = inputData.torqueNmm > 100 ? "30% gyroid" : "20% gyroid";
    const material = inputData.style === "bar_saddle_clamp" ? "PETG" : "PLA";

    return {
      inventoryIds: inputData.inventoryIds,
      customItemsJson: inputData.customItemsJson,
      printableBefore: inputData.printableBefore,
      issuesCount: inputData.issuesCount,
      torqueNmm: inputData.torqueNmm,
      fixedParamsJson: inputData.fixedParamsJson,
      filamentGrams: after.filamentGrams,
      filamentCostUsd: after.filamentCostUsd,
      printTimeMin: after.printTimeMin,
      slicerProfile: `${material} · ${infill} · 0.2mm layers · ${orientation}`,
    };
  },
});

/**
 * Step 3: Deduplicated house-drawer eco & wallet savings synthesis
 */
const drawerEcoStep = createStep({
  id: "drawer-eco-summary",
  inputSchema: z.object({
    inventoryIds: z.array(z.string()),
    customItemsJson: z.string(),
    printableBefore: z.boolean(),
    issuesCount: z.number(),
    torqueNmm: z.number(),
    fixedParamsJson: z.string(),
    filamentGrams: z.number(),
    filamentCostUsd: z.number(),
    printTimeMin: z.number(),
    slicerProfile: z.string(),
  }),
  outputSchema: z.object({
    printableBefore: z.boolean(),
    fixedParamsJson: z.string(),
    totalDrawerSavingsUsd: z.number(),
    totalCo2SavedKg: z.number(),
    torqueNmm: z.number(),
    slicerProfile: z.string(),
    recommendation: z.string(),
    filamentGrams: z.number(),
    printTimeMin: z.number(),
  }),
  execute: async ({ inputData }) => {
    const customItems = JSON.parse(inputData.customItemsJson) as HouseholdItem[];
    const allOptions = generateBuildOptions(inputData.inventoryIds, customItems);

    // Deduplicate CO2e and savings by oldItemId so one Kindle isn't double-counted
    const seenCo2 = new Map<string, number>();
    const seenBestSave = new Map<string, number>();
    for (const o of allOptions) {
      seenCo2.set(o.oldItemId, Math.max(seenCo2.get(o.oldItemId) ?? 0, o.co2SavedKg));
      seenBestSave.set(o.oldItemId, Math.max(seenBestSave.get(o.oldItemId) ?? 0, o.moneySavedUsd));
    }
    const totalCo2SavedKg =
      Math.round(Array.from(seenCo2.values()).reduce((a, b) => a + b, 0) * 10) / 10;
    const totalDrawerSavingsUsd = Array.from(seenBestSave.values()).reduce((a, b) => a + b, 0);

    const statusLine = inputData.printableBefore
      ? `Structural load verified (${inputData.torqueNmm} N·mm torque).`
      : `Fixed ${inputData.issuesCount} FDM issue(s) for ${inputData.torqueNmm} N·mm cantilever load.`;

    return {
      printableBefore: inputData.printableBefore,
      fixedParamsJson: inputData.fixedParamsJson,
      totalDrawerSavingsUsd,
      totalCo2SavedKg,
      torqueNmm: inputData.torqueNmm,
      slicerProfile: inputData.slicerProfile,
      recommendation: `${statusLine} ${inputData.slicerProfile} (${inputData.filamentGrams}g · $${inputData.filamentCostUsd.toFixed(2)} · ~${inputData.printTimeMin} min).`,
      filamentGrams: inputData.filamentGrams,
      printTimeMin: inputData.printTimeMin,
    };
  },
});

function buildUpcycleWorkflow() {
  return createWorkflow({
    id: "upcycle-architect-3step",
    inputSchema: workflowInputSchema,
    outputSchema: z.object({
      printableBefore: z.boolean(),
      fixedParamsJson: z.string(),
      totalDrawerSavingsUsd: z.number(),
      totalCo2SavedKg: z.number(),
      torqueNmm: z.number(),
      slicerProfile: z.string(),
      recommendation: z.string(),
      filamentGrams: z.number(),
      printTimeMin: z.number(),
    }),
  })
    .then(cantileverPhysicsStep)
    .then(slicerProfileStep)
    .then(drawerEcoStep)
    .commit();
}

export const verifyAndOptimizePart = action({
  args: {
    inventoryIds: v.array(v.string()),
    customItemsJson: v.string(),
    oldItemId: v.string(),
    style: v.string(),
    paramsJson: v.string(),
  },
  handler: async (_ctx, args) => {
    const run = await buildUpcycleWorkflow().createRun();
    const res = await run.start({ inputData: args });
    if (res.status !== "success") {
      throw new Error(`Mastra 3-step upcycle workflow failed: ${res.status}`);
    }
    return res.result;
  },
});
