import { HttpError } from "eve/channels/auth";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { issuePass } from "../../lib/twinPass";
import { take, visitorPass } from "./gate";

const convex = vi.fn<typeof fetch>();
const answer = (verdict: unknown, status = 200) =>
  convex.mockResolvedValue(Response.json(verdict, { status }));

beforeEach(() => {
  vi.stubEnv("TWIN_SECRET", "a".repeat(32));
  vi.stubGlobal("fetch", convex);
  vi.spyOn(console, "error").mockImplementation(() => {});
  convex.mockReset();
  answer("ok");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function status(run: () => unknown): Promise<number> {
  try {
    await run();
    return 200;
  } catch (error) {
    if (error instanceof HttpError) return error.status;
    throw error;
  }
}

function ask(method: string, path: string, body?: unknown, pass = issuePass("1.2.3.4")) {
  const request = new Request(`http://agent/eve/v1/${path}`, {
    method,
    headers: { authorization: `Bearer ${pass}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return status(() => visitorPass(request));
}

it("lets a visitor send a message, read their chat and stop a reply", async () => {
  expect(await ask("POST", "session", { message: "Hi" })).toBe(200);
  expect(await ask("POST", "session/a", { message: "And?" })).toBe(200);
  expect(await ask("GET", "session/a/stream")).toBe(200);
  expect(convex).not.toHaveBeenCalled();
  expect(await ask("POST", "session/a/cancel", {})).toBe(200);
  expect(convex).toHaveBeenCalledOnce();
});

it("refuses everything that would get past the caps", async () => {
  expect(await ask("POST", "session")).toBe(403);
  expect(await ask("POST", "session", {})).toBe(403);
  expect(await ask("POST", "session/a", {})).toBe(403);
  expect(await ask("POST", "session/a", { answers: [] })).toBe(403);
  for (const action of ["compact", "clear", "end", "reset", "x/stream"]) {
    expect(await ask("POST", `session/a/${action}`, {})).toBe(403);
  }
  expect(await ask("GET", "info")).toBe(403);
  expect(await ask("GET", "session/a/descendants/stream")).toBe(403);
});

it("refuses long messages, files, and anything sent beside the text", async () => {
  const send = (body: object) => ask("POST", "session", body);
  expect(await send({ message: "x".repeat(1000) })).toBe(200);
  expect(await send({ message: "x".repeat(1001) })).toBe(403);
  expect(await send({ message: "  " })).toBe(403);
  expect(await send({ message: [{ type: "text", text: "Hi" }] })).toBe(403);
  expect(await send({ message: "Hi", outputSchema: {} })).toBe(403);
  expect(await send({ message: "Hi", callback: { url: "http://x" } })).toBe(403);
});

it("refuses a bad pass instead of trying the next way in", async () => {
  expect(await ask("POST", "session", { message: "Hi" }, "made.up")).toBe(401);
  expect(await visitorPass(new Request("http://agent/"))).toBeNull();
});

it("gives no reply unless Convex clearly says yes", async () => {
  const check = () =>
    status(() => take({ id: "a", network: "n" }, { stop: false }));
  expect(await check()).toBe(200);
  answer("slow down");
  expect(await check()).toBe(429);
  answer("resting");
  expect(await check()).toBe(503);
  answer("ok", 500);
  expect(await check()).toBe(503);
  answer({ ok: true });
  expect(await check()).toBe(503);
  convex.mockRejectedValue(new TypeError("fetch failed"));
  expect(await check()).toBe(503);
});
