import { type AuthFn, UnauthenticatedError } from "eve/channels/auth";
import { checkPass } from "../../lib/twinPass";

/**
 * Each pass is its own person to eve, which lets only the person who started
 * a chat read, continue or stop it.
 */
export const visitorPass: AuthFn<Request> = (request) => {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const visitor = checkPass(header.replace(/^Bearer /, ""));
  // Refuse outright. Moving on would let a bad pass reach `localDev()`.
  if (!visitor) throw new UnauthenticatedError();
  return {
    authenticator: "twin-pass",
    principalId: visitor.id,
    principalType: "user",
    attributes: { network: visitor.network },
  };
};
