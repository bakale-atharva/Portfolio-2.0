import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  aboutFields,
  alertChannelValidator,
  alertStatusValidator,
  caseStudyScreenshotFields,
  caseStudySourceValidator,
  caseStudyTextFields,
  heroFields,
  historyFields,
  howIWorkFields,
  metricInputFields,
  profileFields,
  projectCategoryFields,
  projectFields,
  seoFields,
  serviceFields,
  skillGroupFields,
  socialLinkFields,
} from "./validators";

/**
 * The content model is normalized rather than one blob document, so list
 * sections can be added to, removed from, and reordered independently by the
 * dashboard without rewriting unrelated content.
 *
 * `profile`, `hero`, `about`, `seo`, `howIWork` and `history` are singletons — at most one row each,
 * read with `.first()`.
 *
 * List tables carry an explicit `order` column and are read through the
 * `by_order` index so display order is data, never insertion order.
 *
 * `*StorageId` columns are unused until the Phase 3 dashboard uploads land.
 * When set they take precedence over the sibling URL string, which lets the
 * seeded `public/` paths keep working until a real upload replaces them.
 */
export default defineSchema({
  profile: defineTable({
    ...profileFields,
    resumeStorageId: v.optional(v.id("_storage")),
  }),

  hero: defineTable(heroFields),

  about: defineTable(aboutFields),

  seo: defineTable(seoFields),

  metrics: defineTable({
    ...metricInputFields,
    order: v.number(),
  }).index("by_order", ["order"]),

  projects: defineTable({
    ...projectFields,
    order: v.number(),
    /** Unpublished projects stay editable in the dashboard but never render. */
    published: v.boolean(),
    imageStorageId: v.optional(v.id("_storage")),
  })
    .index("by_order", ["order"])
    .index("by_published_and_order", ["published", "order"])
    .index("by_slug", ["slug"]),

  /** The full write-up behind a project. At most one row per project. */
  caseStudies: defineTable({
    ...caseStudyTextFields,
    projectId: v.id("projects"),
    screenshots: v.array(
      v.object({
        ...caseStudyScreenshotFields,
        storageId: v.optional(v.id("_storage")),
      }),
    ),
    /** Drafts are readable by the owner only. */
    published: v.boolean(),
    sources: v.optional(v.array(caseStudySourceValidator)),
    /** Set once the owner saves, so loading drafts again can't undo their work. */
    editedAt: v.optional(v.number()),
  }).index("by_project", ["projectId"]),

  projectCategories: defineTable({
    ...projectCategoryFields,
    order: v.number(),
  }).index("by_order", ["order"]),

  services: defineTable({
    ...serviceFields,
    order: v.number(),
  }).index("by_order", ["order"]),

  howIWork: defineTable(howIWorkFields),

  history: defineTable(historyFields),

  skillGroups: defineTable({
    ...skillGroupFields,
    order: v.number(),
  }).index("by_order", ["order"]),

  socialLinks: defineTable({
    ...socialLinkFields,
    order: v.number(),
  }).index("by_order", ["order"]),

  /** Custom personal notes / Q&A context managed from the dashboard for AI Twin. */
  knowledgeNotes: defineTable({
    title: v.string(),
    category: v.string(),
    content: v.string(),
    published: v.boolean(),
    ragEntryId: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_updated_at", ["updatedAt"]),

  /** The dashboard's off switch for the Twin. At most one row. */
  twinSwitch: defineTable({ paused: v.boolean() }),

  /** Messages the Twin has accepted, one row a month. */
  twinUsage: defineTable({
    /** Such as "2026-12", in UTC. */
    month: v.string(),
    messages: v.number(),
  }).index("by_month", ["month"]),

  /** Chats with the first Twin. Nothing uses them; kept until the owner says to delete them. */
  twinThreads: defineTable({
    visitorId: v.string(),
    threadId: v.string(),
    lastMessageAt: v.number(),
    messageCount: v.number(),
  })
    .index("by_visitor", ["visitorId"])
    .index("by_thread", ["threadId"]),

  /** Contact form submissions. Only the owner can read them. */
  contactMessages: defineTable({
    name: v.string(),
    email: v.string(),
    message: v.string(),
    /** The service's title when it was sent, so later renames don't change it. */
    service: v.optional(v.string()),
    read: v.boolean(),
    /** How telling the owner went, one entry for each channel tried. */
    alerts: v.optional(
      v.array(
        v.object({
          channel: alertChannelValidator,
          status: alertStatusValidator,
          error: v.optional(v.string()),
        }),
      ),
    ),
  }),

  /** Singleton tracking the last RAG sync status for the dashboard. */
  twinSyncState: defineTable({
    lastSyncedAt: v.number(),
    chunkCount: v.number(),
    status: v.union(
      v.literal("idle"),
      v.literal("syncing"),
      v.literal("ready"),
      v.literal("error"),
    ),
    error: v.optional(v.string()),
  }),
});
