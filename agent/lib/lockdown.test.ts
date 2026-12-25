import { readdirSync } from "node:fs";
import { disableInstrumentation } from "eve/instrumentation";
import { expect, it } from "vitest";
import agent from "../agent";
import agentRuns from "../instrumentation/agent-runs";

it("has none of eve's own tools", () => {
  expect(agent).toMatchObject({ defaultTools: false });
});

it("has no folder that would add a sandbox, connection, skill or subagent", () => {
  const allowed = [
    "agent.ts",
    "channels",
    "extensions",
    "instructions.md",
    "instrumentation",
    "lib",
    "tools",
  ];
  const root = new URL("..", import.meta.url);
  expect(readdirSync(root).filter((name) => !allowed.includes(name))).toEqual(
    [],
  );
  expect(readdirSync(new URL("extensions", root))).toEqual(["self"]);
});

it("sends nothing to Vercel's agent tracing", () => {
  expect(agentRuns).toEqual(disableInstrumentation());
});
