"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  acceptConsent,
  getConsent,
  rejectConsent,
  subscribeConsent,
  type Consent,
} from "@/lib/consent";

const OPEN_EVENT = "open-privacy-choices";

export function PrivacyChoicesButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className="inline-flex min-h-11 items-center text-[12px] text-muted-foreground underline hover:text-foreground transition-colors cursor-pointer sm:min-h-8"
    >
      Privacy choices
    </button>
  );
}

const STATUS: Record<Consent, string> = {
  unset: "Nothing is saved or counted unless you accept.",
  accepted: "You accepted. Reject to delete what was saved.",
  rejected: "You rejected. Nothing is saved or counted.",
};

/**
 * Not modal: the page stays usable behind it. The server renders nothing, so
 * visitors who already accepted never see it flash.
 */
export function ConsentBanner() {
  const consent = useSyncExternalStore<Consent | null>(
    subscribeConsent,
    getConsent,
    () => null,
  );
  const [reopened, setReopened] = useState(false);
  const bannerRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const reopen = () => {
      openerRef.current = document.activeElement as HTMLElement | null;
      setReopened(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (reopened) bannerRef.current?.focus();
  }, [reopened]);

  if (consent === null || (consent !== "unset" && !reopened)) return null;

  const choose = (apply: () => void) => {
    apply();
    setReopened(false);
    openerRef.current?.focus();
    openerRef.current = null;
  };

  return (
    <section
      ref={bannerRef}
      tabIndex={-1}
      aria-label="Privacy choices"
      data-world-keep
      className="consent-banner fixed z-[60] border border-foreground bg-background p-4 text-foreground"
    >
      <p className="text-[13px] leading-5">
        Remember your theme and AI Twin chat on this device, and count your
        visit?{" "}
        <span className="text-muted-foreground">{STATUS[consent]}</span>{" "}
        <Link href="/privacy" className="underline">
          Privacy details
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {(
          [
            ["Accept", acceptConsent],
            ["Reject", rejectConsent],
          ] as const
        ).map(([label, apply]) => (
          <button
            key={label}
            type="button"
            onClick={() => choose(apply)}
            className="h-11 border border-foreground text-[13px] font-medium hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
          >
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
