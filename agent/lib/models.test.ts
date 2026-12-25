import { globSync, readFileSync } from "node:fs";
import { generateText } from "ai";
import { expect, it, vi } from "vitest";
import agent from "../agent";
import {
  limited,
  MAX_REPLY_TOKENS,
  MAX_TOOL_ROUNDS,
  model,
} from "./models";

it("replies with the free models, and summarises with the same ones", () => {
  const settings = agent as { model: unknown; compaction?: { model?: unknown } };
  expect(settings.model).toBe(model);
  expect(settings.compaction?.model).toBeUndefined();
});

it("refuses a plain model name, which could be charged for", async () => {
  await expect(
    generateText({ model: "openai/gpt-5", prompt: "Hi", maxRetries: 0 }),
  ).rejects.toThrow('Refusing "openai/gpt-5"');
});

it("names no model anywhere in the agent", () => {
  const files = globSync("agent/**/*.ts").filter((f) => !f.endsWith(".test.ts"));
  expect(files.length).toBeGreaterThan(3);
  for (const file of files) {
    expect(readFileSync(file, "utf8"), file).not.toMatch(/model:\s*["'`]/);
  }
});

it("keeps replies short and stops looking things up after a few rounds", async () => {
  const doStream = vi.fn();
  const inner = { ...model, doStream };
  const settingsAfter = async (rounds: number, maxOutputTokens?: number) => {
    await limited(inner).doStream({
      maxOutputTokens,
      toolChoice: { type: "auto" },
      prompt: [
        // An earlier question's lookups don't count.
        { role: "tool", content: [] },
        { role: "user", content: [] },
        ...Array.from({ length: rounds }, () => ({
          role: "tool" as const,
          content: [],
        })),
      ],
    });
    return doStream.mock.lastCall?.[0];
  };
  expect(await settingsAfter(MAX_TOOL_ROUNDS - 1, 100_000)).toMatchObject({
    maxOutputTokens: MAX_REPLY_TOKENS,
    toolChoice: { type: "auto" },
  });
  expect(await settingsAfter(MAX_TOOL_ROUNDS)).toMatchObject({
    maxOutputTokens: MAX_REPLY_TOKENS,
    toolChoice: { type: "none" },
  });
});
