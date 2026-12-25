import { RAG } from "@convex-dev/rag";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { action } from "./_generated/server";
import {
  EMBEDDING_DIMENSIONS,
  getTwinEmbeddingModel,
} from "./lib/aiProviders";
import { assertOwner } from "./lib/owner";

export const TWIN_NAMESPACE = "atharva_twin";
export const RESUME_KEY = "portfolio:resume";

export type RagSourceType =
  | "profile"
  | "about"
  | "project"
  | "caseStudy"
  | "history"
  | "service"
  | "skill"
  | "metric"
  | "resume"
  | "note";

export type RagFilterSchemas = {
  sourceType: RagSourceType;
  sourceId: string;
};

export type RagEntryMetadata = {
  sourceType: RagSourceType;
  sourceId: string;
  title: string;
};

export const rag = new RAG<RagFilterSchemas, RagEntryMetadata>(
  components.rag,
  {
    textEmbeddingModel: getTwinEmbeddingModel(),
    embeddingDimension: EMBEDDING_DIMENSIONS,
    filterNames: ["sourceType", "sourceId"],
  },
);

export const testRetrieval = action({
  args: {
    query: v.string(),
    limit: v.optional(v.number()),
    sourceType: v.optional(
      v.union(
        v.literal("profile"),
        v.literal("about"),
        v.literal("project"),
        v.literal("caseStudy"),
        v.literal("history"),
        v.literal("service"),
        v.literal("skill"),
        v.literal("metric"),
        v.literal("resume"),
        v.literal("note"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    await assertOwner(ctx);

    const limit = Math.max(1, Math.min(20, args.limit ?? 6));
    const filters = args.sourceType
      ? [{ name: "sourceType" as const, value: args.sourceType }]
      : undefined;

    const { results, entries } = await rag.search(ctx, {
      namespace: TWIN_NAMESPACE,
      query: args.query,
      limit,
      filters,
    });

    const entryMap = new Map(entries.map((entry) => [entry.entryId, entry]));

    return results.map((res) => {
      const entry = entryMap.get(res.entryId);
      const metadata = entry?.metadata as RagEntryMetadata | undefined;
      return {
        entryId: res.entryId,
        title: entry?.title ?? metadata?.title ?? "Untitled",
        sourceType: metadata?.sourceType ?? "note",
        sourceId: metadata?.sourceId ?? "",
        score: res.score,
        text: res.content.map((c) => c.text).join("\n"),
      };
    });
  },
});
