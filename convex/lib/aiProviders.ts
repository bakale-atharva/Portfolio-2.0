import type { EmbeddingModel } from "ai";
import { assertOpenRouterFree, openRouter } from "./freeModels";

export const EMBEDDING_DIMENSIONS = 2048;
export const OPENROUTER_EMBEDDING_MODEL = "nvidia/nemotron-3.5-embed-1b:free";

/** Without a key, searching by meaning fails and the word search takes over. */
export function getTwinEmbeddingModel(): EmbeddingModel {
  return openRouter(
    process.env.OPENROUTER_API_KEY ?? "missing",
  ).textEmbeddingModel(
    assertOpenRouterFree(OPENROUTER_EMBEDDING_MODEL),
  ) as unknown as EmbeddingModel;
}
