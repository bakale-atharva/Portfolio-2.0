import {
  createThread,
  listUIMessages,
  saveMessage,
  syncStreams,
  vStreamArgs,
} from "@convex-dev/agent";
import type { EntryId } from "@convex-dev/rag";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { components, internal } from "./_generated/api";
import { action, mutation, query } from "./_generated/server";
import { assertOwner } from "./lib/owner";
import { rateLimiter } from "./lib/rateLimits";
import { isPaused } from "./twinLimits";

const MAX_PROMPT_LENGTH = 1000;

export const startOrResumeThread = mutation({
  args: {
    visitorId: v.string(),
    forceNew: v.optional(v.boolean()),
  },
  returns: v.object({ threadId: v.string() }),
  handler: async (ctx, args) => {
    const visitorId = args.visitorId.trim();
    if (!visitorId || visitorId.length > 128) {
      throw new Error("Invalid visitor identifier.");
    }

    if (!args.forceNew) {
      const existing = await ctx.db
        .query("twinThreads")
        .withIndex("by_visitor", (q) => q.eq("visitorId", visitorId))
        .order("desc")
        .first();
      if (existing) {
        return { threadId: existing.threadId };
      }
    }

    const threadId = await createThread(ctx, components.agent, {
      userId: visitorId,
      title: "Atharva's AI Twin",
    });

    await ctx.db.insert("twinThreads", {
      visitorId,
      threadId,
      lastMessageAt: Date.now(),
      messageCount: 0,
    });

    return { threadId };
  },
});

export const sendVisitorMessage = mutation({
  args: {
    visitorId: v.string(),
    threadId: v.string(),
    prompt: v.string(),
  },
  returns: v.object({ messageId: v.string() }),
  handler: async (ctx, args) => {
    if (await isPaused(ctx)) {
      throw new ConvexError(
        "The Twin is resting. The contact form reaches me directly.",
      );
    }
    const prompt = args.prompt.trim();
    if (!prompt) {
      throw new Error("Message cannot be empty.");
    }
    if (prompt.length > MAX_PROMPT_LENGTH) {
      throw new Error(`Message exceeds ${MAX_PROMPT_LENGTH} characters.`);
    }

    const threadDoc = await ctx.db
      .query("twinThreads")
      .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
      .first();
    if (!threadDoc || threadDoc.visitorId !== args.visitorId) {
      throw new Error("Thread not found for this visitor.");
    }

    await rateLimiter.limit(ctx, "twinVisitorMessage", {
      key: args.visitorId,
      throws: true,
    });
    await rateLimiter.limit(ctx, "twinGlobalHourly", { throws: true });

    const { messageId } = await saveMessage(ctx, components.agent, {
      threadId: args.threadId,
      prompt,
    });

    await ctx.db.patch(threadDoc._id, {
      lastMessageAt: Date.now(),
      messageCount: threadDoc.messageCount + 1,
    });

    await ctx.scheduler.runAfter(0, internal.twinAgent.generateTwinReply, {
      threadId: args.threadId,
      promptMessageId: messageId,
      prompt,
    });

    return { messageId };
  },
});

export const listTwinMessages = query({
  args: {
    threadId: v.string(),
    paginationOpts: paginationOptsValidator,
    streamArgs: vStreamArgs,
  },
  handler: async (ctx, args) => {
    const paginated = await listUIMessages(ctx, components.agent, {
      threadId: args.threadId,
      paginationOpts: args.paginationOpts,
    });
    const streams = await syncStreams(ctx, components.agent, {
      threadId: args.threadId,
      streamArgs: args.streamArgs,
    });
    return { ...paginated, streams };
  },
});

// --- Owner-only Knowledge Base & Sync Management -----------------------------

export const getSyncState = query({
  args: {},
  handler: async (ctx) => {
    await assertOwner(ctx);
    return await ctx.db.query("twinSyncState").first();
  },
});

export const listKnowledgeNotes = query({
  args: {},
  handler: async (ctx) => {
    await assertOwner(ctx);
    return await ctx.db
      .query("knowledgeNotes")
      .withIndex("by_updated_at")
      .order("desc")
      .take(200);
  },
});

export const createKnowledgeNote = mutation({
  args: {
    title: v.string(),
    category: v.string(),
    content: v.string(),
    published: v.boolean(),
  },
  returns: v.id("knowledgeNotes"),
  handler: async (ctx, args) => {
    await assertOwner(ctx);
    const id = await ctx.db.insert("knowledgeNotes", {
      title: args.title.trim(),
      category: args.category.trim() || "General",
      content: args.content.trim(),
      published: args.published,
      updatedAt: Date.now(),
    });
    await ctx.scheduler.runAfter(0, internal.twinSync.syncPortfolioToRag, {});
    return id;
  },
});

export const updateKnowledgeNote = mutation({
  args: {
    id: v.id("knowledgeNotes"),
    title: v.string(),
    category: v.string(),
    content: v.string(),
    published: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await assertOwner(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("Knowledge note not found.");

    await ctx.db.patch(args.id, {
      title: args.title.trim(),
      category: args.category.trim() || "General",
      content: args.content.trim(),
      published: args.published,
      updatedAt: Date.now(),
    });

    if (!args.published && existing.ragEntryId) {
      await ctx.scheduler.runAfter(0, internal.twinSync.deleteRagEntry, {
        entryId: existing.ragEntryId as EntryId,
      });
    }
    await ctx.scheduler.runAfter(0, internal.twinSync.syncPortfolioToRag, {});
    return null;
  },
});

export const deleteKnowledgeNote = mutation({
  args: { id: v.id("knowledgeNotes") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await assertOwner(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) return null;

    if (existing.ragEntryId) {
      await ctx.scheduler.runAfter(0, internal.twinSync.deleteRagEntry, {
        entryId: existing.ragEntryId as EntryId,
      });
    }
    await ctx.db.delete(args.id);
    await ctx.scheduler.runAfter(0, internal.twinSync.syncPortfolioToRag, {});
    return null;
  },
});

export const triggerFullResync = action({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await assertOwner(ctx);
    await ctx.runAction(internal.twinSync.syncPortfolioToRag, {});
    return null;
  },
});
