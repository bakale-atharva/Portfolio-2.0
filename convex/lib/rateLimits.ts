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
});
