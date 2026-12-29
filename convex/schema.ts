import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  drawers: defineTable({
    slug: v.string(),
    title: v.string(),
    inventoryIds: v.array(v.string()),
    customItemsJson: v.string(),
    selectedBuildId: v.string(),
    paramsJson: v.string(),
    einkTasksJson: v.optional(v.string()),
    hubTasksJson: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_slug", ["slug"]),

  presence: defineTable({
    slug: v.string(),
    clientId: v.string(),
    displayName: v.optional(v.string()),
    colorHex: v.optional(v.string()),
    lastSeen: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_slug_client", ["slug", "clientId"]),

  remixes: defineTable({
    title: v.string(),
    creator: v.string(),
    ghostName: v.string(),
    ghostShape: v.string(),
    widthMm: v.number(),
    heightMm: v.number(),
    depthMm: v.number(),
    weightG: v.number(),
    retailReplacedUsd: v.number(),
    screenApp: v.optional(v.string()),
    bricks: v.array(v.string()),
    filamentGrams: v.number(),
    score: v.number(),
    upvotes: v.number(),
    createdAt: v.number(),
  }).index("by_score", ["score"]),
});
