import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

/** A project's case study, drafts included. Check `published` before showing it. */
export async function findCaseStudy(ctx: QueryCtx, projectId: Id<"projects">) {
  return await ctx.db
    .query("caseStudies")
    .withIndex("by_project", (q) => q.eq("projectId", projectId))
    .unique();
}
