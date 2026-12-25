// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CASE_STUDY_DRAFTS } from "../content/case-studies";
import { cleanDiagram } from "../lib/diagram";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const [draft] = CASE_STUDY_DRAFTS;

async function setup() {
  const t = convexTest(schema, modules);
  const projectId = await t.run((ctx) =>
    ctx.db.insert("projects", {
      slug: draft.slug,
      title: "Project",
      summary: "",
      role: "",
      year: "2026",
      technologies: [],
      image: "",
      liveUrl: "",
      githubUrl: null,
      layout: "standard",
      order: 0,
      published: true,
    }),
  );
  const owner = t.withIdentity({ email: "owner@example.com" });
  const load = async () => {
    const results = await t.mutation(internal.caseStudyDrafts.load, {});
    return results.find(({ slug }) => slug === draft.slug)?.result;
  };
  const stored = () => t.run((ctx) => ctx.db.query("caseStudies").collect());
  return { t, owner, projectId, load, stored };
}

beforeEach(() => vi.stubEnv("OWNER_EMAILS", "owner@example.com"));

describe("loading case study drafts", () => {
  it("adds a draft nobody else can see", async () => {
    const { t, load, stored } = await setup();
    expect(await load()).toBe("added");
    const [study] = await stored();
    expect(study).toMatchObject({ published: false, problem: draft.problem });
    expect(study.sources).toEqual(draft.sources);
    expect(
      await t.query(api.caseStudies.getPublished, { slug: draft.slug }),
    ).toBeNull();
  });

  it("refreshes an untouched draft without adding a second one", async () => {
    const { t, load, stored } = await setup();
    await load();
    const [before] = await stored();
    await t.run((ctx) => ctx.db.patch(before._id, { problem: "Old wording" }));
    expect(await load()).toBe("updated");
    const after = await stored();
    expect(after).toHaveLength(1);
    expect(after[0].problem).toBe(draft.problem);
  });

  it("never overwrites one the owner has edited or published", async () => {
    const { owner, projectId, load, stored } = await setup();
    await load();
    await owner.mutation(api.caseStudies.setPublished, {
      projectId,
      published: true,
    });
    expect(await load()).toBe("kept");

    await owner.mutation(api.caseStudies.setPublished, {
      projectId,
      published: false,
    });
    const { slug: _slug, sources: _sources, ...text } = draft;
    await owner.mutation(api.caseStudies.save, {
      ...text,
      projectId,
      problem: "My words",
    });
    expect(await load()).toBe("kept");
    expect((await stored())[0].problem).toBe("My words");
  });

  it("skips a draft whose project doesn't exist", async () => {
    const t = convexTest(schema, modules);
    const results = await t.mutation(internal.caseStudyDrafts.load, {});
    expect(new Set(results.map(({ result }) => result))).toEqual(
      new Set(["no project"]),
    );
  });
});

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
