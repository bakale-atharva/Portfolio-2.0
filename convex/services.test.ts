// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

beforeEach(() => vi.stubEnv("OWNER_EMAILS", "owner@example.com"));

const service = {
  id: "09",
  title: "Repairs",
  description: "Fixing things.",
  deliverables: ["A fix"],
  ctaText: "Ask",
};

it("shows a service's proof only while each project is published", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.seedPortfolio, {});
  const owner = t.withIdentity({ email: "owner@example.com" });
  const [shown] = await owner.query(api.admin.listProjectsAdmin, {});
  const hidden = await t.run(async (ctx) => {
    const { _id, _creationTime, ...copy } = shown;
    const slug = `${copy.slug}-draft`;
    await ctx.db.insert("projects", { ...copy, slug, published: false });
    return { slug };
  });
  const questions = [{ question: "How long?", answer: "It depends." }];
  await owner.mutation(api.portfolio.createService, {
    ...service,
    problem: "It broke.",
    projectSlugs: [hidden.slug, "never-existed", shown.slug],
    questions,
  });

  const content = await t.query(api.portfolio.getPublishedContent, {});
  expect(content?.services.at(-1)).toEqual({
    ...service,
    problem: "It broke.",
    projectSlugs: [shown.slug],
    questions,
  });
});

it("still accepts a service without the new fields", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.seedPortfolio, {});
  const owner = t.withIdentity({ email: "owner@example.com" });
  await owner.mutation(api.portfolio.createService, service);
  const content = await t.query(api.portfolio.getPublishedContent, {});
  expect(content?.services.at(-1)).toMatchObject(service);
});
