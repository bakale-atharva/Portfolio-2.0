// @vitest-environment edge-runtime
import rateLimiterTest from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { MONTHLY_MESSAGES } from "./twinLimits";

const modules = import.meta.glob("./**/*.ts");

beforeEach(() => {
  vi.stubEnv("OWNER_EMAILS", "owner@example.com");
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-31T20:10:00Z"));
});
afterEach(() => void vi.useRealTimers());

function setup() {
  const t = convexTest(schema, modules);
  rateLimiterTest.register(t);
  const owner = t.withIdentity({ email: "owner@example.com" });
  const take = (visitor = "a") =>
    t.mutation(internal.twinLimits.take, { visitor });
  return { t, owner, take };
}

it("slows down one visitor without affecting another", async () => {
  const { take } = setup();
  for (let i = 0; i < 10; i++) expect(await take()).toBe("ok");
  expect(await take()).toBe("slow down");
  expect(await take("b")).toBe("ok");
});

it("rests when everyone together reaches the hourly cap", async () => {
  const { owner, take } = setup();
  for (let i = 0; i < 60; i++) expect(await take(`visitor ${i}`)).toBe("ok");
  expect(await take("one more")).toBe("resting");
  // A refused message is not counted.
  expect((await owner.query(api.twinLimits.status, {})).messages).toBe(60);
  vi.advanceTimersByTime(60 * 60 * 1000);
  expect(await take("one more")).toBe("ok");
});

it("rests at the monthly cap until the next month", async () => {
  const { t, take } = setup();
  await t.run((ctx) =>
    ctx.db.insert("twinUsage", {
      month: "2026-12",
      messages: MONTHLY_MESSAGES - 1,
    }),
  );
  expect(await take()).toBe("ok");
  expect(await take()).toBe("resting");
  vi.setSystemTime(new Date("2027-01-01T00:00:00Z"));
  expect(await take()).toBe("ok");
});

it("stops both Twins while the owner has them switched off", async () => {
  const { t, owner, take } = setup();
  await owner.mutation(api.twinLimits.setPaused, { paused: true });
  expect(await take()).toBe("resting");
  await expect(
    t.mutation(api.twin.sendVisitorMessage, {
      visitorId: "a",
      threadId: "t",
      prompt: "Hi",
    }),
  ).rejects.toThrow("The Twin is resting");
  await owner.mutation(api.twinLimits.setPaused, { paused: false });
  expect(await take()).toBe("ok");
});

it("lets only the owner see usage or use the switch", async () => {
  const { t } = setup();
  await expect(t.query(api.twinLimits.status, {})).rejects.toThrow();
  await expect(
    t.mutation(api.twinLimits.setPaused, { paused: true }),
  ).rejects.toThrow();
});
