import { v } from "convex/values";
import {
  internalMutation,
  mutation,
  query,
  type QueryCtx,
} from "./_generated/server";
import { assertOwner } from "./lib/owner";
import { rateLimiter } from "./lib/rateLimits";

/**
 * Vercel's free plan includes 50,000 workflow events a month, and going over
 * can take the whole site offline. In the trial a first message used about 15
 * events and a follow-up up to 9. Allowing 25 each, this uses at most half.
 */
export const MONTHLY_MESSAGES = 1_000;

const currentMonth = () => new Date().toISOString().slice(0, 7);

async function usageThisMonth(ctx: QueryCtx) {
  return await ctx.db
    .query("twinUsage")
    .withIndex("by_month", (q) => q.eq("month", currentMonth()))
    .unique();
}

export async function isPaused(ctx: QueryCtx): Promise<boolean> {
  const row = await ctx.db.query("twinSwitch").first();
  return row?.paused ?? false;
}

export const verdictValidator = v.union(
  v.literal("ok"),
  /** This visitor has asked a lot. Others can still chat. */
  v.literal("slow down"),
  /** Switched off, or at a cap for everyone. */
  v.literal("resting"),
);

/**
 * Counts one message to the eve Twin, or refuses it. Only the agent's server
 * asks, before the message reaches the Twin.
 */
export const take = internalMutation({
  args: { visitor: v.string() },
  returns: verdictValidator,
  handler: async (ctx, { visitor }) => {
    if (await isPaused(ctx)) return "resting" as const;
    const usage = await usageThisMonth(ctx);
    if (usage && usage.messages >= MONTHLY_MESSAGES) return "resting" as const;

    const mine = await rateLimiter.limit(ctx, "twinVisitor", { key: visitor });
    if (!mine.ok) return "slow down" as const;
    const everyone = await rateLimiter.limit(ctx, "twinEveryone");
    if (!everyone.ok) return "resting" as const;

    if (usage) {
      await ctx.db.patch("twinUsage", usage._id, {
        messages: usage.messages + 1,
      });
    } else {
      await ctx.db.insert("twinUsage", { month: currentMonth(), messages: 1 });
    }
    return "ok" as const;
  },
});

// --- Owner only ---------------------------------------------------------------

export const status = query({
  args: {},
  returns: v.object({
    paused: v.boolean(),
    messages: v.number(),
    limit: v.number(),
  }),
  handler: async (ctx) => {
    await assertOwner(ctx);
    return {
      paused: await isPaused(ctx),
      messages: (await usageThisMonth(ctx))?.messages ?? 0,
      limit: MONTHLY_MESSAGES,
    };
  },
});

export const setPaused = mutation({
  args: { paused: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { paused }) => {
    await assertOwner(ctx);
    const row = await ctx.db.query("twinSwitch").first();
    if (row) await ctx.db.patch("twinSwitch", row._id, { paused });
    else await ctx.db.insert("twinSwitch", { paused });
    return null;
  },
});
