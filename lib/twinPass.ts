import {
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { isIPv6 } from "node:net";

/**
 * The signed pass that tells one Twin visitor from another. Without it, eve
 * would treat every anonymous visitor as one person who can open every chat.
 * Server only: the site issues passes and the agent checks them.
 */
export type Visitor = {
  /** Random, and says nothing about the person. */
  id: string;
  /** A one-way code for the network, so a new pass doesn't reset the caps. */
  network: string;
};

export const PASS_MS = 60 * 60 * 1000;
/** An expired pass can still be swapped until its chat has ended. */
const RENEW_MS = 60 * 60 * 1000;

function secret(): string {
  const value = process.env.TWIN_SECRET;
  if (!value || value.length < 32) {
    throw new Error("TWIN_SECRET must be set to at least 32 characters.");
  }
  return value;
}

/** `purpose` keeps a code made for one use from being accepted for another. */
function code(purpose: "pass" | "network", text: string) {
  return createHmac("sha256", secret()).update(`${purpose}:${text}`).digest();
}

/** One home or phone gets a whole IPv6 block, so only the block counts. */
function networkOf(ip: string) {
  if (!isIPv6(ip) || ip.includes(".")) return ip;
  const [head, tail = ""] = ip.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const gap = ip.includes("::") ? 8 - start.length - end.length : 0;
  return [...start, ...Array<string>(gap).fill("0"), ...end]
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":");
}

export function issuePass(ip: string, id: string = randomUUID()): string {
  const day = new Date().toISOString().slice(0, 10);
  const network = code("network", `${day} ${networkOf(ip)}`)
    .toString("base64url")
    .slice(0, 22);
  const body = Buffer.from(
    JSON.stringify({ id, network, expires: Date.now() + PASS_MS }),
  ).toString("base64url");
  return `${body}.${code("pass", body).toString("base64url")}`;
}

function read(pass: string, graceMs: number): Visitor | null {
  const [body, signature, ...rest] = pass.split(".");
  if (!body || !signature || rest.length > 0) return null;
  const given = Buffer.from(signature, "base64url");
  const expected = code("pass", body);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }
  const { id, network, expires } = JSON.parse(
    Buffer.from(body, "base64url").toString(),
  ) as Visitor & { expires: number };
  return Date.now() < expires + graceMs ? { id, network } : null;
}

export const checkPass = (pass: string) => read(pass, 0);

/** The visitor of a pass that may have just expired, so their chat goes on. */
export const checkPassForRenewal = (pass: string) => read(pass, RENEW_MS);
