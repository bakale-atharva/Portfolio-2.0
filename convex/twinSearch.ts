import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, type ActionCtx, internalQuery } from "./_generated/server";
import { assertOwner } from "./lib/owner";
import { finishedSteps } from "./lib/published";
import { rankByWords, readTwinDocs, type TwinDoc } from "./lib/twinDocs";
import { rag, TWIN_NAMESPACE } from "./rag";

const MAX_RESULTS = 5;
const MAX_LISTED = 200;
/** Enough for any one page, without filling the model's memory. */
const MAX_TEXT_LENGTH = 2_500;
const INDEX_TIMEOUT_MS = 4_000;

/** What the Twin may look up right now, and whether the index can be used. */
export const published = internalQuery({
  args: {},
  handler: async (ctx) => {
    const [docs, profile, sync] = await Promise.all([
      readTwinDocs(ctx),
      ctx.db.query("profile").first(),
      ctx.db.query("twinSyncState").first(),
    ]);
    return {
      docs,
      resumeStorageId: profile?.resumeStorageId,
      indexReady: sync?.status === "ready",
    };
  },
});

/** The names the Twin's tools accept, so it can't point at something hidden. */
export const site = internalQuery({
  args: {},
  returns: v.object({
    projects: v.array(v.object({ slug: v.string(), title: v.string() })),
    services: v.array(v.string()),
    hasHowIWork: v.boolean(),
  }),
  handler: async (ctx) => {
    const [projects, services, howIWork] = await Promise.all([
      ctx.db
        .query("projects")
        .withIndex("by_published_and_order", (q) => q.eq("published", true))
        .take(MAX_LISTED),
      ctx.db.query("services").withIndex("by_order").take(MAX_LISTED),
      ctx.db.query("howIWork").first(),
    ]);
    return {
      projects: projects.map(({ slug, title }) => ({ slug, title })),
      services: services.map(({ title }) => title),
      hasHowIWork: finishedSteps(howIWork).length > 0,
    };
  },
});

/** Published documents the index finds by meaning, best first. */
async function rankByMeaning(
  ctx: ActionCtx,
  query: string,
  docs: TwinDoc[],
  resumeStorageId: string | undefined,
): Promise<TwinDoc[]> {
  const { results, entries } = await rag.search(ctx, {
    namespace: TWIN_NAMESPACE,
    query,
    limit: MAX_RESULTS * 3,
  });
  const found = new Map<string, TwinDoc>();
  for (const result of results) {
    const entry = entries.find(({ entryId }) => entryId === result.entryId);
    const key = entry?.key;
    if (!key || found.has(key)) continue;
    const doc = docs.find((candidate) => candidate.key === key);
    if (doc) {
      found.set(key, doc);
    } else if (
      // The PDF's words exist only in the index, so check it is still in use.
      resumeStorageId &&
      entry.metadata?.sourceType === "resume" &&
      entry.metadata.sourceId === resumeStorageId
    ) {
      found.set(key, {
        key,
        title: "Résumé",
        sourceType: "resume",
        sourceId: resumeStorageId,
        text: result.content.map(({ text }) => text).join("\n"),
      });
    }
  }
  return [...found.values()];
}

export type TwinResult = Pick<
  TwinDoc,
  "title" | "sourceType" | "text" | "projectSlug"
>;

/**
 * Search for both Twins. It matches by words and, while the free search model
 * is up, by meaning too. It returns published content only.
 */
export async function searchPublished(
  ctx: ActionCtx,
  query: string,
): Promise<TwinResult[]> {
  const { docs, resumeStorageId, indexReady } = await ctx.runQuery(
    internal.twinSearch.published,
    {},
  );
  const rankings = [rankByWords(docs, query)];
  if (indexReady) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    rankings.push(
      await Promise.race([
        rankByMeaning(ctx, query, docs, resumeStorageId).catch((error) => {
          console.warn("[twin] Searching by words only:", error);
          return [];
        }),
        new Promise<TwinDoc[]>((resolve) => {
          timer = setTimeout(() => resolve([]), INDEX_TIMEOUT_MS);
        }),
      ]),
    );
    clearTimeout(timer);
  }

  // A document near the top of either list wins; one in both wins sooner.
  const scores = new Map<string, { doc: TwinDoc; score: number }>();
  for (const ranking of rankings) {
    ranking.forEach((doc, place) => {
      const score = (scores.get(doc.key)?.score ?? 0) + 1 / (10 + place);
      scores.set(doc.key, { doc, score });
    });
  }
  const best = [...scores.values()]
    .sort((a, b) => b.score - a.score)
    .map(({ doc }) => doc);
  // "Who are you?" matches no particular word, so start with the basics.
  const basics = docs.filter(({ sourceType }) =>
    ["profile", "about"].includes(sourceType),
  );
  return (best.length > 0 ? best : basics)
    .slice(0, MAX_RESULTS)
    .map(({ title, sourceType, text, projectSlug }) => ({
      title,
      sourceType,
      text: text.slice(0, MAX_TEXT_LENGTH),
      ...(projectSlug && { projectSlug }),
    }));
}

/** Owner only: what the Twin would find for a question. */
export const tryOut = action({
  args: { query: v.string() },
  returns: v.array(
    v.object({ title: v.string(), sourceType: v.string(), text: v.string() }),
  ),
  handler: async (ctx, { query }) => {
    await assertOwner(ctx);
    const results = await searchPublished(ctx, query);
    return results.map(({ title, sourceType, text }) => ({
      title,
      sourceType,
      text,
    }));
  },
});
