// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

beforeEach(() => vi.stubEnv("OWNER_EMAILS", "owner@example.com"));

it("shows visitors finished entries only", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.seedPortfolio, {});
  const owner = t.withIdentity({ email: "owner@example.com" });
  const shown = async () =>
    (await t.query(api.portfolio.getPublishedContent, {}))?.history;
  expect(await shown()).toEqual({ work: [], education: [] });

  const degree = {
    title: "Degree",
    place: "A college",
    period: "2022 to 2026",
    details: "",
  };
  await owner.mutation(api.history.save, {
    work: [{ ...degree, title: " " }],
    education: [degree],
  });
  expect(await shown()).toEqual({ work: [], education: [degree] });
});

it("is the owner's to edit", async () => {
  const t = convexTest(schema, modules);
  await expect(t.query(api.history.get, {})).rejects.toThrow();
  await expect(
    t.mutation(api.history.save, { work: [], education: [] }),
  ).rejects.toThrow();
});
