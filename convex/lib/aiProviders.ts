import type { LanguageModelV4 } from "@openrouter/ai-sdk-provider";
import type { EmbeddingModel } from "ai";
import {
  assertOpenRouterFree,
  firstAvailable,
  freeChatModels,
  openRouter,
} from "./freeModels";

export const EMBEDDING_DIMENSIONS = 2048;
export const OPENROUTER_EMBEDDING_MODEL = "nvidia/nemotron-3.5-embed-1b:free";

export function getTwinChatModel(): LanguageModelV4 {
  return firstAvailable(() =>
    freeChatModels({
      nvidia: process.env.NVIDIA_API_KEY,
      openRouter: process.env.OPENROUTER_API_KEY,
    }),
  );
}

/** Without a key, searching by meaning fails and the word search takes over. */
export function getTwinEmbeddingModel(): EmbeddingModel {
  return openRouter(
    process.env.OPENROUTER_API_KEY ?? "missing",
  ).textEmbeddingModel(
    assertOpenRouterFree(OPENROUTER_EMBEDDING_MODEL),
  ) as unknown as EmbeddingModel;
}
