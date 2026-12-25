import { describe, expect, it } from "vitest";
import { canResize, imageUrl, outsideUrl, projectPath } from "./project";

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
