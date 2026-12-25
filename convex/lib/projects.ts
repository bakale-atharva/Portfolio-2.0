import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { Project } from "../validators";

/**
 * An uploaded file wins over the seeded `public/` path, but a storage id whose
 * file has been deleted falls back rather than rendering a broken image.
 */
export async function resolveStorageUrl(
  ctx: QueryCtx,
  storageId: Id<"_storage"> | undefined,
  fallback: string,
): Promise<string> {
  if (!storageId) return fallback;
  return (await ctx.storage.getUrl(storageId)) ?? fallback;
}

export async function toProject(
  ctx: QueryCtx,
  doc: Doc<"projects">,
): Promise<Project> {
  return {
    slug: doc.slug,
    title: doc.title,
    summary: doc.summary,
    role: doc.role,
    year: doc.year,
    technologies: doc.technologies,
    categories: doc.categories ?? [],
    image: await resolveStorageUrl(ctx, doc.imageStorageId, doc.image),
    liveUrl: doc.liveUrl,
    githubUrl: doc.githubUrl,
    layout: doc.layout,
  };
}
