import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { assertOwner } from "./lib/owner";
import { resolveStorageUrl, toProject } from "./lib/projects";
import schema from "./schema";
import {
  caseStudyScreenshotFields,
  caseStudyTextFields,
  caseStudyValidator,
  projectValidator,
  type CaseStudy,
} from "./validators";

const MAX_CASE_STUDIES = 200;
/** Slugs are meant to be unique; this only bounds the read if they aren't. */
const MAX_SLUG_MATCHES = 10;

const screenshotInput = v.object({
  ...caseStudyScreenshotFields,
  storageId: v.optional(v.id("_storage")),
});

async function findBySlug(ctx: QueryCtx, slug: string) {
  return await ctx.db
    .query("projects")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .take(MAX_SLUG_MATCHES);
}

async function findByProject(ctx: QueryCtx, projectId: Id<"projects">) {
  return await ctx.db
    .query("caseStudies")
    .withIndex("by_project", (q) => q.eq("projectId", projectId))
    .unique();
}

/**
 * Picks the public fields by name, so the review notes in `sources` and the
 * storage ids can't reach a visitor by accident.
 */
async function toCaseStudy(
  ctx: QueryCtx,
  doc: Doc<"caseStudies">,
): Promise<CaseStudy> {
  const screenshots = await Promise.all(
    doc.screenshots.map(async ({ image, alt, caption, storageId }) => ({
      image: await resolveStorageUrl(ctx, storageId, image),
      alt,
      caption,
    })),
  );
  return {
    problem: doc.problem,
    audience: doc.audience,
    role: doc.role,
    constraints: doc.constraints,
    diagram: doc.diagram,
    decisions: doc.decisions,
    outcome: doc.outcome,
    nextSteps: doc.nextSteps,
    // A picture whose upload was deleted has no address left to show.
    screenshots: screenshots.filter((shot) => shot.image !== ""),
  };
}

/**
 * The published case study for a published project, or `null`. A draft, an
 * unpublished project and an unknown slug all look the same from outside.
 */
export const getPublished = query({
  args: { slug: v.string() },
  returns: v.union(caseStudyValidator, v.null()),
  handler: async (ctx, args) => {
    const matches = await findBySlug(ctx, args.slug);
    const project = matches.find((match) => match.published);
    if (!project) return null;
    const doc = await findByProject(ctx, project._id);
    return doc?.published ? await toCaseStudy(ctx, doc) : null;
  },
});

/** Owner only: every case study, drafts and review notes included. */
export const list = query({
  args: {},
  returns: v.array(schema.doc("caseStudies")),
  handler: async (ctx) => {
    await assertOwner(ctx);
    return await ctx.db.query("caseStudies").take(MAX_CASE_STUDIES);
  },
});

/** Owner only: a project's page as visitors would see it once published. */
export const getPreview = query({
  args: { slug: v.string() },
  returns: v.union(
    v.object({
      project: projectValidator,
      study: v.union(caseStudyValidator, v.null()),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    await assertOwner(ctx);
    const [project] = await findBySlug(ctx, args.slug);
    if (!project) return null;
    const doc = await findByProject(ctx, project._id);
    return {
      project: await toProject(ctx, project),
      study: doc ? await toCaseStudy(ctx, doc) : null,
    };
  },
});

/** Creates the project's case study as a draft, or updates the one it has. */
export const save = mutation({
  args: {
    projectId: v.id("projects"),
    ...caseStudyTextFields,
    screenshots: v.array(screenshotInput),
  },
  returns: v.id("caseStudies"),
  handler: async (ctx, args) => {
    await assertOwner(ctx);
    if (!(await ctx.db.get("projects", args.projectId))) {
      throw new ConvexError("That project no longer exists.");
    }
    const existing = await findByProject(ctx, args.projectId);
    const editedAt = Date.now();
    if (existing) {
      await ctx.db.patch("caseStudies", existing._id, { ...args, editedAt });
      return existing._id;
    }
    return await ctx.db.insert("caseStudies", {
      ...args,
      published: false,
      editedAt,
    });
  },
});

export const setPublished = mutation({
  args: { projectId: v.id("projects"), published: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await assertOwner(ctx);
    const doc = await findByProject(ctx, args.projectId);
    if (!doc) throw new ConvexError("Save the case study before publishing it.");
    if (args.published && !doc.problem.trim()) {
      throw new ConvexError("Describe the problem before publishing.");
    }
    await ctx.db.patch("caseStudies", doc._id, {
      published: args.published,
      editedAt: Date.now(),
    });
    await ctx.scheduler.runAfter(0, internal.twinSync.syncPortfolioToRag, {});
    return null;
  },
});
