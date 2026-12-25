import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertOwner } from "./lib/owner";
import schema from "./schema";
import { historyFields } from "./validators";

/** Owner only. Visitors get the entries from `getPublishedContent`. */
export const get = query({
  args: {},
  returns: v.union(schema.doc("history"), v.null()),
  handler: async (ctx) => {
    await assertOwner(ctx);
    return await ctx.db.query("history").first();
  },
});

export const save = mutation({
  args: historyFields,
  returns: v.null(),
  handler: async (ctx, args) => {
    await assertOwner(ctx);
    const existing = await ctx.db.query("history").first();
    if (existing) await ctx.db.patch("history", existing._id, args);
    else await ctx.db.insert("history", args);
    return null;
  },
});
