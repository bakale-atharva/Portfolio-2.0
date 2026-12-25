import {
  type AuthFn,
  ForbiddenError,
  HttpError,
  TooManyRequestsError,
  UnauthenticatedError,
} from "eve/channels/auth";
import { MAX_MESSAGE_LENGTH } from "../../lib/twinChat";
import { checkPass, type Visitor } from "../../lib/twinPass";
import { askConvex } from "./convex";

export const resting = () =>
  new HttpError(503, { code: "resting", message: "The Twin is resting." });

/** Counts a request against the caps. No clear "ok" means no reply. */
export async function take(
  { id, network }: Visitor,
  { stop }: { stop: boolean },
): Promise<void> {
  let verdict: unknown;
  try {
    verdict = await askConvex("/twin/take", { visitor: id, network, stop });
  } catch (error) {
    console.error("[twin] The caps can't be checked, so nobody gets in:", error);
  }
  if (verdict === "ok") return;
  if (verdict === "slow down") {
    throw new TooManyRequestsError({ retryAfter: 180 });
  }
  throw resting();
}

const FIELDS = ["message", "clientContext", "idempotencyKey", "operationId"];

/** Only plain text of a sensible length: no files, output shapes or callbacks. */
async function isMessage(request: Request): Promise<boolean> {
  const body = (await request
    .clone()
    .json()
    .catch(() => null)) as Record<string, unknown> | null;
  return (
    !!body &&
    Object.keys(body).every((key) => FIELDS.includes(key)) &&
    typeof body.message === "string" &&
    body.message.trim() !== "" &&
    body.message.length <= MAX_MESSAGE_LENGTH
  );
}

/**
 * eve offers more than a visitor needs, and only checks messages. Starting an
 * empty chat or summarising one would skip the caps and still use up Vercel's
 * free events, so visitors can send a message, read their chat and stop a
 * reply. Everything else is refused.
 */
async function check(request: Request, visitor: Visitor): Promise<void> {
  const { pathname } = new URL(request.url);
  const route = `${request.method} ${pathname.replace(/^(\/eve\/v1\/session)\/[^/]+/, "$1/:id")}`;
  switch (route) {
    case "GET /eve/v1/session/:id/stream":
      return;
    case "POST /eve/v1/session":
    case "POST /eve/v1/session/:id":
      if (await isMessage(request)) return;
      break;
    case "POST /eve/v1/session/:id/cancel":
      return await take(visitor, { stop: true });
  }
  throw new ForbiddenError();
}

/**
 * Each pass is its own person to eve, which lets only the person who started
 * a chat read, continue or stop it.
 */
export const visitorPass: AuthFn<Request> = async (request) => {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const visitor = checkPass(header.replace(/^Bearer /, ""));
  // Refuse outright. Moving on would let a bad pass reach `localDev()`.
  if (!visitor) throw new UnauthenticatedError();
  await check(request, visitor);
  return {
    authenticator: "twin-pass",
    principalId: visitor.id,
    principalType: "user",
    attributes: { network: visitor.network },
  };
};
