import { describe, expect, it } from "vitest";
import type { Project } from "./content";
import {
  canResize,
  imageUrl,
  neighbours,
  outsideUrl,
  projectPath,
  shorten,
} from "./project";

describe("project addresses", () => {
  it("offers only links a visitor can open", () => {
    expect(outsideUrl(" https://example.com/a ")).toBe("https://example.com/a");
    for (const bad of [
      "",
      "  ",
      null,
      undefined,
      "example.com",
      "/about",
      "javascript:alert(1)",
      "https://",
    ]) {
      expect(outsideUrl(bad)).toBeNull();
    }
  });

  it("accepts site files and web pictures, and nothing else", () => {
    expect(imageUrl("/projects/nook.png")).toBe("/projects/nook.png");
    expect(imageUrl("https://a.convex.cloud/x")).toBe("https://a.convex.cloud/x");
    for (const bad of ["", "nook.png", "//evil.example/x.png", null]) {
      expect(imageUrl(bad)).toBeNull();
    }
  });

  it("only resizes pictures from known places", () => {
    expect(canResize("/projects/nook.png")).toBe(true);
    expect(canResize("https://a.convex.cloud/x")).toBe(true);
    expect(canResize("https://a.convex.cloud.evil.example/x")).toBe(false);
    expect(canResize("https://example.com/x.png")).toBe(false);
  });

  it("keeps an odd slug inside the address", () => {
    expect(projectPath("nook")).toBe("/work/nook");
    expect(projectPath("a/b?c")).toBe("/work/a%2Fb%3Fc");
  });
});

describe("neighbours", () => {
  const list = (...slugs: string[]) => slugs.map((slug) => ({ slug }) as Project);
  const around = (slugs: string[], slug: string) => {
    const { previous, next } = neighbours(list(...slugs), slug);
    return [previous?.slug, next?.slug];
  };

  it("follows the order given and loops at the ends", () => {
    expect(around(["a", "b", "c"], "b")).toEqual(["a", "c"]);
    expect(around(["a", "b", "c"], "a")).toEqual(["c", "b"]);
    expect(around(["a", "b", "c"], "c")).toEqual(["b", "a"]);
  });

  it("never offers the same project twice, or itself", () => {
    expect(around(["a", "b"], "a")).toEqual([undefined, "b"]);
    expect(around(["a"], "a")).toEqual([undefined, undefined]);
    expect(around(["a", "b"], "z")).toEqual([undefined, undefined]);
  });
});

describe("shorten", () => {
  it("leaves short text alone, apart from stray spaces", () => {
    expect(shorten("  one   two ", 20)).toBe("one two");
  });

  it("cuts at a word and drops the punctuation left behind", () => {
    expect(shorten("alpha beta, gamma delta", 14)).toBe("alpha beta…");
  });

  it("never goes over the limit, even with one unbroken word", () => {
    expect(shorten("x".repeat(50), 10)).toHaveLength(10);
  });
});
