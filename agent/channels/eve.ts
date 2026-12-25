import { localDev } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";

/** Local development only, so a deployed agent refuses everyone. */
export default eveChannel({ auth: [localDev()] });
