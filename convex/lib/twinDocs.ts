import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { RagSourceType } from "../rag";

/** One thing the Twin can look up. */
export type TwinDoc = {
  /** Also its key in the search index. */
  key: string;
  title: string;
  sourceType: RagSourceType;
  sourceId: string;
  text: string;
  /** Set for a published project, so the Twin can show its card. */
  projectSlug?: string;
};

const MAX_ITEMS = 200;

const lines = (...parts: (string | false | undefined)[]) =>
  parts.filter(Boolean).join("\n");
const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");

function profileDoc(
  profile: Doc<"profile">,
  hero: Doc<"hero"> | null,
  socialLinks: Doc<"socialLinks">[],
): TwinDoc {
  return {
    key: "portfolio:profile",
    title: `${profile.name}: profile and contact`,
    sourceType: "profile",
    sourceId: "profile",
    text: lines(
      `# ${profile.name} (${profile.role})`,
      profile.tagline,
      profile.bio,
      `Location: ${profile.location}`,
      `Availability: ${profile.availability}`,
      `Email: ${profile.email}`,
      ...socialLinks.map((link) => `${link.name}: ${link.url}`),
      ...(hero?.panel.stats ?? []).map((s) => `${s.label}: ${s.value}`),
    ),
  };
}

function aboutDoc(about: Doc<"about">): TwinDoc {
  return {
    key: "portfolio:about",
    title: "About",
    sourceType: "about",
    sourceId: "about",
    text: lines(
      `# ${about.heading}`,
      about.intro,
      `## ${about.philosophyLabel}`,
      about.philosophy,
      `## ${about.strengthsLabel}`,
      list(about.strengths.map((s) => `${s.title}: ${s.description}`)),
      `Availability: ${about.availabilityNote}`,
    ),
  };
}

function projectDoc(project: Doc<"projects">): TwinDoc {
  return {
    key: `project:${project._id}`,
    title: `Project: ${project.title}`,
    sourceType: "project",
    sourceId: project._id,
    projectSlug: project.slug,
    text: lines(
      `# Project: ${project.title}`,
      `Role: ${project.role}`,
      `Year: ${project.year}`,
      `Technologies: ${project.technologies.join(", ")}`,
      !!project.categories?.length &&
        `Categories: ${project.categories.join(", ")}`,
      !!project.liveUrl && `Live: ${project.liveUrl}`,
      !!project.githubUrl && `Code: ${project.githubUrl}`,
      project.summary,
    ),
  };
}

/**
 * Everything the Twin may talk about, read from what is published right now.
 * The search index only helps to rank these, so something unpublished or
 * edited a second ago is never quoted from an old copy.
 */
export async function readTwinDocs(ctx: QueryCtx): Promise<TwinDoc[]> {
  const [
    profile,
    hero,
    about,
    metrics,
    projects,
    services,
    skillGroups,
    socialLinks,
    notes,
  ] = await Promise.all([
    ctx.db.query("profile").first(),
    ctx.db.query("hero").first(),
    ctx.db.query("about").first(),
    ctx.db.query("metrics").withIndex("by_order").take(MAX_ITEMS),
    ctx.db
      .query("projects")
      .withIndex("by_published_and_order", (q) => q.eq("published", true))
      .take(MAX_ITEMS),
    ctx.db.query("services").withIndex("by_order").take(MAX_ITEMS),
    ctx.db.query("skillGroups").withIndex("by_order").take(MAX_ITEMS),
    ctx.db.query("socialLinks").withIndex("by_order").take(MAX_ITEMS),
    ctx.db.query("knowledgeNotes").withIndex("by_updated_at").take(MAX_ITEMS),
  ]);

  const docs: TwinDoc[] = [];
  if (profile) docs.push(profileDoc(profile, hero, socialLinks));
  if (about) docs.push(aboutDoc(about));
  if (services.length > 0) {
    docs.push({
      key: "portfolio:services",
      title: "Services",
      sourceType: "service",
      sourceId: "services",
      text: services
        .map((s) => lines(`## ${s.title}`, s.description, list(s.deliverables)))
        .join("\n"),
    });
  }
  if (skillGroups.length > 0) {
    docs.push({
      key: "portfolio:skills",
      title: "Skills and stack",
      sourceType: "skill",
      sourceId: "skills",
      text: skillGroups
        .map((group) => `${group.category}: ${group.skills.join(", ")}`)
        .join("\n"),
    });
  }
  if (metrics.length > 0) {
    docs.push({
      key: "portfolio:metrics",
      title: "Numbers and proof",
      sourceType: "metric",
      sourceId: "metrics",
      text: metrics
        .map((metric) => {
          const value = metric.countsProjects
            ? String(projects.length)
            : metric.value;
          return `${metric.label}: ${value}. ${metric.description}`;
        })
        .join("\n"),
    });
  }
  if (projects.length > 0) {
    docs.push({
      key: "portfolio:projects",
      title: "All projects",
      sourceType: "project",
      sourceId: "projects",
      text: projects
        .map((p) => `${p.title} (${p.year}): ${p.technologies.join(", ")}`)
        .join("\n"),
    });
  }
  docs.push(...projects.map(projectDoc));
  for (const note of notes) {
    if (!note.published) continue;
    docs.push({
      key: `note:${note._id}`,
      title: note.title,
      sourceType: "note",
      sourceId: note._id,
      text: lines(`# ${note.title}`, `Category: ${note.category}`, note.content),
    });
  }
  return docs;
}

const COMMON_WORDS = new Set(
  "a about all am an and any are as at be been but by can could did do does for from get give had has have he her him his how i if in is it its know like make many me more most my of on one or our out please she show so some tell than that the their them there they this to use used using want was we were what when where which who whose why will with work would you your atharva bakale".split(
    " ",
  ),
);

/** "Projects" and "project" should match, and so should "Next.js" and "nextjs". */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/(\w)\.(js|ts|io)\b/g, "$1$2")
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter((word) => word.length > 1 && !COMMON_WORDS.has(word))
    .map((word) => (word.length > 3 ? word.replace(/(?<!s)s$/, "") : word));
}

/** Best match first. A rarer word counts for more, and so does one in a title. */
export function rankByWords(docs: TwinDoc[], query: string): TwinDoc[] {
  const wanted = [...new Set(words(query))];
  const pages = docs.map((doc) => ({
    doc,
    title: new Set(words(doc.title)),
    text: new Set(words(doc.text)),
  }));
  const weights = wanted.map((word) => {
    const found = pages.filter((p) => p.title.has(word) || p.text.has(word));
    // A word on nearly every page, such as "project", says very little.
    return found.length === 0
      ? 0
      : Math.log((docs.length + 1) / (found.length + 0.5));
  });
  return pages
    .map(({ doc, title, text }) => ({
      doc,
      score: wanted.reduce((sum, word, i) => {
        const hits = (text.has(word) ? 1 : 0) + (title.has(word) ? 2 : 0);
        return sum + hits * weights[i];
      }, 0),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ doc }) => doc);
}
