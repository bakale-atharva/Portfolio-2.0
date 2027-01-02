import { makeFunctionReference } from "convex/server";
import { ConvexError } from "convex/values";
import type { Person } from "./people";

export interface WeekDay {
  day: string;
  classes: { id: string; startsAt: number; left: number }[];
}
export interface Trial {
  classId: string;
  day: string;
  startsAt: number;
  person: Person;
  status: "booked" | "cancelled";
}
type Token = { token: string };

export const northgate = {
  /** Seven days from a New York date such as "2027-01-05". Live. */
  week: makeFunctionReference<"query", { from: string }, WeekDay[]>("northgate:week"),
  get: makeFunctionReference<"query", Token, Trial | null>("northgate:get"),
  book: makeFunctionReference<"mutation", Token & { classId: string; day: string; person: Person }, null>("northgate:book"),
  cancel: makeFunctionReference<"mutation", Token, null>("northgate:cancel"),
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

