import type { EntryId } from "@convex-dev/rag";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, mutation, query } from "./_generated/server";
import { assertOwner } from "./lib/owner";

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
