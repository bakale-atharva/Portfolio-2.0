import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, type MutationCtx } from "./_generated/server";

/**
 * Content changes the owner has approved, each with the text it was approved to
 * replace. Nothing goes in here before they say yes.
 */
type Change = {
  name: string;
  /**
   * Returns null when it is already done, a function that makes the change, or
   * the current text when the owner has edited it since approving.
   */
  plan: (
    ctx: MutationCtx,
  ) => Promise<null | (() => Promise<void>) | { found: string }>;
};

function replaceText(
  current: string,
  from: string,
  to: string,
  write: () => Promise<void>,
) {
  if (current === to) return null;
  return current.trim() === from ? write : { found: current };
}

const HEADLINE = {
  from: ["I build", "expressive", "digital experiences."],
  to: ["I design, build and", "rescue", "web, mobile and AI products."],
};

const REMOVED_METRICS = [
  { value: "8", label: "Leetcode Problems" },
  { value: "100%", label: "System Focus" },
];

const REMOVED_BADGES = [
  { label: "STATUS", value: "OPEN FOR Q3/Q4" },
  { label: "LATENCY", value: "< 10ms TARGET" },
];

const ADDED_SKILLS = [
  { category: "Backend & Edge", skills: ["Firebase", "Supabase"] },
  { category: "Workflow", skills: ["n8n"] },
];

export const APPROVED_CHANGES: Change[] = [
  {
    name: "headline",
    plan: async (ctx) => {
      const hero = await ctx.db.query("hero").first();
      if (!hero) return null;
      const [headlineLead, headlineAccent, headlineTrail] = HEADLINE.to;
      return replaceText(
        [hero.headlineLead, hero.headlineAccent, hero.headlineTrail]
          .map((part) => part.trim())
          .join(" "),
        HEADLINE.from.join(" "),
        HEADLINE.to.join(" "),
        () =>
          ctx.db.patch("hero", hero._id, {
            headlineLead,
            headlineAccent,
            headlineTrail,
          }),
      );
    },
  },
  {
    name: "tagline",
    plan: async (ctx) => {
      const profile = await ctx.db.query("profile").first();
      if (!profile) return null;
      const tagline =
        "Bring me an idea, or an app that keeps breaking. I'll get it working and live.";
      return replaceText(
        profile.tagline,
        "I build expressive digital experiences - from websites to digital products.",
        tagline,
        () => ctx.db.patch("profile", profile._id, { tagline }),
      );
    },
  },
  {
    name: "about heading",
    plan: async (ctx) => {
      const about = await ctx.db.query("about").first();
      if (!about) return null;
      const heading = "Who you'll work with";
      return replaceText(about.heading, "Engineering Assessment", heading, () =>
        ctx.db.patch("about", about._id, { heading }),
      );
    },
  },
  {
    name: "project count",
    plan: async (ctx) => {
      const metrics = await ctx.db.query("metrics").take(50);
      if (metrics.some((metric) => metric.countsProjects)) return null;
      const metric = metrics.find((row) => row.label === "Projects Shipped");
      if (!metric) return null;
      return replaceText(metric.value, "4+", "", () =>
        ctx.db.patch("metrics", metric._id, {
          label: "Published projects",
          countsProjects: true,
        }),
      );
    },
  },
  ...REMOVED_METRICS.map(
    ({ value, label }): Change => ({
      name: `remove "${value} ${label}"`,
      plan: async (ctx) => {
        const metrics = await ctx.db.query("metrics").take(50);
        const metric = metrics.find((row) => row.label === label);
        if (!metric) return null;
        return replaceText(metric.value, value, "", () =>
          ctx.db.delete("metrics", metric._id),
        );
      },
    }),
  ),
  ...REMOVED_BADGES.map(
    ({ label, value }): Change => ({
      name: `remove "${value}"`,
      plan: async (ctx) => {
        const hero = await ctx.db.query("hero").first();
        const badge = hero?.panel.badges.find((row) => row.label === label);
        if (!hero || !badge) return null;
        return replaceText(badge.value, value, "", async () => {
          // Read again: another change here may have removed a badge already.
          const latest = (await ctx.db.get("hero", hero._id))!;
          await ctx.db.patch("hero", hero._id, {
            panel: {
              ...latest.panel,
              badges: latest.panel.badges.filter((row) => row.label !== label),
            },
          });
        });
      },
    }),
  ),
  {
    name: "Resolvd spelling",
    plan: async (ctx) => {
      const from = "my AI support product Resolved.";
      const services = await ctx.db.query("services").take(50);
      const service = services.find((row) => row.description.includes(from));
      if (!service) return null;
      const description = service.description.replace(
        from,
        "my AI support product Resolvd.",
      );
      return () => ctx.db.patch("services", service._id, { description });
    },
  },
  {
    name: "Pipo AI role",
    plan: async (ctx) => {
      const project = await ctx.db
        .query("projects")
        .withIndex("by_slug", (q) => q.eq("slug", "pipoai"))
        .first();
      if (!project) return null;
      const role = "Full-Stack Developer";
      return replaceText(project.role, "Full-Stack Develop", role, () =>
        ctx.db.patch("projects", project._id, { role }),
      );
    },
  },
  ...ADDED_SKILLS.map(
    ({ category, skills }): Change => ({
      name: `add ${skills.join(" and ")}`,
      plan: async (ctx) => {
        const groups = await ctx.db.query("skillGroups").take(50);
        const listed = groups.flatMap((group) => group.skills);
        const missing = skills.filter((skill) => !listed.includes(skill));
        if (missing.length === 0) return null;
        const group = groups.find((row) => row.category === category);
        if (!group) return { found: `no "${category}" group` };
        return () =>
          ctx.db.patch("skillGroups", group._id, {
            skills: [...group.skills, ...missing],
          });
      },
    }),
  ),
];

/**
 * Run with `npx convex run approvedText:apply`. Changes everything or nothing:
 * if the owner has edited any of it since approving, their text stays. Returns
 * the names of the changes it made.
 */
export const apply = internalMutation({
  args: {},
  returns: v.array(v.string()),
  handler: async (ctx) => {
    const ready: { name: string; write: () => Promise<void> }[] = [];
    const edited: string[] = [];
    for (const { name, plan } of APPROVED_CHANGES) {
      const result = await plan(ctx);
      if (result === null) continue;
      if (typeof result === "function") ready.push({ name, write: result });
      else edited.push(`${name} is now "${result.found}"`);
    }
    if (edited.length > 0) {
      throw new ConvexError(
        `Nothing was changed. This is different from when it was approved: ${edited.join(", ")}.`,
      );
    }
    for (const { write } of ready) await write();
    if (ready.length > 0) {
      await ctx.scheduler.runAfter(0, internal.twinSync.syncPortfolioToRag, {});
    }
    return ready.map(({ name }) => name);
  },
});
