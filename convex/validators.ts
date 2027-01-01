/**
 * Single source of truth for the portfolio content shape.
 *
 * These validators define both the database tables (see `schema.ts`) and the
 * public shape returned by `portfolio.getPublishedContent`. The app-facing
 * TypeScript types are inferred from them and re-exported by `lib/content.ts`,
 * so the schema and the component props can never drift apart.
 *
 * This module deliberately imports only from `convex/values` — no
 * `convex/server` — so it is safe to reference from anywhere in the app.
 */
import { type Infer, v } from "convex/values";

/**
 * `standard` renders the split image/detail card, alternating sides by
 * position. `showcase` renders the full-width tall variant.
 */
export const projectLayoutValidator = v.union(
  v.literal("standard"),
  v.literal("showcase"),
);

// --- Field groups -----------------------------------------------------------
// Declared as plain objects so a table definition can spread extra columns
// (order, published, storage ids) onto the public shape.

export const profileFields = {
  name: v.string(),
  monogram: v.string(),
  role: v.string(),
  tagline: v.string(),
  bio: v.string(),
  availability: v.string(),
  location: v.string(),
  email: v.string(),
  /** A PDF to download. Visitors get an empty string when there is no file. */
  resumeUrl: v.string(),
};

export const ctaLinkValidator = v.object({
  label: v.string(),
  href: v.string(),
});

export const heroFields = {
  headlineLead: v.string(),
  headlineAccent: v.string(),
  headlineTrail: v.string(),
  primaryCta: ctaLinkValidator,
  secondaryCta: ctaLinkValidator,
  panel: v.object({
    signal: v.string(),
    roleLabel: v.string(),
    roleStatus: v.string(),
    stats: v.array(
      v.object({
        label: v.string(),
        value: v.string(),
        /** Progress bar fill, 0-100. */
        progress: v.number(),
      }),
    ),
    badges: v.array(
      v.object({
        label: v.string(),
        value: v.string(),
        /** Render the value in the accent colour rather than the default ink. */
        emphasis: v.boolean(),
      }),
    ),
  }),
};

export const aboutFields = {
  sectionLabel: v.string(),
  heading: v.string(),
  intro: v.string(),
  cardHeading: v.string(),
  philosophyLabel: v.string(),
  philosophy: v.string(),
  strengthsLabel: v.string(),
  strengths: v.array(
    v.object({
      title: v.string(),
      description: v.string(),
    }),
  ),
  statusLabel: v.string(),
  availabilityNote: v.string(),
  resumeCtaLabel: v.string(),
  resumeNote: v.string(),
};

export const seoFields = {
  title: v.string(),
  description: v.string(),
  canonicalUrl: v.string(),
  ogImage: v.string(),
};

export const metricFields = {
  value: v.string(),
  label: v.string(),
  description: v.string(),
};

/** What the owner edits. Visitors only ever get the resulting `value`. */
export const metricInputFields = {
  ...metricFields,
  /** Show the number of published projects instead of the typed value. */
  countsProjects: v.optional(v.boolean()),
};

export const projectFields = {
  slug: v.string(),
  title: v.string(),
  summary: v.string(),
  role: v.string(),
  year: v.string(),
  technologies: v.array(v.string()),
  categories: v.optional(v.array(v.string())),
  /**
   * Public URL for the artwork. Either a path under `public/` or, once the
   * dashboard uploads land in Phase 3, a resolved Convex storage URL.
   */
  image: v.string(),
  liveUrl: v.string(),
  githubUrl: v.union(v.string(), v.null()),
  layout: projectLayoutValidator,
};

export const projectCategoryFields = {
  name: v.string(),
};

export const serviceFields = {
  id: v.string(),
  title: v.string(),
  description: v.string(),
  deliverables: v.array(v.string()),
  ctaText: v.string(),
  /** What the client is stuck on, in their words. */
  problem: v.optional(v.string()),
  /** Optional YouTube URL for a short demo of this service. */
  videoUrl: v.optional(v.string()),
  /** Projects that prove it. Visitors only ever see the published ones. */
  projectSlugs: v.optional(v.array(v.string())),
  questions: v.optional(
    v.array(v.object({ question: v.string(), answer: v.string() })),
  ),
};

/** The steps of a job, in order. */
export const howIWorkFields = {
  intro: v.string(),
  steps: v.array(v.object({ title: v.string(), description: v.string() })),
};

export const historyEntryValidator = v.object({
  title: v.string(),
  place: v.string(),
  period: v.string(),
  details: v.string(),
});

/** Work and education, newest first, for the résumé page. */
export const historyFields = {
  work: v.array(historyEntryValidator),
  education: v.array(historyEntryValidator),
};

export const skillGroupFields = {
  category: v.string(),
  skills: v.array(v.string()),
};

export const socialLinkFields = {
  name: v.string(),
  url: v.string(),
};

