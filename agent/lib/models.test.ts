import { globSync, readFileSync } from "node:fs";
import { generateText } from "ai";
import { expect, it } from "vitest";
import agent from "../agent";
import { model } from "./models";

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
