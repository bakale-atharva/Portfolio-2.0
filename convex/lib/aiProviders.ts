import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  createOpenRouter,
  type LanguageModelV4,
} from "@openrouter/ai-sdk-provider";
import type { EmbeddingModel } from "ai";

export const EMBEDDING_DIMENSIONS = 2048;
export const OPENROUTER_EMBEDDING_MODEL = "nvidia/nemotron-3.5-embed-1b:free";

export const NVIDIA_NIM_MODELS = [
  "nvidia/llama-3.3-nemotron-super-49b-v1",
  "qwen/qwen3-235b-a22b",
] as const;

export const OPENROUTER_FREE_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "openrouter/free",
] as const;

function assertOpenRouterFree(modelId: string): string {
  if (modelId === "openrouter/free" || modelId.endsWith(":free")) {
    return modelId;
  }
  throw new Error(
    `Refusing non-free OpenRouter model "${modelId}". Only ":free" models or "openrouter/free" are allowed.`,
  );
}

/**
 * Wraps fetch to inject `provider.max_price = 0` on OpenRouter JSON requests so
 * OpenRouter never routes to a paid endpoint.
 */
const zeroPriceFetch: typeof fetch = async (input, init) => {
  if (init?.body && typeof init.body === "string") {
    try {
      const parsed = JSON.parse(init.body) as Record<string, unknown>;
      const existingProvider =
        parsed.provider && typeof parsed.provider === "object"
          ? (parsed.provider as Record<string, unknown>)
          : {};
      parsed.provider = {
        ...existingProvider,
        max_price: { prompt: 0, completion: 0, request: 0, image: 0 },
      };
      return fetch(input, { ...init, body: JSON.stringify(parsed) });
    } catch {
      // Non-JSON body; forward as-is.
    }
  }
  return fetch(input, init);
};

function getOpenRouterProvider() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured on this Convex deployment.");
  }
  return createOpenRouter({
    apiKey,
    fetch: zeroPriceFetch,
  });
}

function getNvidiaNimProvider() {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) return null;
  return createOpenAICompatible({
    name: "nvidia-nim",
    baseURL: "https://integrate.api.nvidia.com/v1",
    apiKey,
  });
}

function isFallbackEligibleError(err: unknown): boolean {
  if (!err || typeof err !== "object") return true;
  const anyErr = err as { statusCode?: number; status?: number; message?: string };
  const status = anyErr.statusCode ?? anyErr.status;
  if (typeof status === "number") {
    return (
      status === 404 ||
      status === 410 ||
      status === 413 ||
      status === 429 ||
      status >= 500
    );
  }
  return true;
}

/**
 * Wraps a list of LanguageModelV4 instances and falls through to the next
 * free model on rate limits, quota exhaustion, or transient provider errors.
 */
export function fallbackModel(models: LanguageModelV4[]): LanguageModelV4 {
  if (models.length === 0) {
    throw new Error("fallbackModel requires at least one model.");
  }
  const primary = models[0];

  return {
    specificationVersion: "v4",
    provider: primary.provider,
    modelId: primary.modelId,
    supportedUrls: primary.supportedUrls,

    async doGenerate(options) {
      let lastError: unknown;
      for (const model of models) {
        try {
          return await model.doGenerate(options);
        } catch (err) {
          lastError = err;
          if (!isFallbackEligibleError(err)) throw err;
          console.warn(
            `[twin] Model ${model.provider}/${model.modelId} failed, trying fallback:`,
            err instanceof Error ? err.message : err,
          );
        }
      }
      throw lastError;
    },

    async doStream(options) {
      let lastError: unknown;
      for (const model of models) {
        try {
          return await model.doStream(options);
        } catch (err) {
          lastError = err;
          if (!isFallbackEligibleError(err)) throw err;
          console.warn(
            `[twin] Stream model ${model.provider}/${model.modelId} failed, trying fallback:`,
            err instanceof Error ? err.message : err,
          );
        }
      }
      throw lastError;
    },
  };
}

export function getTwinChatModel(): LanguageModelV4 {
  const candidates: LanguageModelV4[] = [];

  const nim = getNvidiaNimProvider();
  if (nim) {
    for (const id of NVIDIA_NIM_MODELS) {
      candidates.push(nim.chatModel(id) as unknown as LanguageModelV4);
    }
  }

  if (process.env.OPENROUTER_API_KEY) {
    const openrouter = getOpenRouterProvider();
    for (const id of OPENROUTER_FREE_MODELS) {
      candidates.push(openrouter.chat(assertOpenRouterFree(id)));
    }
  }

  if (candidates.length === 0) {
    throw new Error(
      "Neither NVIDIA_API_KEY nor OPENROUTER_API_KEY is configured on this Convex deployment.",
    );
  }

  return fallbackModel(candidates);
}

export function getTwinEmbeddingModel(): EmbeddingModel {
  const openrouter = getOpenRouterProvider();
  return openrouter.textEmbeddingModel(
    assertOpenRouterFree(OPENROUTER_EMBEDDING_MODEL),
  ) as unknown as EmbeddingModel;
}
