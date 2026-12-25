import { afterEach, expect, it, vi } from "vitest";
import { siteUrl } from "./siteUrl";

afterEach(() => vi.unstubAllEnvs());

it("uses the setting before the dashboard's address", () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", " https://example.in/ ");
  expect(siteUrl("https://saved.example")).toBe("https://example.in");
});

it("falls back to the dashboard's address", () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  expect(siteUrl("https://saved.example/")).toBe("https://saved.example");
});

it("skips an address it can't use", () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "example.in");
  expect(siteUrl("https://saved.example")).toBe("https://saved.example");
  expect(siteUrl("javascript:alert(1)")).toBe("http://localhost:3000");
});
