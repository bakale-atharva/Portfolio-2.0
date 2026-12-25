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

/** Used for replies and, because no other is set, for summarising long chats. */
export const model = firstAvailable(() =>
  freeChatModels({
    nvidia: process.env.NVIDIA_API_KEY,
    openRouter: process.env.OPENROUTER_API_KEY,
  }),
);
