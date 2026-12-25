import { beforeEach, expect, it, vi } from "vitest";
import draftEnquiry from "../tools/draft_enquiry";
import offerSection from "../tools/offer_section";
import showProjects from "../tools/show_projects";

const site = {
  projects: [
    { slug: "nook", title: "Nook" },
    { slug: "vyx", title: "Vyx" },
  ],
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
    projectsInTotal: 2,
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

it("drafts an enquiry without sending it, for a real service only", async () => {
  const draft = { message: "My app broke.", service: "Rescue" };
  expect(await run(draftEnquiry, draft)).toEqual(draft);
  // The only request is for the list of services.
  expect(vi.mocked(fetch).mock.calls.map(([url]) => String(url))).toEqual([
    expect.stringContaining("/twin/site"),
  ]);
  await expect(
    run(draftEnquiry, { message: "Hi", service: "Haircut" }),
  ).rejects.toThrow("choose from: Rescue");
});
