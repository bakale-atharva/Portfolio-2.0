// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

// The search index sync it schedules is not under test.
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

async function withOldText() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.seedPortfolio, {});
  await t.run(async (ctx) => {
    const hero = (await ctx.db.query("hero").first())!;
    await ctx.db.patch("hero", hero._id, {
      headlineLead: "I build",
      headlineAccent: "expressive",
      headlineTrail: "digital experiences.",
    });
    const metrics = await ctx.db.query("metrics").take(10);
    const shipped = metrics.find((row) => row.label === "Projects Shipped")!;
    await ctx.db.patch("metrics", shipped._id, { value: "4+" });
    await ctx.db.insert("metrics", {
      value: "8",
      label: "Leetcode Problems",
      description: "",
      order: 9,
    });
  });
  const content = async () =>
    (await t.query(api.portfolio.getPublishedContent, {}))!;
  const apply = () => t.mutation(internal.approvedText.apply, {});
  return { t, content, apply };
}

it("makes the approved changes once and leaves the rest alone", async () => {
  const { content, apply } = await withOldText();
  const before = await content();
  expect(await apply()).not.toEqual([]);
  const after = await content();

  const { headlineLead, headlineAccent, headlineTrail } = after.hero;
  expect(`${headlineLead} ${headlineAccent} ${headlineTrail}`).toBe(
    "I design, build and rescue web, mobile and AI products.",
  );
  expect(after.profile).toEqual({
    ...before.profile,
    tagline:
      "Bring me an idea, or an app that keeps breaking. I'll get it working and live.",
  });
  expect(after.about).toEqual({
    ...before.about,
    heading: "Who you'll work with",
  });
  expect(after.hero.panel).toEqual({ ...before.hero.panel, badges: [] });

  const labels = after.metrics.map((metric) => metric.label);
  expect(labels).toContain("Published projects");
  expect(labels).not.toContain("Leetcode Problems");
  expect(labels).not.toContain("System Focus");
  expect(
    after.metrics.find((metric) => metric.label === "Published projects")!.value,
  ).toBe(String(after.projects.length));

  const skills = after.skillGroups.flatMap((group) => group.skills);
  for (const skill of ["Firebase", "Supabase", "n8n"]) {
    expect(skills.filter((name) => name === skill)).toHaveLength(1);
  }
  expect(skills).not.toContain("Flutter");

  expect(await apply()).toEqual([]);
  expect(await content()).toEqual(after);
});

it("changes nothing when the owner has edited any of it since", async () => {
  const { t, content, apply } = await withOldText();
  await t.run(async (ctx) => {
    const about = (await ctx.db.query("about").first())!;
    await ctx.db.patch("about", about._id, { heading: "Hello" });
  });
  const before = await content();
  await expect(apply()).rejects.toThrow('about heading is now "Hello"');
  expect(await content()).toEqual(before);
});
