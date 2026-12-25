"use node";

import { defaultChunker } from "@convex-dev/rag";
import { v } from "convex/values";
import { extractText } from "unpdf";
import { internalAction } from "./_generated/server";
import { rag, RESUME_KEY, TWIN_NAMESPACE } from "./rag";

export const syncResumePdfToRag = internalAction({
  args: {
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args): Promise<number> => {
    const blob = await ctx.storage.get(args.storageId);
    if (!blob) {
      return 0;
    }

    const buffer = new Uint8Array(await blob.arrayBuffer());
    const { text } = await extractText(buffer, { mergePages: true });
    const cleaned = text.trim();
    if (!cleaned) {
      return 0;
    }

    const chunks = defaultChunker(`# Atharva Bakale — Resume\n\n${cleaned}`);
    await rag.add(ctx, {
      namespace: TWIN_NAMESPACE,
      key: RESUME_KEY,
      title: "Resume (PDF)",
      chunks,
      filterValues: [
        { name: "sourceType", value: "resume" },
        { name: "sourceId", value: args.storageId },
      ],
      metadata: {
        sourceType: "resume",
        sourceId: args.storageId,
        title: "Resume (PDF)",
      },
    });

    return chunks.length;
  },
});
