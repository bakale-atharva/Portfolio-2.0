import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CaseStudy as Study, Project } from "@/lib/content";
import { CaseStudy } from "./CaseStudy";
import { ProjectOverview, ProjectPager } from "./ProjectPage";

const project: Project = {
  slug: "atlas",
  title: "Atlas",
  summary: "A map.",
  role: "Developer",
  year: "2026",
  technologies: ["TypeScript"],
  image: "/projects/atlas.png",
  liveUrl: "https://atlas.example.com",
  githubUrl: "https://github.com/example/atlas",
  layout: "standard",
};

const overview = (changes: Partial<Project> = {}) =>
  renderToStaticMarkup(<ProjectOverview project={{ ...project, ...changes }} />);

describe("a project page", () => {
  it("shows the picture and links it has", () => {
    const html = overview();
    expect(html).toContain("Screenshot of Atlas");
    expect(html).toContain('href="https://atlas.example.com"');
    expect(html).toContain('href="https://github.com/example/atlas"');
  });

  it("leaves out the picture when there isn't one", () => {
    const html = overview({ image: "" });
    expect(html).not.toContain("<img");
    expect(html).not.toContain("Screenshot of");
  });

  it("leaves out links that are missing or can't be opened", () => {
    for (const liveUrl of ["", "  ", "example.com", "javascript:alert(1)"]) {
      const html = overview({ liveUrl, githubUrl: null });
      expect(html).not.toContain("<a ");
      expect(html).not.toContain("Open live site");
      expect(html).not.toContain("View source");
    }
  });

  it("leaves out empty facts instead of showing blank rows", () => {
    const html = overview({ role: "", year: "", technologies: ["", " "] });
    expect(html).not.toContain("<dl");
  });

  it("keeps a very long title whole and lets it wrap", () => {
    const title = "Supercalifragilistic".repeat(10);
    const html = overview({ title });
    expect(html).toMatch(new RegExp(`<h1[^>]*wrap-break-word[^>]*>${title}`));
  });

  it("has no pager when it's the only project", () => {
    expect(
      renderToStaticMarkup(<ProjectPager previous={null} next={null} />),
    ).toBe("");
  });
});

describe("a case study", () => {
  const empty: Study = {
    problem: "",
    audience: "",
    role: "",
    constraints: [" "],
    diagram: { caption: "", nodes: [], links: [] },
    decisions: [{ title: "", choice: "", tradeoff: "" }],
    outcome: "",
    nextSteps: "",
    screenshots: [{ image: "", alt: "", caption: "Lost" }],
  };

  it("shows nothing at all when it's empty", () => {
    expect(renderToStaticMarkup(<CaseStudy study={empty} />)).toBe("");
  });

  it("lists only the parts that have content", () => {
    const html = renderToStaticMarkup(
      <CaseStudy study={{ ...empty, problem: "Maps go stale." }} />,
    );
    expect(html).toContain('href="#problem"');
    for (const id of ["role", "architecture", "decisions", "screens", "outcome", "next"]) {
      expect(html).not.toContain(`#${id}`);
    }
  });
});