/** A picture in a case study, with the words that stand in for it. */
export const caseStudyScreenshotFields = {
  /** Public URL: a path under `public/`, or a resolved upload. */
  image: v.string(),
  alt: v.string(),
  caption: v.string(),
};

export const diagramValidator = v.object({
  /** One sentence saying what the diagram shows. */
  caption: v.string(),
  nodes: v.array(
    v.object({
      /** Referenced by `links`; never shown. */
      id: v.string(),
      label: v.string(),
      detail: v.string(),
    }),
  ),
  links: v.array(
    v.object({
      from: v.string(),
      to: v.string(),
      /** What travels along the line, or what it does. */
      label: v.string(),
    }),
  ),
});

export const decisionValidator = v.object({
  title: v.string(),
  choice: v.string(),
  /** What was given up. */
  tradeoff: v.string(),
});

/** Everything in a case study except its pictures, which the table extends. */
export const caseStudyTextFields = {
  problem: v.string(),
  audience: v.string(),
  role: v.string(),
  constraints: v.array(v.string()),
  diagram: diagramValidator,
  decisions: v.array(decisionValidator),
  outcome: v.string(),
  nextSteps: v.string(),
};

export const caseStudyFields = {
  ...caseStudyTextFields,
  screenshots: v.array(v.object(caseStudyScreenshotFields)),
};

/**
 * Which file in the project's repository supports a claim. For the owner's
 * review only: the public query never returns these.
 */
export const caseStudySourceValidator = v.object({
  claim: v.string(),
  file: v.string(),
});

export const alertChannelValidator = v.union(
  v.literal("email"),
  v.literal("telegram"),
  v.literal("discord"),
);
export const alertStatusValidator = v.union(
  v.literal("sending"),
  v.literal("sent"),
  v.literal("failed"),
  /** Skipped, because the channel had its share for the hour. */
  v.literal("limited"),
);

// --- Public object validators ----------------------------------------------

export const profileValidator = v.object(profileFields);
export const heroValidator = v.object(heroFields);
export const aboutValidator = v.object(aboutFields);
export const seoValidator = v.object(seoFields);
export const metricValidator = v.object(metricFields);
export const projectValidator = v.object(projectFields);
export const caseStudyValidator = v.object(caseStudyFields);
export const projectCategoryValidator = v.object(projectCategoryFields);
export const serviceValidator = v.object(serviceFields);
export const howIWorkValidator = v.object(howIWorkFields);
export const historyValidator = v.object(historyFields);
export const skillGroupValidator = v.object(skillGroupFields);
export const socialLinkValidator = v.object(socialLinkFields);

/** The complete payload rendered by the public page. */
export const portfolioContentValidator = v.object({
  profile: profileValidator,
  hero: heroValidator,
  about: aboutValidator,
  metrics: v.array(metricValidator),
  projects: v.array(projectValidator),
  projectCategories: v.optional(v.array(projectCategoryValidator)),
  /** Slugs of the published projects that have a published case study. */
  caseStudySlugs: v.optional(v.array(v.string())),
  services: v.array(serviceValidator),
  /** Missing until the owner has finished at least one step. */
  howIWork: v.optional(howIWorkValidator),
  history: historyValidator,
  skillGroups: v.array(skillGroupValidator),
  socialLinks: v.array(socialLinkValidator),
  seo: seoValidator,
});

// --- Inferred types ---------------------------------------------------------

export type Profile = Infer<typeof profileValidator>;
export type CtaLink = Infer<typeof ctaLinkValidator>;
export type HeroContent = Infer<typeof heroValidator>;
export type HeroPanelStat = HeroContent["panel"]["stats"][number];
export type HeroPanelBadge = HeroContent["panel"]["badges"][number];
export type AboutContent = Infer<typeof aboutValidator>;
export type Strength = AboutContent["strengths"][number];
export type Metric = Infer<typeof metricValidator>;
export type Project = Infer<typeof projectValidator>;
export type CaseStudy = Infer<typeof caseStudyValidator>;
export type CaseStudyDecision = Infer<typeof decisionValidator>;
export type CaseStudyDiagram = Infer<typeof diagramValidator>;
export type CaseStudyScreenshot = CaseStudy["screenshots"][number];
export type CaseStudySource = Infer<typeof caseStudySourceValidator>;
export type ProjectCategory = Infer<typeof projectCategoryValidator>;
export type ProjectLayout = Infer<typeof projectLayoutValidator>;
export type Service = Infer<typeof serviceValidator>;
export type HowIWorkContent = Infer<typeof howIWorkValidator>;
export type HistoryEntry = Infer<typeof historyEntryValidator>;
export type HistoryContent = Infer<typeof historyValidator>;
export type SkillGroup = Infer<typeof skillGroupValidator>;
export type SocialLink = Infer<typeof socialLinkValidator>;
export type SeoMetadata = Infer<typeof seoValidator>;
export type PortfolioContent = Infer<typeof portfolioContentValidator>;
