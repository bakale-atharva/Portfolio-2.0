"use client";

import { useSyncExternalStore } from "react";
import { Analytics, type BeforeSend } from "@vercel/analytics/next";
import { getConsent, subscribeConsent } from "@/lib/consent";

/** The script stays on the page after a withdrawal, so every visit is checked. */
export const countVisit: BeforeSend = (event) =>
  getConsent() === "accepted" &&
  !new URL(event.url).pathname.startsWith("/dashboard")
    ? event
    : null;

/** Counts visits, only for people who pressed Accept. */
export function SiteAnalytics() {
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsent,
    () => "unset" as const,
  );
  return consent === "accepted" ? <Analytics beforeSend={countVisit} /> : null;
}
