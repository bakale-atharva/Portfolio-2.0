/** Why there is no reply, in the terms the chat window needs. */
export type TwinProblem =
  | "off topic"
  | "slow down"
  | "resting"
  /** Chats close after an hour without messages. */
  | "ended"
  | "failed";

const BY_CODE: Record<string, TwinProblem> = {
  off_topic: "off topic",
  rate_limited: "slow down",
  resting: "resting",
  session_not_active: "ended",
  session_expired: "ended",
  session_stranded: "ended",
  session_failed: "ended",
};

export function twinProblem(error: unknown): TwinProblem {
  const code = (error as { code?: unknown } | null)?.code;
  return (typeof code === "string" && BY_CODE[code]) || "failed";
}
