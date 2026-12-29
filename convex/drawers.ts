import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { DEFAULT_INVENTORY_IDS } from "./lib/inventory";
import { generateBuildOptions } from "./lib/partEngine";

const DEFAULT_EINK_TASKS = [
  { id: "t1", text: "Export 1:1 mm .STL connector", done: true },
  { id: "t2", text: "Mount spare Kindle on desk edge", done: false },
  { id: "t3", text: "Zero e-waste · $249 saved", done: false },
];

export const getDrawer = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("drawers")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
  },
});

export const listDrawers = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("drawers").order("desc").take(12);
  },
});

export const saveDrawer = mutation({
  args: {
    slug: v.string(),
    title: v.string(),
    inventoryIds: v.array(v.string()),
    customItemsJson: v.string(),
    selectedBuildId: v.string(),
    paramsJson: v.string(),
    einkTasksJson: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("drawers")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        title: args.title,
        inventoryIds: args.inventoryIds,
        customItemsJson: args.customItemsJson,
        selectedBuildId: args.selectedBuildId,
        paramsJson: args.paramsJson,
        ...(args.einkTasksJson !== undefined ? { einkTasksJson: args.einkTasksJson } : {}),
        updatedAt: now,
      });
      return existing._id;
    }

    return await ctx.db.insert("drawers", {
      ...args,
      einkTasksJson: args.einkTasksJson ?? JSON.stringify(DEFAULT_EINK_TASKS),
      updatedAt: now,
    });
  },
});

export const saveEinkTasks = mutation({
  args: {
    slug: v.string(),
    einkTasksJson: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("drawers")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (!existing) {
      const options = generateBuildOptions(DEFAULT_INVENTORY_IDS);
      const first = options[0];
      return await ctx.db.insert("drawers", {
        slug: args.slug,
        title: "My House Drawer",
        inventoryIds: DEFAULT_INVENTORY_IDS,
        customItemsJson: "[]",
        selectedBuildId: first?.id ?? "kindle-desk-eink",
        paramsJson: JSON.stringify(first?.defaultParams ?? {}),
        einkTasksJson: args.einkTasksJson,
        updatedAt: Date.now(),
      });
    }
    await ctx.db.patch(existing._id, {
      einkTasksJson: args.einkTasksJson,
      updatedAt: Date.now(),
    });
    return existing._id;
  },
});

export const saveHubTasks = mutation({
  args: {
    slug: v.string(),
    hubTasksJson: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("drawers")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (!existing) {
      const options = generateBuildOptions(DEFAULT_INVENTORY_IDS);
      const first = options[0];
      return await ctx.db.insert("drawers", {
        slug: args.slug,
        title: "My House Drawer",
        inventoryIds: DEFAULT_INVENTORY_IDS,
        customItemsJson: "[]",
        selectedBuildId: first?.id ?? "kindle-desk-eink",
        paramsJson: JSON.stringify(first?.defaultParams ?? {}),
        hubTasksJson: args.hubTasksJson,
        updatedAt: Date.now(),
      });
    }
    await ctx.db.patch(existing._id, {
      hubTasksJson: args.hubTasksJson,
      updatedAt: Date.now(),
    });
    return existing._id;
  },
});

export const ensureDefaultDrawer = mutation({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("drawers")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (existing) return existing;

    const options = generateBuildOptions(DEFAULT_INVENTORY_IDS);
    const first = options[0];
    const doc = {
      slug: args.slug,
      title: "My House Drawer",
      inventoryIds: DEFAULT_INVENTORY_IDS,
      customItemsJson: "[]",
      selectedBuildId: first?.id ?? "kindle-desk-eink",
      paramsJson: JSON.stringify(first?.defaultParams ?? {}),
      einkTasksJson: JSON.stringify(DEFAULT_EINK_TASKS),
      updatedAt: Date.now(),
    };
    const id = await ctx.db.insert("drawers", doc);
    return { _id: id, ...doc };
  },
});

const VISITOR_IDENTITIES = [
  { name: "Cedar", color: "#d96b43" },
  { name: "Cobalt", color: "#3b6fd8" },
  { name: "Sage", color: "#2f7d5c" },
  { name: "Ochre", color: "#c2852b" },
  { name: "Indigo", color: "#5b5bd6" },
  { name: "Slate", color: "#475569" },
];

function identityForClient(clientId: string) {
  let hash = 0;
  for (let i = 0; i < clientId.length; i++) {
    hash = (hash * 31 + clientId.charCodeAt(i)) >>> 0;
  }
  return VISITOR_IDENTITIES[hash % VISITOR_IDENTITIES.length];
}

export const heartbeatPresence = mutation({
  args: {
    slug: v.string(),
    clientId: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_slug_client", (q) =>
        q.eq("slug", args.slug).eq("clientId", args.clientId)
      )
      .unique();
    const now = Date.now();
    const idMeta = identityForClient(args.clientId);
    if (existing) {
      await ctx.db.patch(existing._id, {
        lastSeen: now,
        displayName: idMeta.name,
        colorHex: idMeta.color,
      });
    } else {
      await ctx.db.insert("presence", {
        slug: args.slug,
        clientId: args.clientId,
        displayName: idMeta.name,
        colorHex: idMeta.color,
        lastSeen: now,
      });
    }
  },
});

export const getActivePresenceCount = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const cutoff = Date.now() - 25_000;
    const rows = await ctx.db
      .query("presence")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .collect();
    return rows.filter((r) => r.lastSeen >= cutoff).length;
  },
});

export const getActiveVisitors = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const cutoff = Date.now() - 25_000;
    const rows = await ctx.db
      .query("presence")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .collect();
    return rows
      .filter((r) => r.lastSeen >= cutoff)
      .map((r) => {
        const fallback = identityForClient(r.clientId);
        return {
          clientId: r.clientId,
          name: r.displayName ?? fallback.name,
          color: r.colorHex ?? fallback.color,
        };
      });
  },
});
