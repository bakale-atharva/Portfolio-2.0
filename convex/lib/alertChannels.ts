import type { Infer } from "convex/values";
import type { alertChannelValidator } from "../validators";

export type AlertChannelName = Infer<typeof alertChannelValidator>;

/** An enquiry, as the senders see it. */
export interface Alert {
  name: string;
  email: string;
  message: string;
  service?: string;
  /** Missing until SITE_URL is set. */
  dashboardUrl?: string;
}

interface AlertChannel {
  /** Whether its settings are present. A channel without them is never used. */
  isOn: () => boolean;
  send: (alert: Alert) => Promise<void>;
}

/** A failure whose message is safe to store and show in the inbox. */
export class AlertError extends Error {}

export const alertChannels: Partial<Record<AlertChannelName, AlertChannel>> = {};

export function channelsOn(): AlertChannelName[] {
  return (Object.keys(alertChannels) as AlertChannelName[]).filter((name) =>
    alertChannels[name]?.isOn(),
  );
}

const TIMEOUT_MS = 10_000;

/** Posts JSON. Errors carry only the status, since addresses can hold keys. */
export async function postJson(
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new AlertError(`The service answered with error ${response.status}.`);
  }
}
