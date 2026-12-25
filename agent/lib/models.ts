import type { LanguageModelV4 } from "@openrouter/ai-sdk-provider";
import {
  firstAvailable,
  freeChatModels,
} from "../../convex/lib/freeModels";

/**
 * A model given by name, such as "openai/gpt-5", would go through Vercel's AI
 * Gateway and could be charged for. Nothing here uses one, and this makes any
 * that slips in fail instead.
 */
globalThis.AI_SDK_DEFAULT_PROVIDER = {
  specificationVersion: "v4",
  languageModel: refuse,
  embeddingModel: refuse,
  imageModel: refuse,
};

function refuse(model: string): never {
  throw new Error(`Refusing "${model}": the Twin only uses its free models.`);
}

/** Includes the model's own thinking, so a normal answer is far shorter. */
export const MAX_REPLY_TOKENS = 2_000;
/** Rounds of looking things up before the Twin has to answer. */
export const MAX_TOOL_ROUNDS = 3;

type CallOptions = Parameters<LanguageModelV4["doStream"]>[0];

function limit(options: CallOptions): CallOptions {
  const { prompt, maxOutputTokens = MAX_REPLY_TOKENS } = options;
  const question = prompt.findLastIndex(({ role }) => role === "user");
  const rounds = prompt
    .slice(question + 1)
    .filter(({ role }) => role === "tool").length;
  return {
    ...options,
    maxOutputTokens: Math.min(maxOutputTokens, MAX_REPLY_TOKENS),
    ...(rounds >= MAX_TOOL_ROUNDS && { toolChoice: { type: "none" } }),
  };
}

/** eve has no limit on reply length or steps, so the model gets them here. */
export function limited(inner: LanguageModelV4): LanguageModelV4 {
  return {
    ...inner,
    doGenerate: (options) => inner.doGenerate(limit(options)),
    doStream: (options) => inner.doStream(limit(options)),
  };
}

/** Used for replies and, because no other is set, for summarising long chats. */
export const model = limited(
  firstAvailable(() =>
    freeChatModels({
      nvidia: process.env.NVIDIA_API_KEY,
      openRouter: process.env.OPENROUTER_API_KEY,
    }),
  ),
);
