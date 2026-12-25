import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

const openrouter = createOpenAICompatible({
  name: "openrouter",
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  includeUsage: true,
  // OpenRouter refuses the request if no free endpoint can serve it.
  transformRequestBody: (body) => ({
    ...body,
    provider: {
      max_price: { prompt: 0, completion: 0, request: 0, image: 0 },
    },
  }),
});

export const model = openrouter("nvidia/nemotron-3.5-super-vl:free");
