import { beforeEach, expect, it, vi } from "vitest";

const visit = (path: string) => ({
  type: "pageview" as const,
  url: `https://example.com${path}`,
});

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("window", {
    addEventListener: vi.fn(),
    localStorage: { getItem: () => null, setItem: vi.fn(), removeItem: vi.fn() },
  });
});

it("counts a visit only while consent stands", async () => {
  const consent = await import("@/lib/consent");
  const { countVisit } = await import("./SiteAnalytics");
  expect(countVisit(visit("/"))).toBeNull();
  consent.acceptConsent();
  expect(countVisit(visit("/"))).toEqual(visit("/"));
  consent.rejectConsent();
  expect(countVisit(visit("/"))).toBeNull();
});

it("never counts the owner's dashboard", async () => {
  const consent = await import("@/lib/consent");
  const { countVisit } = await import("./SiteAnalytics");
  consent.acceptConsent();
  expect(countVisit(visit("/dashboard/preview/nook"))).toBeNull();
});
