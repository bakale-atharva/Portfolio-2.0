import { localDev } from "eve/channels/auth";
import { defaultEveAuth, eveChannel } from "eve/channels/eve";
import { take, visitorPass } from "../lib/gate";

/** Visitors need a pass. `localDev()` admits nobody on a deployed site. */
export default eveChannel({
  auth: [visitorPass, localDev()],
  uploadPolicy: "disabled",
  /** Runs for the first message and every follow-up, before the Twin sees it. */
  async onMessage(ctx) {
    const auth = defaultEveAuth(ctx);
    const network = auth?.attributes.network;
    await take(
      {
        id: auth?.principalId ?? "unknown",
        network: typeof network === "string" ? network : "local",
      },
      { stop: false },
    );
    // Nothing the browser adds beside the message reaches the model.
    return { auth, clientContext: [] };
  },
});
