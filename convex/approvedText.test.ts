// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

// The search index sync it schedules is not under test.
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

async function withHeadline(accent: string) {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.seedPortfolio, {});
  const hero = () => t.run((ctx) => ctx.db.query("hero").first());
  const { _id } = (await hero())!;
  await t.run((ctx) =>
    ctx.db.patch("hero", _id, {
      headlineLead: "I build",
      headlineAccent: accent,
      headlineTrail: "digital experiences.",
    }),
  );
  const headline = async () => {
    const row = (await hero())!;
    return `${row.headlineLead} ${row.headlineAccent} ${row.headlineTrail}`;
  };
  return { t, hero, headline };
}

it("changes the headline and nothing else, once", async () => {
  const { t, hero, headline } = await withHeadline("expressive");
  const before = (await hero())!;
  expect(await t.mutation(internal.approvedText.apply, {})).toBe("applied");
  expect(await headline()).toBe(
    "I design, build and rescue web, mobile and AI products.",
  );
  expect((await hero())!.panel).toEqual(before.panel);
  expect(await t.mutation(internal.approvedText.apply, {})).toBe(
    "already applied",
  );
});

it("refuses when the owner has edited the text since", async () => {
  const { t, headline } = await withHeadline("careful");
  await expect(t.mutation(internal.approvedText.apply, {})).rejects.toThrow(
    "Nothing was changed",
  );
  expect(await headline()).toBe("I build careful digital experiences.");
});
