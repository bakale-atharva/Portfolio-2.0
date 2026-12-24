import { paginationOptsValidator, paginationResultValidator } from "convex/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { checkContact, cleanContact } from "./lib/contact";
import { assertOwner } from "./lib/owner";
import { rateLimiter } from "./lib/rateLimits";
import schema from "./schema";

/**
 * Public. Expected problems come back as a status rather than an error, because
 * production deployments hide error messages from the browser.
 */
export const send = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    message: v.string(),
    /** Hidden from people. Only bots fill it in. */
    website: v.string(),
  },
  returns: v.object({
    status: v.union(v.literal("sent"), v.literal("invalid"), v.literal("limited")),
  }),
  handler: async (ctx, { website, ...fields }) => {
    // Looks like success, so a bot has nothing to adapt to.
    if (website) return { status: "sent" as const };

    const contact = cleanContact(fields);
    if (Object.keys(checkContact(contact)).length > 0) {
      return { status: "invalid" as const };
    }

    const sender = await rateLimiter.limit(ctx, "contactSender", {
      key: contact.email.toLowerCase(),
    });
    if (!sender.ok) return { status: "limited" as const };
    const everyone = await rateLimiter.limit(ctx, "contactGlobal");
    if (!everyone.ok) return { status: "limited" as const };

    await ctx.db.insert("contactMessages", { ...contact, read: false });
    return { status: "sent" as const };
  },
});

// --- Owner only ---------------------------------------------------------------

export const list = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(schema.doc("contactMessages")),
  handler: async (ctx, args) => {
    await assertOwner(ctx);
    return await ctx.db
      .query("contactMessages")
      .order("desc")
      .paginate(args.paginationOpts);
  },
});

export const setRead = mutation({
  args: { id: v.id("contactMessages"), read: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { id, read }) => {
    await assertOwner(ctx);
    if (await ctx.db.get("contactMessages", id)) {
      await ctx.db.patch("contactMessages", id, { read });
    }
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("contactMessages") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await assertOwner(ctx);
    if (await ctx.db.get("contactMessages", id)) {
      await ctx.db.delete("contactMessages", id);
    }
    return null;
  },
});
