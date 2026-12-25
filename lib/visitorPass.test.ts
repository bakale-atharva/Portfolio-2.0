import { afterEach, expect, it, vi } from "vitest";
import { acceptConsent } from "./consent";
import { visitorPass } from "./visitorPass";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("keeps the pass in memory, saves it only after Accept, and renews it early", async () => {
  vi.useFakeTimers();
  const saved = new Map<string, string>();
  vi.stubGlobal("window", {
    addEventListener: vi.fn(),
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
      removeItem: (key: string) => void saved.delete(key),
    },
  });
  let issued = 0;
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ pass: `pass ${++issued}`, lastsMs: 60_000 }),
  );
  vi.stubGlobal("fetch", fetchMock);

  // Two callers at once share one request.
  expect(await Promise.all([visitorPass(), visitorPass()])).toEqual([
    "pass 1",
    "pass 1",
  ]);
  expect(saved.size).toBe(0);

  acceptConsent();
  expect(saved.get("twin_pass")).toBe("pass 1");

  vi.advanceTimersByTime(30_000);
  expect(await visitorPass()).toBe("pass 2");
  expect(fetchMock.mock.lastCall?.[1].headers).toEqual({
    authorization: "Bearer pass 1",
  });
});
