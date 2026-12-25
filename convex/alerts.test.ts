// @vitest-environment edge-runtime
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import {
  AlertError,
  alertChannels,
  postJson,
  type Alert,
} from "./lib/alertChannels";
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
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com/");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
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

/** Runs one real sender and returns the request it made. */
async function requestFrom(
  channel: keyof typeof real,
  changes: Partial<Alert> = {},
) {
  const fetched = vi.fn(async (url: string, init: RequestInit) => {
    void [url, init];
    return new Response("{}");
  });
  vi.stubGlobal("fetch", fetched);
  await real[channel]?.send({
    name: "Asha",
    email: "asha@example.com",
    message: "@everyone Hello",
    dashboardUrl: "https://example.com/dashboard",
    ...changes,
  });
  const [url, init] = fetched.mock.calls[0];
  return { url, body: String(init.body), headers: init.headers };
}

function expectNoticeOnly(body: string) {
  expect(body).toContain("https://example.com/dashboard");
  for (const detail of ["Asha", "asha@", "Hello", "everyone"]) {
    expect(body).not.toContain(detail);
  }
}

it("emails the whole enquiry, escaped, with replies going to the visitor", async () => {
  expect(real.email?.isOn()).toBe(false);
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("ALERT_EMAIL_TO", "owner@example.com");
  expect(real.email?.isOn()).toBe(true);
  const { url, body, headers } = await requestFrom("email", {
    name: "<b>Asha</b>",
    message: `Hi <script>alert("x")</script> & 'bye'\nLine two`,
    service: "AI & more",
  });
  expect(url).toBe("https://api.resend.com/emails");
  expect(headers).toMatchObject({
    Authorization: "Bearer re_test",
    "User-Agent": expect.any(String),
  });
  const sent = JSON.parse(body);
  expect(sent.to).toEqual(["owner@example.com"]);
  expect(sent.reply_to).toBe("asha@example.com");
  expect(sent.html).not.toMatch(/<script|<b>/);
  expect(sent.html).toContain("&lt;script&gt;");
  expect(sent.html).toContain("AI &amp; more");
  expect(sent.text).toContain("Line two");
});

it("tells Telegram only that someone wrote", async () => {
  expect(real.telegram?.isOn()).toBe(false);
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:abc");
  vi.stubEnv("TELEGRAM_CHAT_ID", "42");
  expect(real.telegram?.isOn()).toBe(true);
  const { url, body } = await requestFrom("telegram");
  expect(url).toBe("https://api.telegram.org/bot123:abc/sendMessage");
  expect(JSON.parse(body).chat_id).toBe("42");
  expectNoticeOnly(body);
});

it("tells Discord only that someone wrote, and pings nobody", async () => {
  expect(real.discord?.isOn()).toBe(false);
  vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/1/abc");
  expect(real.discord?.isOn()).toBe(true);
  const { url, body } = await requestFrom("discord");
  expect(url).toBe("https://discord.com/api/webhooks/1/abc");
  expect(JSON.parse(body).allowed_mentions).toEqual({ parse: [] });
  expectNoticeOnly(body);
});

it("reports only the status of a refused request", async () => {
  vi.stubGlobal("fetch", async () => new Response("SECRET", { status: 403 }));
  await expect(postJson("https://example.com/SECRET", {})).rejects.toThrow(
    /^The service answered with error 403\.$/,
  );
});
