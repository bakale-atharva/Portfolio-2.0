import { defineAgent } from "eve";
import { model } from "./lib/models";

/** The AI Twin. It has only the tools in `agent/tools/`: no shell, files or web. */
export default defineAgent({
  model,
  modelContextWindowTokens: 32_000,
  defaultTools: false,
  // An idle chat ends after an hour, and its contents are then deleted.
  limits: { sessionTimeoutMs: 60 * 60 * 1000 },
  experimental: { workflow: { retention: 0 } },
});
