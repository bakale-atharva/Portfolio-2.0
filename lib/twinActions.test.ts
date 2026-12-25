import { expect, it } from "vitest";
import type { Project, Service } from "@/lib/content";
import { isKnownLink, twinAction, type TwinSite } from "./twinActions";

const site: TwinSite = {
  projects: ["nook", "vyx"].map((slug) => ({ slug }) as Project),
  services: [{ title: "Rescue" } as Service],
  hasHowIWork: false,
  links: ["https://github.com/someone"],
};
const show = (tool: string, output: unknown) => twinAction(tool, output, site);

it("shows only projects that are on the page", () => {
  expect(show("show_projects", { slugs: ["vyx", "made-up"] })).toEqual({
    kind: "projects",
    projects: [site.projects[1]],
  });
  expect(show("show_projects", { slugs: ["made-up", null, {}] })).toBeNull();
  expect(show("show_projects", { slugs: "vyx" })).toBeNull();
});

it("offers only places that exist", () => {
  expect(show("offer_section", { place: "services" })).toEqual({
    kind: "place",
    label: "Go to Services",
    href: "/#services",
  });
  expect(show("offer_section", { place: "resume" })).toMatchObject({
    href: "/resume",
  });
  for (const place of ["how-i-work", "javascript:alert(1)", "//evil.example", 7]) {
    expect(show("offer_section", { place })).toBeNull();
  }
});

it("offers a draft, with a service only if it is on the page", () => {
  expect(show("draft_enquiry", { message: " My app broke. ", service: "Rescue" })).toEqual({
    kind: "draft",
    enquiry: { draft: "My app broke.", service: "Rescue" },
  });
  expect(show("draft_enquiry", { message: "Hi", service: "Made up" })).toEqual({
    kind: "draft",
    enquiry: { draft: "Hi", service: undefined },
  });
  expect(show("draft_enquiry", { message: "  " })).toBeNull();
});

it("ignores anything else a reply contains", () => {
  expect(show("search_portfolio", { slugs: ["vyx"] })).toBeNull();
  expect(show("show_projects", null)).toBeNull();
  expect(show("offer_section", "services")).toBeNull();
});

it("links only to addresses the site uses", () => {
  for (const href of ["/resume", "/work/vyx", "https://github.com/someone/"]) {
    expect(isKnownLink(href, site)).toBe(true);
  }
  for (const href of ["/work/made-up", "https://evil.example", "", undefined]) {
    expect(isKnownLink(href, site)).toBe(false);
  }
});
