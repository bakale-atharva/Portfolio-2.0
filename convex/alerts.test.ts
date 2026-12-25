// @vitest-environment edge-runtime
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import { AlertError, alertChannels, postJson } from "./lib/alertChannels";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const page = { paginationOpts: { numItems: 50, cursor: null } };
const real = { ...alertChannels };

function setup() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  const owner = t.withIdentity({ email: "owner@example.com" });
  let sender = 0;
  return {
    t,
    enquire: () =>
      t.mutation(api.messages.send, {
        name: "Asha",
        email: `asha${sender++}@example.com`,
        message: "Hello",
        website: "",
      }),
    settle: () => t.finishAllScheduledFunctions(vi.runAllTimers),
    inbox: async () => (await owner.query(api.messages.list, page)).page,
  };
}

function useChannels(channels: typeof alertChannels) {
  for (const key of Object.keys(alertChannels)) {
    delete alertChannels[key as keyof typeof alertChannels];
  }
  Object.assign(alertChannels, channels);
}

const on = (send: () => Promise<void>) => ({ isOn: () => true, send });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("OWNER_EMAILS", "owner@example.com");
  vi.stubEnv("SITE_URL", "https://example.com/");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  useChannels(real);
});

it("keeps a failing channel away from the enquiry and the other channels", async () => {
  const { enquire, settle, inbox } = setup();
  const send = vi.fn(async () => {});
  useChannels({
    email: on(async () => {
      throw new AlertError("The service answered with error 401.");
    }),
    telegram: on(async () => {
      throw new TypeError("fetch failed: https://api.example/bot-SECRET/send");
    }),
    discord: on(send),
  });

  expect(await enquire()).toEqual({ status: "sent" });
  await settle();

  const [saved] = await inbox();
  expect(saved.message).toBe("Hello");
  const result = Object.fromEntries(
    (saved.alerts ?? []).map(({ channel, ...rest }) => [channel, rest]),
  );
  expect(result).toEqual({
    email: { status: "failed", error: "The service answered with error 401." },
    telegram: { status: "failed", error: "The service couldn't be reached." },
    discord: { status: "sent" },
  });
  expect(JSON.stringify(saved)).not.toContain("SECRET");
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "Asha",
      dashboardUrl: "https://example.com/dashboard",
    }),
  );
});

it("sends at most 10 an hour on each channel, and saves every enquiry", async () => {
  const { enquire, settle, inbox } = setup();
  const send = vi.fn(async () => {});
  useChannels({ discord: on(send) });
  for (let i = 0; i < 12; i++) await enquire();
  await settle();
  expect(send).toHaveBeenCalledTimes(10);
  const saved = await inbox();
  expect(saved).toHaveLength(12);
  const limited = saved.filter((m) => m.alerts?.[0].status === "limited");
  expect(limited).toHaveLength(2);
});

it("does nothing without settings, or for spam", async () => {
  const { t, enquire, settle, inbox } = setup();
  const send = vi.fn(async () => {});
  useChannels({ email: { isOn: () => false, send } });
  await enquire();
  await settle();
  expect((await inbox())[0].alerts).toBeUndefined();

  useChannels({ email: on(send) });
  await t.mutation(api.messages.send, {
    name: "Bot",
    email: "bot@example.com",
    message: "Buy",
    website: "http://spam.example",
  });
  await settle();
  expect(send).not.toHaveBeenCalled();
});

it("reports only the status of a refused request", async () => {
  vi.stubGlobal("fetch", async () => new Response("SECRET", { status: 403 }));
  await expect(postJson("https://example.com/SECRET", {})).rejects.toThrow(
    /^The service answered with error 403\.$/,
  );
});
