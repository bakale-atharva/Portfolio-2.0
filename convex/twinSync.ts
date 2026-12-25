import { defaultChunker, vEntryId } from "@convex-dev/rag";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import { rag, type RagSourceType, TWIN_NAMESPACE } from "./rag";

const MAX_ITEMS = 200;

export const getPortfolioSyncPayload = internalQuery({
  args: {},
  handler: async (ctx) => {
    const [profile, hero, about] = await Promise.all([
      ctx.db.query("profile").first(),
      ctx.db.query("hero").first(),
      ctx.db.query("about").first(),
    ]);

    const [metrics, projects, services, skillGroups, socialLinks, notes] =
      await Promise.all([
        ctx.db.query("metrics").withIndex("by_order").take(MAX_ITEMS),
        ctx.db
          .query("projects")
          .withIndex("by_published_and_order", (q) => q.eq("published", true))
          .take(MAX_ITEMS),
        ctx.db.query("services").withIndex("by_order").take(MAX_ITEMS),
        ctx.db.query("skillGroups").withIndex("by_order").take(MAX_ITEMS),
        ctx.db.query("socialLinks").withIndex("by_order").take(MAX_ITEMS),
        ctx.db
          .query("knowledgeNotes")
          .withIndex("by_updated_at")
          .take(MAX_ITEMS),
      ]);

    return {
      profile,
      hero,
      about,
      metrics: metrics.map((metric) =>
        metric.countsProjects
          ? { ...metric, value: String(projects.length) }
          : metric,
      ),
      projects,
      services,
      skillGroups,
      socialLinks,
      notes: notes.filter((n) => n.published),
    };
  },
});

export const updateSyncState = internalMutation({
  args: {
    status: v.union(
      v.literal("idle"),
      v.literal("syncing"),
      v.literal("ready"),
      v.literal("error"),
    ),
    chunkCount: v.optional(v.number()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("twinSyncState").first();
    const patch = {
      status: args.status,
      lastSyncedAt: Date.now(),
      chunkCount: args.chunkCount ?? existing?.chunkCount ?? 0,
      error: args.error,
    };
    if (existing) {
      await ctx.db.patch(existing._id, patch);
    } else {
      await ctx.db.insert("twinSyncState", patch);
    }
  },
});

export const markNoteRagEntry = internalMutation({
  args: {
    noteId: v.id("knowledgeNotes"),
    ragEntryId: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.noteId, { ragEntryId: args.ragEntryId });
  },
});

export const deleteRagEntry = internalAction({
  args: { entryId: vEntryId },
  handler: async (ctx, args) => {
    await rag.delete(ctx, { entryId: args.entryId });
  },
});

