import { v } from "convex/values";
import { CASE_STUDY_DRAFTS } from "../content/case-studies";
import { internalMutation } from "./_generated/server";

/**
 * Loads the drafts in `content/case-studies/`, unpublished, for the owner to
 * review in the dashboard. Safe to run again: a case study the owner has saved
 * or published is left alone.
 *
 *   npx convex run caseStudyDrafts:load
 */
export const load = internalMutation({
  args: {},
  returns: v.array(
    v.object({
      slug: v.string(),
      result: v.union(
        v.literal("added"),
        v.literal("updated"),
        v.literal("kept"),
        v.literal("no project"),
      ),
    }),
  ),
  handler: async (ctx) => {
    const results: {
      slug: string;
      result: "added" | "updated" | "kept" | "no project";
    }[] = [];
    for (const { slug, ...draft } of CASE_STUDY_DRAFTS) {
      const project = await ctx.db
        .query("projects")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();
      if (!project) {
        results.push({ slug, result: "no project" });
        continue;
      }
      const existing = await ctx.db
        .query("caseStudies")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .unique();
      if (existing?.published || existing?.editedAt !== undefined) {
        results.push({ slug, result: "kept" });
      } else if (existing) {
        await ctx.db.patch("caseStudies", existing._id, draft);
        results.push({ slug, result: "updated" });
      } else {
        await ctx.db.insert("caseStudies", {
          ...draft,
          projectId: project._id,
          published: false,
        });
        results.push({ slug, result: "added" });
      }
    }
    return results;
  },
});
