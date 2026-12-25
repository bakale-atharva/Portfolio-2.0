import { otel } from "eve/instrumentation/otel";

/** No traces, so chats aren't copied anywhere and nothing is billed for them. */
export default otel({ tracePolicy: () => ({ emit: false }) });
