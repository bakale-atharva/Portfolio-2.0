import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertOwner } from "./lib/owner";
import schema from "./schema";
import { howIWorkFields } from "./validators";

/** Owner only. Visitors get the finished steps from `getPublishedContent`. */
export const get = query({
  args: {},
  returns: v.union(schema.doc("howIWork"), v.null()),
  handler: async (ctx) => {
    await assertOwner(ctx);
    return await ctx.db.query("howIWork").first();
  },
});

export const save = mutation({
  args: howIWorkFields,
  returns: v.null(),
  handler: async (ctx, args) => {
    await assertOwner(ctx);
    const existing = await ctx.db.query("howIWork").first();
    if (existing) await ctx.db.patch("howIWork", existing._id, args);
    else await ctx.db.insert("howIWork", args);
    return null;
  },
});
