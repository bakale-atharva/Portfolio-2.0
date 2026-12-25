import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

/**
 * Wording the owner has approved, with the text it was approved to replace.
 * Nothing goes in here before they say yes.
 */
export const APPROVED_HEADLINE = {
  headlineLead: { from: "I build", to: "I design, build and" },
  headlineAccent: { from: "expressive", to: "rescue" },
  headlineTrail: {
    from: "digital experiences.",
    to: "web, mobile and AI products.",
  },
} as const;

type Field = keyof typeof APPROVED_HEADLINE;

/**
 * Run with `npx convex run approvedText:apply`. Changes everything or nothing:
 * if the owner has edited any of it since approving, their text stays.
 */
export const apply = internalMutation({
  args: {},
  returns: v.union(v.literal("applied"), v.literal("already applied")),
  handler: async (ctx) => {
    const hero = await ctx.db.query("hero").first();
    if (!hero) throw new ConvexError("There is no hero content yet.");

    const fields = Object.keys(APPROVED_HEADLINE) as Field[];
    if (fields.every((field) => hero[field] === APPROVED_HEADLINE[field].to)) {
      return "already applied" as const;
    }
    const changed = fields.filter(
      (field) => hero[field].trim() !== APPROVED_HEADLINE[field].from,
    );
    if (changed.length > 0) {
      throw new ConvexError(
        `Nothing was changed. This text is different from when it was approved: ${changed
          .map((field) => `${field} is "${hero[field]}"`)
          .join(", ")}.`,
      );
    }

    await ctx.db.patch("hero", hero._id, {
      headlineLead: APPROVED_HEADLINE.headlineLead.to,
      headlineAccent: APPROVED_HEADLINE.headlineAccent.to,
      headlineTrail: APPROVED_HEADLINE.headlineTrail.to,
    });
    await ctx.scheduler.runAfter(0, internal.twinSync.syncPortfolioToRag, {});
    return "applied" as const;
  },
});
