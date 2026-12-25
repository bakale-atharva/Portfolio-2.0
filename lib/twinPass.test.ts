import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/twin/pass/route";
import {
  checkPass,
  checkPassForRenewal,
  issuePass,
  PASS_MS,
} from "./twinPass";

beforeEach(() => {
  vi.stubEnv("TWIN_SECRET", "a".repeat(32));
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-25T10:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const network = (ip: string) => checkPass(issuePass(ip))!.network;

describe("a visitor's pass", () => {
  it("gives every visitor their own identity", () => {
    const [a, b] = [checkPass(issuePass("1.2.3.4")), checkPass(issuePass("1.2.3.4"))];
    expect(a!.id).not.toBe(b!.id);
    expect(a!.network).toBe(b!.network);
  });

  it("is refused when changed, unsigned or signed with another secret", () => {
    const pass = issuePass("1.2.3.4");
    const [body, signature] = pass.split(".");
    const forged = Buffer.from(
      JSON.stringify({ id: "someone else", network: "x", expires: 9e15 }),
    ).toString("base64url");
    for (const bad of ["", body, `${body}.`, `${forged}.${signature}`, `${pass}.x`]) {
      expect(checkPass(bad)).toBeNull();
    }
    vi.stubEnv("TWIN_SECRET", "b".repeat(32));
    expect(checkPass(pass)).toBeNull();
  });

  it("expires, but can be swapped for a new one until the chat has ended", () => {
    const pass = issuePass("1.2.3.4");
    vi.advanceTimersByTime(PASS_MS);
    expect(checkPass(pass)).toBeNull();
    expect(checkPassForRenewal(pass)).not.toBeNull();
    vi.advanceTimersByTime(PASS_MS);
    expect(checkPassForRenewal(pass)).toBeNull();
  });

  it("holds no address, and treats one IPv6 block as one network", () => {
    const pass = issuePass("203.0.113.9");
    expect(Buffer.from(pass, "base64url").toString()).not.toContain("203.0");
    expect(network("2001:db8:1:2::5")).toBe(network("2001:0db8:1:2:aaaa:b:c:d"));
    expect(network("2001:db8:1:2::5")).not.toBe(network("2001:db8:1:3::5"));
    expect(network("1.2.3.4")).not.toBe(network("1.2.3.5"));
  });

  it("can't be issued or checked without a proper secret", () => {
    vi.stubEnv("TWIN_SECRET", "short");
    expect(() => issuePass("1.2.3.4")).toThrow("TWIN_SECRET");
  });
});

describe("the pass address", () => {
  const ask = (pass?: string) =>
    POST(
      new Request("http://site/api/twin/pass", {
        method: "POST",
        headers: pass ? { authorization: `Bearer ${pass}` } : {},
      }),
    );
  const passFrom = async (response: Response) =>
    ((await response.json()) as { pass: string }).pass;

  it("keeps the same visitor when they renew, and never trusts a made-up pass", async () => {
    const first = await passFrom(await ask());
    vi.advanceTimersByTime(PASS_MS + 1000);
    const { id } = checkPass(await passFrom(await ask(first)))!;
    expect(id).toBe(checkPassForRenewal(first)!.id);
    expect(checkPass(await passFrom(await ask(`${first}x.y`)))!.id).not.toBe(id);
  });

  it("sets no cookie, and says it is resting when it isn't set up", async () => {
    const response = await ask();
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("no-store");
    vi.stubEnv("TWIN_SECRET", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await ask()).status).toBe(503);
  });
});
