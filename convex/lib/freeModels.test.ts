import type { LanguageModelV4 } from "@openrouter/ai-sdk-provider";
import { generateText } from "ai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  firstAvailable,
  freeChatModels,
  NVIDIA_FREE_MODELS,
  nvidiaFreeFetch,
  zeroPriceFetch,
} from "./freeModels";

const url = "https://models.example/chat/completions";
const sent = vi.fn<typeof fetch>();

beforeEach(() => {
  sent.mockReset().mockImplementation(async () => Response.json({}));
  vi.stubGlobal("fetch", sent);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const post = (body: unknown): RequestInit => ({
  method: "POST",
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const sentBody = (call = 0) =>
  JSON.parse(sent.mock.calls[call][1]!.body as string);

describe("requests to OpenRouter", () => {
  it("carry a price limit of zero, whatever they asked for", async () => {
    await zeroPriceFetch(
      url,
      post({ model: "a/b:free", provider: { max_price: { prompt: 9 } } }),
    );
    expect(sentBody().provider.max_price).toEqual({
      prompt: 0,
      completion: 0,
      request: 0,
      image: 0,
    });
  });

  it.each([
    ["a paid model", post({ model: "openai/gpt-5" })],
    ["no model", post({})],
    ["a paid backup", post({ model: "a/b:free", models: ["openai/gpt-5"] })],
    ["a body that can't carry the limit", post("not json")],
    ["no body", undefined],
  ])("are not sent with %s", async (_, init) => {
    await expect(zeroPriceFetch(url, init)).rejects.toThrow("Refusing");
    expect(sent).not.toHaveBeenCalled();
  });
});

it("sends NVIDIA only the listed models", async () => {
  await nvidiaFreeFetch(url, post({ model: NVIDIA_FREE_MODELS[0] }));
  expect(sent).toHaveBeenCalledTimes(1);
  await expect(
    nvidiaFreeFetch(url, post({ model: "nvidia/other" })),
  ).rejects.toThrow("Refusing");
  expect(sent).toHaveBeenCalledTimes(1);
});

it("puts the limit on every OpenRouter model it offers", async () => {
  for (const model of freeChatModels({ openRouter: "key" })) {
    await generateText({ model, prompt: "Hi", maxRetries: 0 }).catch(() => {});
  }
  expect(sent.mock.calls.length).toBeGreaterThan(1);
  for (const [call] of sent.mock.calls.entries()) {
    expect(sentBody(call).model).toMatch(/:free$|^openrouter\/free$/);
    expect(sentBody(call).provider.max_price.completion).toBe(0);
  }
});

it("won't answer without a key", () => {
  expect(() => freeChatModels({})).toThrow("Set NVIDIA_API_KEY");
});

describe("falling back", () => {
  type Generate = LanguageModelV4["doGenerate"];
  const fake = (doGenerate: Generate) =>
    ({ provider: "fake", modelId: "fake", doGenerate }) as LanguageModelV4;
  const ok = vi.fn<Generate>(async () => "ok" as never);
  const failing = (statusCode: number) =>
    fake(async () => {
      throw Object.assign(new Error(`${statusCode}`), { statusCode });
    });
  const options = { prompt: [] };
  beforeEach(() => void ok.mockClear());

  it.each([401, 404, 410, 429, 503])("tries the next model on %i", async (s) => {
    const model = firstAvailable(() => [failing(s), fake(ok)]);
    expect(await model.doGenerate(options)).toBe("ok");
  });

  it("gives up on a bad request", async () => {
    const model = firstAvailable(() => [failing(400), fake(ok)]);
    await expect(model.doGenerate(options)).rejects.toThrow("400");
    expect(ok).not.toHaveBeenCalled();
  });

  const hanging = fake(
    ({ abortSignal }) =>
      new Promise((_, reject) => {
        abortSignal!.addEventListener("abort", () => reject(abortSignal!.reason));
      }),
  );

  it("moves on when a model never answers", async () => {
    vi.useFakeTimers();
    const reply = firstAvailable(() => [hanging, fake(ok)]).doGenerate(options);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await reply).toBe("ok");
  });

  it("stops when the visitor stops it", async () => {
    const visitor = new AbortController();
    const reply = firstAvailable(() => [hanging, fake(ok)]).doGenerate({
      ...options,
      abortSignal: visitor.signal,
    });
    visitor.abort(new Error("stopped"));
    await expect(reply).rejects.toThrow("stopped");
    expect(ok).not.toHaveBeenCalled();
  });
});
