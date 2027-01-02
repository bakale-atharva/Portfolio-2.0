import { makeFunctionReference } from "convex/server";
import { ConvexError } from "convex/values";
import type { Person } from "./people";
import type { Answers, DocId } from "./reed";

export interface ReedRequest {
  reference: string;
  person: Person;
  answers: Answers;
  docs: { id: DocId; sentAt: number | null }[];
  status: "waiting" | "reviewing" | "ready";
  createdAt: number;
}
type Token = { token: string };

export const reed = {
  /** null when there is no such request. */
  get: makeFunctionReference<"query", Token, ReedRequest | null>("reed:get"),
  create: makeFunctionReference<"mutation", Token & { person: Person; answers: Answers }, null>("reed:create"),
  setDoc: makeFunctionReference<"mutation", Token & { id: DocId; sent: boolean }, null>("reed:setDoc"),
  advance: makeFunctionReference<"mutation", Token & { from: "waiting" | "reviewing" }, null>("reed:advance"),
};
/** The live backend for the three sample sites. This is a public address, not a key. */
export const BACKEND_URL = "https://quiet-viper-162.convex.cloud";

export type FailureCode = "rate_limited" | "not_found" | "class_full" | "class_started" | "invalid";

/** The reason a call failed, or null when it was something else, such as no connection. */
export function failureCode(error: unknown): FailureCode | null {
  if (!(error instanceof ConvexError)) return null;
  const data: unknown = error.data;
  if (typeof data !== "object" || data === null || !("code" in data)) return null;
  return data.code as FailureCode;
}

/** 43 random characters. This is the only key to an entry. Make one per set of answers and reuse it on a retry. */
export function createToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace("=", "");
}

