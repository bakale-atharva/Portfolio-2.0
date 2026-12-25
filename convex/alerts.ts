import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  internalAction,
  internalMutation,
  query,
} from "./_generated/server";
import {
  AlertError,
  alertChannels,
  channelsOn,
  type Alert,
} from "./lib/alertChannels";
import { assertOwner } from "./lib/owner";
import { rateLimiter } from "./lib/rateLimits";
import { alertChannelValidator, alertStatusValidator } from "./validators";

const target = {
  id: v.id("contactMessages"),
  channel: alertChannelValidator,
};

/**
 * Tells the owner about one saved enquiry on one channel. Scheduled separately
 * for each channel, so a failure can't reach the enquiry or another channel.
 */
export const deliver = internalAction({
  args: target,
  returns: v.null(),
  handler: async (ctx, { id, channel }) => {
    const alert: Alert | null = await ctx.runMutation(internal.alerts.start, {
      id,
      channel,
    });
    if (!alert) return null;

    let error: string | undefined;
    try {
      const sender = alertChannels[channel];
      if (!sender?.isOn()) throw new AlertError("Its settings are missing.");
      await sender.send(alert);
    } catch (caught) {
      // Other errors can name the address, which may contain a key.
      error =
        caught instanceof AlertError
          ? caught.message
          : "The service couldn't be reached.";
    }
    await ctx.runMutation(internal.alerts.record, {
      id,
      channel,
      status: error ? "failed" : "sent",
      error,
    });
    return null;
  },
});

/** Reads the enquiry if this channel still has room for an alert this hour. */
export const start = internalMutation({
  args: target,
  returns: v.union(
    v.null(),
    v.object({
      name: v.string(),
      email: v.string(),
      message: v.string(),
      service: v.optional(v.string()),
      dashboardUrl: v.optional(v.string()),
    }),
  ),
  handler: async (ctx, { id, channel }) => {
    const message = await ctx.db.get("contactMessages", id);
    if (!message) return null;
    const { ok } = await rateLimiter.limit(ctx, "alertChannel", { key: channel });
    const others = (message.alerts ?? []).filter((a) => a.channel !== channel);
    await ctx.db.patch("contactMessages", id, {
      alerts: [...others, { channel, status: ok ? "sending" : "limited" }],
    });
    if (!ok) return null;
    const { name, email, message: text, service } = message;
    const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
    return {
      name,
      email,
      message: text,
      service,
      dashboardUrl: site ? `${site}/dashboard` : undefined,
    };
  },
});

export const record = internalMutation({
  args: {
    ...target,
    status: alertStatusValidator,
    error: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, { id, channel, status, error }) => {
    const message = await ctx.db.get("contactMessages", id);
    if (!message) return null;
    const others = (message.alerts ?? []).filter((a) => a.channel !== channel);
    await ctx.db.patch("contactMessages", id, {
      alerts: [...others, { channel, status, error }],
    });
    return null;
  },
});

/** Owner only: which channels have their settings. */
export const listOn = query({
  args: {},
  returns: v.array(alertChannelValidator),
  handler: async (ctx) => {
    await assertOwner(ctx);
    return channelsOn();
  },
});