export const syncPortfolioToRag = internalAction({
  args: {},
  handler: async (ctx) => {
    await ctx.runMutation(internal.twinSync.updateSyncState, {
      status: "syncing",
    });

    try {
      const data = await ctx.runQuery(
        internal.twinSync.getPortfolioSyncPayload,
        {},
      );
      let totalChunks = 0;

      const indexDoc = async (
        key: string,
        title: string,
        sourceType: RagSourceType,
        sourceId: string,
        text: string,
      ) => {
        const trimmed = text.trim();
        if (!trimmed) return null;
        const chunks = defaultChunker(trimmed);
        totalChunks += chunks.length;
        const { entryId } = await rag.add(ctx, {
          namespace: TWIN_NAMESPACE,
          key,
          title,
          chunks,
          filterValues: [
            { name: "sourceType", value: sourceType },
            { name: "sourceId", value: sourceId },
          ],
          metadata: { sourceType, sourceId, title },
        });
        return entryId;
      };

      if (data.profile) {
        const p = data.profile;
        const socials = data.socialLinks
          .map((s) => `- ${s.name}: ${s.url}`)
          .join("\n");
        const heroStats = data.hero?.panel.stats
          .map((s) => `- ${s.label}: ${s.value}`)
          .join("\n");
        await indexDoc(
          "portfolio:profile",
          `${p.name} — Profile & Contact`,
          "profile",
          "profile",
          [
            `# ${p.name} (${p.role})`,
            p.tagline,
            "",
            p.bio,
            "",
            `- Location: ${p.location}`,
            `- Availability: ${p.availability}`,
            `- Email: ${p.email}`,
            socials ? `\n## Social Links\n${socials}` : "",
            heroStats ? `\n## Key Highlights\n${heroStats}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        );
      }

      if (data.about) {
        const a = data.about;
        const strengths = a.strengths
          .map((s) => `- **${s.title}**: ${s.description}`)
          .join("\n");
        await indexDoc(
          "portfolio:about",
          "About & Philosophy",
          "about",
          "about",
          [
            `# ${a.heading}`,
            a.intro,
            "",
            `## ${a.philosophyLabel}`,
            a.philosophy,
            "",
            `## ${a.strengthsLabel}`,
            strengths,
            "",
            `Availability Note: ${a.availabilityNote}`,
          ].join("\n"),
        );
      }

      if (data.services.length > 0) {
        const servicesText = data.services
          .map(
            (s) =>
              `## ${s.title}\n${s.description}\nDeliverables:\n${s.deliverables.map((d) => `- ${d}`).join("\n")}`,
          )
          .join("\n\n");
        await indexDoc(
          "portfolio:services",
          "Services & Capabilities",
          "service",
          "services",
          `# Services & Capabilities\n\n${servicesText}`,
        );
      }

      if (data.skillGroups.length > 0) {
        const skillsText = data.skillGroups
          .map((g) => `## ${g.category}\n${g.skills.join(", ")}`)
          .join("\n\n");
        await indexDoc(
          "portfolio:skills",
          "Technical Skills & Stack",
          "skill",
          "skills",
          `# Technical Skills & Stack\n\n${skillsText}`,
        );
      }

      if (data.metrics.length > 0) {
        const metricsText = data.metrics
          .map((m) => `- **${m.value}** (${m.label}): ${m.description}`)
          .join("\n");
        await indexDoc(
          "portfolio:metrics",
          "Metrics & Proof",
          "metric",
          "metrics",
          `# Metrics & Proof\n\n${metricsText}`,
        );
      }

      for (const project of data.projects) {
        await indexDoc(
          `project:${project._id}`,
          `Project: ${project.title}`,
          "project",
          project._id,
          [
            `# Project: ${project.title}`,
            `- Role: ${project.role}`,
            `- Year: ${project.year}`,
            `- Technologies: ${project.technologies.join(", ")}`,
            project.categories?.length
              ? `- Categories: ${project.categories.join(", ")}`
              : "",
            project.liveUrl ? `- Live URL: ${project.liveUrl}` : "",
            project.githubUrl ? `- GitHub URL: ${project.githubUrl}` : "",
            "",
            project.summary,
          ]
            .filter(Boolean)
            .join("\n"),
        );
      }

      for (const note of data.notes) {
        const entryId = await indexDoc(
          `note:${note._id}`,
          note.title,
          "note",
          note._id,
          `# ${note.title}\nCategory: ${note.category}\n\n${note.content}`,
        );
        if (entryId && entryId !== note.ragEntryId) {
          await ctx.runMutation(internal.twinSync.markNoteRagEntry, {
            noteId: note._id,
            ragEntryId: entryId,
          });
        }
      }

      if (data.profile?.resumeStorageId) {
        const resumeChunks: number = await ctx.runAction(
          internal.twinSyncNode.syncResumePdfToRag,
          { storageId: data.profile.resumeStorageId },
        );
        totalChunks += resumeChunks;
      }

      await ctx.runMutation(internal.twinSync.updateSyncState, {
        status: "ready",
        chunkCount: totalChunks,
      });
    } catch (err) {
      await ctx.runMutation(internal.twinSync.updateSyncState, {
        status: "error",
        error: err instanceof Error ? err.message : "Unknown sync error",
      });
      throw err;
    }
  },
});
