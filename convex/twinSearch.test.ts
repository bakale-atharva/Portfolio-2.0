// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rankByWords, type TwinDoc } from "./lib/twinDocs";
import { rag } from "./rag";
import { api } from "./_generated/api";
import schema from "./schema";
import type { TwinResult } from "./twinSearch";

const modules = import.meta.glob("./**/*.ts");
const project = {
  role: "Developer",
  year: "2026",
  image: "/x.png",
  liveUrl: "",
  githubUrl: null,
  layout: "standard" as const,
};

beforeEach(() => vi.stubEnv("TWIN_SECRET", "s".repeat(32)));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => ({
    live: await ctx.db.insert("projects", {
      ...project,
      slug: "resolvd",
      title: "Resolvd",
      summary: "A help desk built with Convex.",
      technologies: ["Next.js"],
      order: 0,
      published: true,
    }),
    hidden: await ctx.db.insert("projects", {
      ...project,
      slug: "secret",
      title: "Secret",
      summary: "A hidden help desk.",
      technologies: ["Next.js"],
      order: 1,
      published: false,
    }),
    note: await ctx.db.insert("knowledgeNotes", {
      title: "Draft note",
      category: "Other",
      content: "A help desk note nobody should see.",
      published: false,
      updatedAt: 1,
    }),
  }));
  const search = async (query: string) => {
    const response = await t.fetch("/twin/search", {
      method: "POST",
      headers: { authorization: `Bearer ${"s".repeat(32)}` },
      body: JSON.stringify({ query }),
    });
    expect(response.status).toBe(200);
    return (await response.json()) as TwinResult[];
  };
  return { t, ids, search };
}

/** Pretends the index found these, with old text, in this order. */
function indexFinds(...keys: string[]) {
  return vi.spyOn(rag, "search").mockResolvedValue({
    results: keys.map((key) => ({
      entryId: key,
      order: 0,
      startOrder: 0,
      score: 1,
      content: [{ text: "old text" }],
    })),
    entries: keys.map((key) => ({ entryId: key, key })),
    text: "",
  } as unknown as Awaited<ReturnType<typeof rag.search>>);
}

const ready = { status: "ready" as const, lastSyncedAt: 1, chunkCount: 1 };

