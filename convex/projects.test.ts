// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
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
