// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const project = {
  slug: "atlas",
  title: "Atlas",
  summary: "A map.",
  role: "Developer",
  year: "2026",
  technologies: ["TypeScript"],
  image: "",
  liveUrl: "",
  githubUrl: null,
  layout: "standard" as const,
};
const study = {
  problem: "Maps go out of date.",
  audience: "Walkers",
  role: "Sole developer",
  constraints: ["No budget"],
  diagram: { caption: "", nodes: [], links: [] },
  decisions: [{ title: "Tiles", choice: "Vector", tradeoff: "Heavier" }],
  outcome: "It works.",
  nextSteps: "Offline maps.",
  screenshots: [],
};

async function setup({ projectPublished = true } = {}) {
  const t = convexTest(schema, modules);
  const projectId = await t.run((ctx) =>
    ctx.db.insert("projects", {
      ...project,
      order: 0,
      published: projectPublished,
    }),
  );
  return {
    t,
    projectId,
    owner: t.withIdentity({ email: "owner@example.com" }),
    stranger: t.withIdentity({ email: "stranger@example.com" }),
  };
}

beforeEach(() => vi.stubEnv("OWNER_EMAILS", "owner@example.com"));

describe("case studies", () => {
  it("keeps a draft from everyone but the owner", async () => {
    const { t, owner, stranger, projectId } = await setup();
    await owner.mutation(api.caseStudies.save, { projectId, ...study });

    for (const visitor of [t, stranger]) {
      expect(
        await visitor.query(api.caseStudies.getPublished, { slug: "atlas" }),
      ).toBeNull();
      await expect(visitor.query(api.caseStudies.list, {})).rejects.toThrow();
      await expect(
        visitor.query(api.caseStudies.getPreview, { slug: "atlas" }),
      ).rejects.toThrow();
    }
    expect(
      await owner.query(api.caseStudies.getPreview, { slug: "atlas" }),
    ).toMatchObject({ project: { title: "Atlas" }, study });
  });

  it("shows a published case study without the owner's notes", async () => {
    const { t, owner, projectId } = await setup();
    const id = await owner.mutation(api.caseStudies.save, {
      projectId,
      ...study,
    });
    await t.run((ctx) =>
      ctx.db.patch("caseStudies", id, {
        sources: [{ claim: "Private note", file: "a.ts" }],
      }),
    );
    await owner.mutation(api.caseStudies.setPublished, {
      projectId,
      published: true,
    });
    expect(
      await t.query(api.caseStudies.getPublished, { slug: "atlas" }),
    ).toEqual(study);

    await owner.mutation(api.caseStudies.setPublished, {
      projectId,
      published: false,
    });
    expect(
      await t.query(api.caseStudies.getPublished, { slug: "atlas" }),
    ).toBeNull();
  });

  it("hides a published case study while its project is unpublished", async () => {
    const { t, owner, projectId } = await setup({ projectPublished: false });
    await owner.mutation(api.caseStudies.save, { projectId, ...study });
    await owner.mutation(api.caseStudies.setPublished, {
      projectId,
      published: true,
    });
    expect(
      await t.query(api.caseStudies.getPublished, { slug: "atlas" }),
    ).toBeNull();
  });

  it("lists which projects have one, without giving away drafts", async () => {
    const { t, owner } = await setup();
    await t.mutation(internal.seed.seedPortfolio, {});
    const [{ _id: projectId, slug }] = await owner.query(
      api.admin.listProjectsAdmin,
      {},
    );
    const slugs = async () =>
      (await t.query(api.portfolio.getPublishedContent, {}))?.caseStudySlugs;
    await owner.mutation(api.caseStudies.save, { projectId, ...study });
    expect(await slugs()).toEqual([]);
    await owner.mutation(api.caseStudies.setPublished, {
      projectId,
      published: true,
    });
    expect(await slugs()).toEqual([slug]);
  });

  it("refuses edits from anyone but the owner", async () => {
    const { t, stranger, projectId } = await setup();
    for (const visitor of [t, stranger]) {
      await expect(
        visitor.mutation(api.caseStudies.save, { projectId, ...study }),
      ).rejects.toThrow();
      await expect(
        visitor.mutation(api.caseStudies.setPublished, {
          projectId,
          published: true,
        }),
      ).rejects.toThrow();
    }
  });

  it("keeps one row per project and won't publish an empty one", async () => {
    const { owner, projectId } = await setup();
    await owner.mutation(api.caseStudies.save, { projectId, ...study });
    await owner.mutation(api.caseStudies.save, {
      projectId,
      ...study,
      problem: " ",
    });
    expect(await owner.query(api.caseStudies.list, {})).toHaveLength(1);
    await expect(
      owner.mutation(api.caseStudies.setPublished, {
        projectId,
        published: true,
      }),
    ).rejects.toThrow("Describe the problem");
  });

  it("goes when its project is deleted", async () => {
    const { owner, projectId } = await setup();
    await owner.mutation(api.caseStudies.save, { projectId, ...study });
    await owner.mutation(api.portfolio.removeProject, { id: projectId });
    expect(await owner.query(api.caseStudies.list, {})).toEqual([]);
  });
});
