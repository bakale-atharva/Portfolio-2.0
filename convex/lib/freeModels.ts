import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  createOpenRouter,
  type LanguageModelV4,
} from "@openrouter/ai-sdk-provider";

/**
 * The Twin's models. The chat ones are used in `agent/`, the search one in `aiProviders.ts`.
 * It must never cost money, so everything here is free and anything else is
 * refused before it is sent. Models come and go: to change them, check that the
 * new one is free and can call tools.
 */

/**
 * Tried first, because a free OpenRouter account allows only 50 requests a day.
 * NVIDIA has no price limit to send, so this list is the limit. It is free
 * because the account has no payment method: if one is ever added, empty it.
 */
export const NVIDIA_FREE_MODELS: readonly string[] = [
  "nvidia/nemotron-3.5-super-vl-120b-a12b",
  "nvidia/nemotron-3.5-lightning-30b-a3b",
];

export const OPENROUTER_FREE_MODELS: readonly string[] = [
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
  "recursive/flint-v1.1:free",
  "openrouter/free",
];

/** OpenRouter refuses the request if no endpoint can serve it at this price. */
const ZERO_PRICE = { prompt: 0, completion: 0, request: 0, image: 0 };

/** Some free models accept a request and never answer it. */
const START_TIMEOUT_MS = 8_000;

export function assertOpenRouterFree(model: unknown): string {
  if (
    typeof model === "string" &&
    (model === "openrouter/free" || model.endsWith(":free"))
  ) {
    return model;
  }
  throw new Error(`Refusing "${String(model)}": it is not a free model.`);
}

function requestBody(init: RequestInit | undefined): Record<string, unknown> {
  try {
    const body: unknown = JSON.parse(init?.body as string);
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
  } catch {
    // Refused below.
  }
  throw new Error("Refusing a model request whose price can't be limited.");
}

/** Sends a request to OpenRouter only for free models, with a price of zero. */
export const zeroPriceFetch: typeof fetch = async (input, init) => {
  const body = requestBody(init);
  assertOpenRouterFree(body.model);
  if (Array.isArray(body.models)) body.models.forEach(assertOpenRouterFree);
  const provider =
    body.provider && typeof body.provider === "object" ? body.provider : {};
  return await fetch(input, {
    ...init,
    body: JSON.stringify({
      ...body,
      provider: { ...provider, max_price: ZERO_PRICE },
    }),
  });
};

/** Sends a request to NVIDIA only for the models listed above. */
export const nvidiaFreeFetch: typeof fetch = async (input, init) => {
  const { model } = requestBody(init);
  if (typeof model !== "string" || !NVIDIA_FREE_MODELS.includes(model)) {
    throw new Error(`Refusing "${String(model)}": it is not a free model.`);
  }
  return await fetch(input, init);
};

export function openRouter(apiKey: string) {
  return createOpenRouter({ apiKey, fetch: zeroPriceFetch });
}

export type ModelKeys = { openRouter?: string; nvidia?: string };

export function freeChatModels(keys: ModelKeys): LanguageModelV4[] {
  const models: LanguageModelV4[] = [];
  if (keys.nvidia) {
    const nvidia = createOpenAICompatible({
      name: "nvidia",
      baseURL: "https://integrate.api.nvidia.com/v1",
      apiKey: keys.nvidia,
      includeUsage: true,
      fetch: nvidiaFreeFetch,
    });
    for (const id of NVIDIA_FREE_MODELS) {
      models.push(nvidia.chatModel(id) as LanguageModelV4);
    }
  }
  if (keys.openRouter) {
    const provider = openRouter(keys.openRouter);
    for (const id of OPENROUTER_FREE_MODELS) {
      models.push(provider.chat(assertOpenRouterFree(id)));
    }
  }
  if (models.length === 0) {
    throw new Error("Set NVIDIA_API_KEY or OPENROUTER_API_KEY.");
  }
  return models;
}

/** A bad request would fail everywhere. Anything else may work elsewhere. */
function worthTryingAnother(error: unknown): boolean {
  const status = (error as { statusCode?: unknown } | null)?.statusCode;
  return typeof status !== "number" || (status !== 400 && status !== 422);
}

/** Calls `run` with a signal that also fires if no answer starts in time. */
async function startInTime<T>(
  signal: AbortSignal | undefined,
  run: (signal: AbortSignal) => PromiseLike<T>,
): Promise<T> {
  const controller = new AbortController();
  const stop = () => controller.abort(signal?.reason);
  if (signal?.aborted) stop();
  // Stays attached, so the visitor can still stop a reply that is streaming.
  signal?.addEventListener("abort", stop, { once: true });
  const timer = setTimeout(
    () => controller.abort(new Error("The model took too long to start.")),
    START_TIMEOUT_MS,
  );
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * One model made of several: each call goes to the first that answers. The list
 * is read when it is needed, so a build doesn't need any keys.
 */
export function firstAvailable(
  models: () => LanguageModelV4[],
): LanguageModelV4 {
  async function call<T>(
    signal: AbortSignal | undefined,
    run: (model: LanguageModelV4, signal: AbortSignal) => PromiseLike<T>,
  ): Promise<T> {
    let lastError: unknown;
    for (const model of models()) {
      try {
        return await startInTime(signal, (linked) => run(model, linked));
      } catch (error) {
        lastError = error;
        if (signal?.aborted || !worthTryingAnother(error)) throw error;
        console.warn(
          `[twin] ${model.provider}/${model.modelId} is unavailable, trying the next free model.`,
        );
      }
    }
    throw lastError;
  }

  return {
    specificationVersion: "v4",
    provider: "free",
    modelId: "first-available",
    supportedUrls: {},
    doGenerate: (options) =>
      call(options.abortSignal, (model, abortSignal) =>
        model.doGenerate({ ...options, abortSignal }),
      ),
    doStream: (options) =>
      call(options.abortSignal, (model, abortSignal) =>
        model.doStream({ ...options, abortSignal }),
      ),
  };
}
