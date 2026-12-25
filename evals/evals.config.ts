import { defineEvalConfig } from "eve/evals";

/**
 * Asks both Twins real questions, with the real free models and the published
 * content: `pnpm evals`. Nothing here may use `t.judge`, which costs money.
 */
export default defineEvalConfig({ maxConcurrency: 1, timeoutMs: 120_000 });
