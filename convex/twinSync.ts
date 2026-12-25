import { defaultChunker, vEntryId } from "@convex-dev/rag";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction, internalMutation } from "./_generated/server";
import { rag, TWIN_NAMESPACE } from "./rag";

export const updateSyncState = internalMutation({
  args: {
    status: v.union(
      v.literal("idle"),
      v.literal("syncing"),
      v.literal("ready"),
      v.literal("error"),
    ),
    chunkCount: v.optional(v.number()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("twinSyncState").first();
    const patch = {
      status: args.status,
      lastSyncedAt: Date.now(),
      chunkCount: args.chunkCount ?? existing?.chunkCount ?? 0,
      error: args.error,
    };
    if (existing) {
      await ctx.db.patch(existing._id, patch);
    } else {
      await ctx.db.insert("twinSyncState", patch);
    }
  },
});

export const markNoteRagEntry = internalMutation({
  args: {
    noteId: v.id("knowledgeNotes"),
    ragEntryId: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.noteId, { ragEntryId: args.ragEntryId });
  },
});

export const deleteRagEntry = internalAction({
  args: { entryId: vEntryId },
  handler: async (ctx, args) => {
    await rag.delete(ctx, { entryId: args.entryId });
  },
});

/** Tries again later, because the free search model is sometimes down. */
const RETRY_MS = 6 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;

async function hash(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export const syncPortfolioToRag = internalAction({
  args: { attempt: v.optional(v.number()) },
  handler: async (ctx, { attempt = 1 }) => {
    await ctx.runMutation(internal.twinSync.updateSyncState, {
      status: "syncing",
    });

    try {
      const { docs, resumeStorageId } = await ctx.runQuery(
        internal.twinSearch.published,
        {},
      );
      let totalChunks = 0;

      for (const { key, title, sourceType, sourceId, text } of docs) {
        const chunks = defaultChunker(text);
        totalChunks += chunks.length;
        const { entryId } = await rag.add(ctx, {
          namespace: TWIN_NAMESPACE,
          key,
          title,
          chunks,
          // Skips anything unchanged, which saves free model requests.
          contentHash: await hash(`${title}\n${text}`),
          filterValues: [
            { name: "sourceType", value: sourceType },
            { name: "sourceId", value: sourceId },
          ],
          metadata: { sourceType, sourceId, title },
        });
        if (sourceType === "note") {
          await ctx.runMutation(internal.twinSync.markNoteRagEntry, {
            noteId: sourceId as Id<"knowledgeNotes">,
            ragEntryId: entryId,
          });
        }
      }

      if (resumeStorageId) {
        const resumeChunks: number = await ctx.runAction(
          internal.twinSyncNode.syncResumePdfToRag,
          { storageId: resumeStorageId },
        );
        totalChunks += resumeChunks;
      }

      await ctx.runMutation(internal.twinSync.updateSyncState, {
        status: "ready",
        chunkCount: totalChunks,
      });
    } catch (err) {
      await ctx.runMutation(internal.twinSync.updateSyncState, {
        status: "error",
        error: err instanceof Error ? err.message : "Unknown sync error",
      });
      if (attempt < MAX_ATTEMPTS) {
        await ctx.scheduler.runAfter(
          RETRY_MS,
          internal.twinSync.syncPortfolioToRag,
          { attempt: attempt + 1 },
        );
      }
      throw err;
    }
  },
});
