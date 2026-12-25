import { ForbiddenError, localDev } from "eve/channels/auth";
import { defaultEveAuth, eveChannel } from "eve/channels/eve";
import { take, visitorPass } from "../lib/gate";
import { refuseOffTopic } from "../lib/topic";

/** Visitors need a pass. `localDev()` admits nobody on a deployed site. */
export default eveChannel({
  auth: [visitorPass, localDev()],
  uploadPolicy: "disabled",
  /** Runs for the first message and every follow-up, before the Twin sees it. */
  async onMessage(ctx, message) {
    const auth = defaultEveAuth(ctx);
    const network = auth?.attributes.network;
    await take(
      {
        id: auth?.principalId ?? "unknown",
        network: typeof network === "string" ? network : "local",
      },
      { stop: false },
    );
    // The gate lets through text only. This is for `eve dev`, which skips it.
    if (typeof message !== "string") throw new ForbiddenError();
    await refuseOffTopic(message, { isReply: !!ctx.eve.sessionId });
    // Nothing the browser adds beside the message reaches the model.
    return { auth, clientContext: [] };
  },
});
