// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

beforeEach(() => vi.stubEnv("OWNER_EMAILS", "owner@example.com"));

it("reaches visitors only once a step is finished", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.seedPortfolio, {});
  const owner = t.withIdentity({ email: "owner@example.com" });
  const shown = async () =>
    (await t.query(api.portfolio.getPublishedContent, {}))?.howIWork;

  expect(await shown()).toBeUndefined();

  await owner.mutation(api.howIWork.save, {
    intro: "Four steps.",
    steps: [{ title: "Scope", description: " " }],
  });
  expect(await shown()).toBeUndefined();

  const scope = { title: "Scope", description: "We agree what to build." };
  await owner.mutation(api.howIWork.save, {
    intro: "Four steps.",
    steps: [scope, { title: "Build", description: "" }],
  });
  expect(await shown()).toEqual({ intro: "Four steps.", steps: [scope] });
  expect((await owner.query(api.howIWork.get, {}))?.steps).toHaveLength(2);
});

it("is the owner's to edit", async () => {
  const t = convexTest(schema, modules);
  await expect(t.query(api.howIWork.get, {})).rejects.toThrow();
  await expect(
    t.mutation(api.howIWork.save, { intro: "", steps: [] }),
  ).rejects.toThrow();
});
