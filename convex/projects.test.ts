// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const project = {
  slug: "atlas",
  title: "Atlas",
  summary: "",
  role: "",
  year: "2026",
  technologies: [],
  image: "",
  liveUrl: "",
  githubUrl: null,
  layout: "standard" as const,
};

beforeEach(() => vi.stubEnv("OWNER_EMAILS", "owner@example.com"));

describe("project slugs", () => {
  it("gives every project its own address", async () => {
    const owner = convexTest(schema, modules).withIdentity({
      email: "owner@example.com",
    });
    const first = await owner.mutation(api.portfolio.createProject, project);
    const second = await owner.mutation(api.portfolio.createProject, project);
    const rows = await owner.query(api.admin.listProjectsAdmin, {});
    expect(rows.map((row) => row.slug)).toEqual(["atlas", "atlas-2"]);

    await owner.mutation(api.portfolio.updateProject, { id: first, ...project });
    await expect(
      owner.mutation(api.portfolio.updateProject, { id: second, ...project }),
    ).rejects.toThrow("already uses that slug");
    for (const slug of ["", "Atlas", "a b", "a/b", "-a", "a--b"]) {
      await expect(
        owner.mutation(api.portfolio.updateProject, {
          id: second,
          ...project,
          slug,
        }),
      ).rejects.toThrow("small letters");
    }
  });
});

it("offers a résumé file only when there is one", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.seedPortfolio, {});
  const url = async () =>
    (await t.query(api.portfolio.getPublishedContent, {}))?.profile.resumeUrl;
  const set = (fields: object) =>
    t.run(async (ctx) => {
      const profile = await ctx.db.query("profile").first();
      await ctx.db.patch("profile", profile!._id, fields);
    });

  // Seeded with "/resume.pdf", a file nobody has added.
  expect(await url()).toBe("");
  await set({ resumeUrl: "https://example.com/cv.pdf" });
  expect(await url()).toBe("https://example.com/cv.pdf");
  const file = await t.run((ctx) => ctx.storage.store(new Blob(["pdf"])));
  await set({ resumeUrl: "/resume.pdf", resumeStorageId: file });
  expect(await url()).toMatch(/^https?:/);
});

it("counts published projects for a metric that asks for it", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.seedPortfolio, {});
  const owner = t.withIdentity({ email: "owner@example.com" });
  await owner.mutation(api.portfolio.createMetric, {
    value: "old",
    label: "Projects",
    description: "",
    countsProjects: true,
  });
  const read = async () => {
    const content = await t.query(api.portfolio.getPublishedContent, {});
    return { metric: content?.metrics.at(-1), count: content?.projects.length };
  };
  const before = await read();
  expect(before.metric).toEqual({
    value: String(before.count),
    label: "Projects",
    description: "",
  });
  const id = await owner.mutation(api.portfolio.createProject, project);
  await t.run((ctx) => ctx.db.patch("projects", id, { published: true }));
  expect((await read()).metric?.value).toBe(String(before.count! + 1));
});

describe("unpublished projects", () => {
  it("never reach visitors, whichever way they ask", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.seed.seedPortfolio, {});
    const slugs = async () => {
      const content = await t.query(api.portfolio.getPublishedContent, {});
      return content?.projects.map(({ slug }) => slug) ?? [];
    };
    const [first, ...others] = await slugs();
    await t.run(async (ctx) => {
      const row = await ctx.db
        .query("projects")
        .withIndex("by_slug", (q) => q.eq("slug", first))
        .unique();
      await ctx.db.patch("projects", row!._id, { published: false });
    });
    expect(await slugs()).toEqual(others);
    expect(
      await t.query(api.caseStudies.getPublished, { slug: first }),
    ).toBeNull();
  });
});
