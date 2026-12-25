import { localDev } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";
import { visitorPass } from "../lib/visitor";

/** Visitors need a pass. `localDev()` admits nobody on a deployed site. */
export default eveChannel({ auth: [visitorPass, localDev()] });
