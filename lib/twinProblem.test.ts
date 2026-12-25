import { expect, it } from "vitest";
import { ClientError } from "eve/client/errors";
import { twinProblem } from "./twinProblem";

const answered = (status: number, code: string) =>
  twinProblem(new ClientError(status, JSON.stringify({ code, error: "…" })));

it("tells the refusals of the Twin apart", () => {
  expect(answered(422, "off_topic")).toBe("off topic");
  expect(answered(429, "rate_limited")).toBe("slow down");
  expect(answered(503, "resting")).toBe("resting");
  expect(answered(409, "session_not_active")).toBe("ended");
});

it("treats anything else as a failure that can be tried again", () => {
  expect(answered(500, "http_error")).toBe("failed");
  expect(twinProblem(new TypeError("Failed to fetch"))).toBe("failed");
  expect(twinProblem(undefined)).toBe("failed");
});
