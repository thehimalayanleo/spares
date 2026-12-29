import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const SEED_REMIXES = [
  {
    title: "Kindle Desk E-Ink Clock",
    creator: "Cedar",
    ghostName: "Old Kindle Paperwhite",
    ghostShape: "tablet_eink",
    widthMm: 116,
    heightMm: 167,
    depthMm: 8.2,
    weightG: 182,
    retailReplacedUsd: 249,
    screenApp: "eink",
    bricks: ["hug", "clamp"],
    filamentGrams: 31.6,
    score: 1728,
    upvotes: 14,
  },
  {
    title: "Mason Jar Skadis Basil Pot",
    creator: "Sage",
    ghostName: "Glass Mason Jar",
    ghostShape: "mason_jar",
    widthMm: 80,
    heightMm: 132,
    depthMm: 80,
    weightG: 230,
    retailReplacedUsd: 34,
    bricks: ["collar", "hook"],
    filamentGrams: 17.9,
    score: 536,
    upvotes: 11,
  },
  {
    title: "Spare iPhone 4K Webcam Rig",
    creator: "Cobalt",
    ghostName: "Spare iPhone 12",
    ghostShape: "smartphone",
    widthMm: 71.5,
    heightMm: 146.7,
    depthMm: 7.4,
    weightG: 164,
    retailReplacedUsd: 199,
    screenApp: "webcam",
    bricks: ["hug", "clamp"],
    filamentGrams: 24.4,
    score: 1404,
    upvotes: 9,
  },
  {
    title: "iPad Mini Kitchen Timer Wall Hub",
    creator: "Ochre",
    ghostName: "Old iPad Mini",
    ghostShape: "tablet_large",
    widthMm: 134.8,
    heightMm: 203.2,
    depthMm: 6.1,
    weightG: 300,
    retailReplacedUsd: 229,
    screenApp: "hub",
    bricks: ["hug", "hook"],
    filamentGrams: 29.9,
    score: 1779,
    upvotes: 8,
  },
];

export const listRemixes = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("remixes")
      .withIndex("by_score")
      .order("desc")
      .take(16);
  },
});

export const ensureSeedRemixes = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("remixes").take(1);
    if (existing.length > 0) return;
    const now = Date.now();
    for (let i = 0; i < SEED_REMIXES.length; i++) {
      await ctx.db.insert("remixes", {
        ...SEED_REMIXES[i],
        createdAt: now - i * 60_000,
      });
    }
  },
});

export const publishRemix = mutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("remixes", {
      ...args,
      upvotes: 1,
      createdAt: Date.now(),
    });
  },
});

export const upvoteRemix = mutation({
  args: { id: v.id("remixes") },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.id);
    if (!doc) return;
    await ctx.db.patch(args.id, { upvotes: doc.upvotes + 1 });
  },
});
