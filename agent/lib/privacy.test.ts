import { describe, expect, it } from "vitest";

/**
 * Asks a running site, because eve itself decides who may open a chat:
 * TWIN_TEST_URL=http://localhost:3000 pnpm test agent/lib/privacy
 */
const site = process.env.TWIN_TEST_URL;

async function visitor() {
  const response = await fetch(`${site}/api/twin/pass`, { method: "POST" });
  const { pass } = (await response.json()) as { pass: string };
  return (path: string, body?: object) =>
    fetch(`${site}/eve/v1/session${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        authorization: `Bearer ${pass}`,
        "content-type": "application/json",
      },
      body: body && JSON.stringify(body),
    });
}

describe.skipIf(!site)("two visitors on a running site", () => {
  it("can't read, continue or stop each other's chat", async () => {
    const [ana, ben] = [await visitor(), await visitor()];
    const started = await ana("", { message: "Hi" });
    expect(started.ok).toBe(true);
    const { sessionId } = (await started.json()) as { sessionId: string };

    expect((await ben(`/${sessionId}/stream`)).status).toBe(404);
    for (const [path, body] of [
      ["", { message: "What did they say?" }],
      ["/cancel", {}],
    ] as const) {
      const refused = await ben(`/${sessionId}${path}`, body);
      expect(refused.status).toBe(409);
      expect(await refused.json()).toMatchObject({ code: "session_not_active" });
    }

    const own = await ana(`/${sessionId}/stream`);
    expect(own.status).toBe(200);
    await own.body?.cancel();
    expect((await ana(`/${sessionId}/cancel`, {})).ok).toBe(true);
  }, 60_000);

  it("can't start an empty chat or summarise one, which would skip the caps", async () => {
    const ana = await visitor();
    expect((await ana("", {})).status).toBe(403);
    expect((await ana("/any/compact", {})).status).toBe(403);
  });

  it("refuses a made-up pass", async () => {
    const response = await fetch(`${site}/eve/v1/session`, {
      method: "POST",
      headers: { authorization: "Bearer made.up" },
    });
    expect(response.status).toBe(401);
  });
});
