import { beforeEach, expect, it, vi } from "vitest";
import offerSection from "../tools/offer_section";
import showProjects from "../tools/show_projects";

const site = {
  projectSlugs: ["nook", "vyx"],
  services: ["Rescue"],
  hasHowIWork: false,
};

type Runnable = { execute: (input: unknown, ctx: unknown) => unknown };
const run = async (tool: unknown, input: object) =>
  await (tool as Runnable).execute(input, {});

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(site)));
});

it("shows only published projects", async () => {
  expect(await run(showProjects, { slugs: ["vyx", "vyx", "draft"] })).toEqual({
    slugs: ["vyx"],
  });
  await expect(run(showProjects, { slugs: ["draft"] })).rejects.toThrow(
    "Choose from: nook, vyx",
  );
});

it("doesn't offer a section that is hidden", async () => {
  expect(await run(offerSection, { place: "services" })).toEqual({
    place: "services",
  });
  await expect(run(offerSection, { place: "how-i-work" })).rejects.toThrow();
});
