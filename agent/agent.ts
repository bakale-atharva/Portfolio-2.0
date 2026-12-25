import { defineAgent } from "eve";
import { model } from "./lib/models";

/** The AI Twin. It has only the tools in `agent/tools/`: no shell, files or web. */
export default defineAgent({
  model,
  modelContextWindowTokens: 32_000,
  defaultTools: false,
});