describe("the Twin's search", () => {
  it("returns only published content, and without the search model", async () => {
    const { search } = await setup();
    const index = vi.spyOn(rag, "search");
    const results = await search("help desk projects");
    expect(results.map(({ title }) => title)).toEqual([
      "Project: Resolvd",
      "All projects",
    ]);
    expect(results[0].projectSlug).toBe("resolvd");
    expect(JSON.stringify(results)).not.toMatch(/hidden|nobody/i);
    expect(index).not.toHaveBeenCalled();
  });

  it("never quotes the index, which may be out of date", async () => {
    const { t, ids, search } = await setup();
    await t.run((ctx) => ctx.db.insert("twinSyncState", ready));
    indexFinds(`project:${ids.hidden}`, `project:${ids.live}`, "note:gone");
    const results = await search("customer support software");
    expect(results.map(({ projectSlug }) => projectSlug)).toEqual(["resolvd"]);
    expect(JSON.stringify(results)).not.toContain("old text");

    await t.run((ctx) => ctx.db.patch("projects", ids.live, { published: false }));
    expect(await search("customer support software")).toEqual([]);
  });

  it("knows a case study only while it and its project are published", async () => {
    const { t, ids, search } = await setup();
    const study = (projectId: typeof ids.live, outcome: string) => ({
      projectId,
      problem: "Tickets got lost.",
      audience: "Teams",
      role: "Solo",
      constraints: [],
      diagram: { caption: "Flow", nodes: [], links: [] },
      decisions: [],
      outcome,
      nextSteps: "",
      screenshots: [],
      sources: [{ claim: "private zebra", file: "x.ts" }],
      published: false,
    });
    const id = await t.run(async (ctx) => {
      await ctx.db.insert("caseStudies", {
        ...study(ids.hidden, "Zebra launch"),
        published: true,
      });
      return await ctx.db.insert("caseStudies", study(ids.live, "Zebra launch"));
    });
    expect(JSON.stringify(await search("zebra"))).not.toMatch(/zebra/i);
    await t.run((ctx) => ctx.db.patch("caseStudies", id, { published: true }));
    const [found, ...others] = await search("zebra");
    expect(found).toMatchObject({ sourceType: "caseStudy", projectSlug: "resolvd" });
    expect(found.text).not.toContain("private");
    expect(others).toEqual([]);
  });

  it("knows a service's answers, but names only published projects", async () => {
    const { t, search } = await setup();
    await t.run((ctx) =>
      ctx.db.insert("services", {
        id: "rescue",
        title: "Rescue",
        description: "I fix broken apps.",
        deliverables: ["A working app"],
        ctaText: "Ask",
        projectSlugs: ["resolvd", "secret"],
        questions: [
          { question: "How long?", answer: "About a fortnight." },
          { question: "Unfinished?", answer: "" },
        ],
        order: 0,
      }),
    );
    const [service] = await search("fortnight");
    expect(service.text).toContain("Projects that show it: Resolvd");
    expect(service.text).not.toMatch(/Secret|Unfinished/);
  });

  it("knows finished work history and steps, and leaves out blank ones", async () => {
    const { t, search } = await setup();
    const entry = { place: "Pune", period: "2025", details: "" };
    await t.run(async (ctx) => {
      await ctx.db.insert("history", {
        work: [
          { ...entry, title: "Intern" },
          { ...entry, title: " ", place: "Blankville" },
        ],
        education: [],
      });
      await ctx.db.insert("howIWork", {
        intro: "Simple steps.",
        steps: [
          { title: "Call", description: "We talk." },
          { title: "Half-written", description: "" },
        ],
      });
    });
    expect((await search("work experience"))[0].text).toContain("Intern");
    const steps = await search("what are your steps");
    expect(steps[0].text).toContain("1. Call: We talk.");
    expect(JSON.stringify(steps)).not.toMatch(/Blankville|Half-written/);
  });

  it("keeps working when the search model fails", async () => {
    const { t, search } = await setup();
    await t.run((ctx) => ctx.db.insert("twinSyncState", ready));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(rag, "search").mockRejectedValue(new Error("down"));
    expect(await search("help desk")).toHaveLength(1);
  });

  it("lists what is on the site for the Twin's tools", async () => {
    const { t } = await setup();
    const ask = (secret: string) =>
      t.fetch("/twin/site", {
        method: "POST",
        headers: { authorization: `Bearer ${secret}` },
      });
    expect((await ask("wrong")).status).toBe(401);
    expect(await (await ask("s".repeat(32))).json()).toEqual({
      projects: [{ slug: "resolvd", title: "Resolvd" }],
      services: [],
      hasHowIWork: false,
    });
  });

  it("answers only the agent's server", async () => {
    const { t } = await setup();
    const response = await t.fetch("/twin/search", {
      method: "POST",
      body: JSON.stringify({ query: "help desk" }),
    });
    expect(response.status).toBe(401);
    await expect(
      t.action(api.twinSearch.tryOut, { query: "help desk" }),
    ).rejects.toThrow();
  });
});

it("ranks by rare words and titles, and forgives plurals and dots", () => {
  const doc = (title: string, text: string): TwinDoc => ({
    key: title,
    title,
    text,
    sourceType: "note",
    sourceId: title,
  });
  const docs = [
    doc("Skills", "Next.js, React, Python"),
    doc("Pipo", "A Python voice assistant using React"),
    doc("Website", "React site"),
  ];
  const titles = (query: string) => rankByWords(docs, query).map((d) => d.title);
  expect(titles("do you know nextjs?")).toEqual(["Skills"]);
  expect(titles("voice assistants in React")[0]).toBe("Pipo");
  expect(titles("tell me about pipo")).toEqual(["Pipo"]);
  expect(titles("what about you?")).toEqual([]);
});
