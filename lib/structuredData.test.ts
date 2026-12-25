import { expect, it } from "vitest";
import type { PortfolioContent, Project } from "@/lib/content";
import { homeData, projectData, toScript } from "./structuredData";

const project = {
  slug: "atlas",
  title: "Atlas",
  summary: "A map.",
  year: "Ongoing",
  technologies: ["TypeScript", " "],
  image: "/projects/atlas.png",
  liveUrl: "javascript:alert(1)",
  githubUrl: null,
} as unknown as Project;
const content = {
  profile: { name: "Ada", role: "", bio: "Builds maps." },
  seo: { canonicalUrl: "https://example.in" },
  projects: [project],
  services: [{ title: "Maps", description: "I draw maps." }],
  socialLinks: [{ url: "https://github.com/ada" }, { url: "mailto:a@b.c" }],
} as unknown as PortfolioContent;

it("describes the person, services and projects on the homepage", () => {
  const [person, , list] = JSON.parse(toScript(homeData(content)))["@graph"];
  expect(person).toMatchObject({
    name: "Ada",
    sameAs: ["https://github.com/ada"],
    makesOffer: [{ itemOffered: { name: "Maps" } }],
  });
  expect(person).not.toHaveProperty("jobTitle");
  expect(list.itemListElement[0].url).toBe("https://example.in/work/atlas");
});

it("leaves out project facts that are missing or can't be opened", () => {
  const [work] = JSON.parse(toScript(projectData(content, project)))["@graph"];
  expect(work.image).toBe("https://example.in/projects/atlas.png");
  expect(work.keywords).toEqual(["TypeScript"]);
  expect(work).not.toHaveProperty("dateCreated");
  expect(work).not.toHaveProperty("sameAs");
});

it("can't close the script tag early", () => {
  expect(toScript({ name: "</script><b>" })).not.toContain("<");
});
