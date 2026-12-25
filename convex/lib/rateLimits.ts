import { HOUR, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";

export const rateLimiter = new RateLimiter(components.rateLimiter, {
  /** Per-visitor burst & sustained message limit. */
  twinVisitorMessage: {
    kind: "token bucket",
    rate: 10,
    period: MINUTE,
    capacity: 4,
  },
  /** Global safety cap to protect free-tier API quotas. */
  twinGlobalHourly: {
    kind: "fixed window",
    rate: 300,
    period: HOUR,
  },
  /** One visitor of the eve Twin: room for a real conversation. */
  twinVisitor: {
    kind: "token bucket",
    rate: 20,
    period: HOUR,
    capacity: 10,
  },
  /** Everyone on one network, so asking for a new pass doesn't start afresh. */
  twinNetwork: {
    kind: "token bucket",
    rate: 40,
    period: HOUR,
    capacity: 20,
  },
  /** All visitors of the eve Twin, so one busy hour can't use up the month. */
  twinEveryone: {
    kind: "fixed window",
    rate: 60,
    period: HOUR,
  },
  /** Per sender address. */
  contactSender: {
    kind: "fixed window",
    rate: 3,
    period: HOUR,
  },
  /** Alerts to the owner, per channel, to stay inside free tiers. */
  alertChannel: {
    kind: "fixed window",
    rate: 10,
    period: HOUR,
  },
  /** Everyone together, so a flood of made-up addresses cannot fill the inbox. */
  contactGlobal: {
    kind: "fixed window",
    rate: 40,
    period: HOUR,
  },
});
