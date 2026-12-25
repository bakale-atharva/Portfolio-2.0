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

/** Says only that someone wrote. Their details stay in the dashboard. */
const notice = ({ dashboardUrl }: Alert) =>
  ["New enquiry from your portfolio.", dashboardUrl].filter(Boolean).join("\n");

export const alertChannels: Partial<Record<AlertChannelName, AlertChannel>> = {
  telegram: {
    isOn: () =>
      Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
    send: (alert) =>
      postJson(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text: notice(alert),
          link_preview_options: { is_disabled: true },
        },
      ),
  },
  discord: {
    isOn: () => Boolean(process.env.DISCORD_WEBHOOK_URL),
    send: (alert) =>
      postJson(process.env.DISCORD_WEBHOOK_URL ?? "", {
        content: notice(alert),
        allowed_mentions: { parse: [] },
      }),
  },
};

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
