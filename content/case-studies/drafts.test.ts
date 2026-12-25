import { describe, expect, it } from "vitest";
import { cleanDiagram } from "@/lib/diagram";
import { CASE_STUDY_DRAFTS } from ".";

describe.each(CASE_STUDY_DRAFTS)("the $slug draft", (study) => {
  it("has two or three decisions, each with its cost", () => {
    expect(study.decisions.length).toBeGreaterThanOrEqual(2);
    expect(study.decisions.length).toBeLessThanOrEqual(3);
    for (const { choice, tradeoff } of study.decisions) {
      expect(choice && tradeoff).toBeTruthy();
    }
  });

  it("has a diagram with no loose boxes or broken lines", () => {
    expect(cleanDiagram(study.diagram)).toEqual({
      nodes: study.diagram.nodes,
      links: study.diagram.links,
    });
    const linked = new Set(study.diagram.links.flatMap((l) => [l.from, l.to]));
    expect(study.diagram.nodes.every(({ id }) => linked.has(id))).toBe(true);
  });

  it("names a file for every claim", () => {
    expect(study.sources.length).toBeGreaterThan(4);
    expect(study.sources.every(({ claim, file }) => claim && file)).toBe(true);
  });
});
