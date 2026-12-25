import { recall, remember } from "./consent";

let renewAt = 0;
let pending: Promise<string> | null = null;

async function renew(): Promise<string> {
  const old = recall("twin_pass");
  const response = await fetch("/api/twin/pass", {
    method: "POST",
    headers: old ? { authorization: `Bearer ${old}` } : {},
  });
  if (!response.ok) {
    throw Object.assign(new Error("No Twin pass."), { code: "resting" });
  }
  const { pass, lastsMs } = (await response.json()) as {
    pass: string;
    lastsMs: number;
  };
  remember("twin_pass", pass);
  // Well before it expires, so a long reply never outlives its pass.
  renewAt = Date.now() + lastsMs / 2;
  return pass;
}

/**
 * This visitor's pass for the Twin. Kept in memory, and saved only if they
 * accepted storage.
 */
export async function visitorPass(): Promise<string> {
  const pass = recall("twin_pass");
  if (pass && Date.now() < renewAt) return pass;
  pending ??= renew().finally(() => (pending = null));
  return await pending;
}
