import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Project, Service } from "@/lib/content";
import { Services } from "./Services";

const project = { slug: "atlas", title: "Atlas" } as Project;
const service: Service = {
  id: "01",
  title: "Repairs",
  description: "Fixing things.",
  deliverables: [],
  ctaText: "Ask about repairs",
};
const render = (extra: Partial<Service>) =>
  renderToStaticMarkup(
    <Services services={[{ ...service, ...extra }]} projects={[project]} step="01" />,
  );

it("shows only what a service has", () => {
  const html = render({ projectSlugs: [], questions: [] });
  expect(html).toContain("Fixing things.");
  expect(html).not.toContain("Proof");
  expect(html).not.toContain("Common questions");
  expect(html).not.toContain("What you get");
});

it("links the proof and answers the questions", () => {
  const html = render({
    problem: "It broke.",
    projectSlugs: ["atlas", "gone"],
    questions: [{ question: "How long?", answer: "It depends." }],
  });
  expect(html).toContain("It broke.");
  expect(html.match(/href="\/work\//g)).toHaveLength(1);
  expect(html).toContain('href="/work/atlas"');
  expect(html).toContain("How long?");
  expect(html).toContain("It depends.");
});
