"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { EnquiryLink } from "@/components/portfolio/EnquiryLink";
import { getConsent, subscribeConsent } from "@/lib/consent";
import type { Enquiry } from "@/lib/enquiry";

/**
 * Phones only: keeps "Start a project" within reach of a thumb. It steps aside
 * wherever the page already offers that, marked with `data-cta`. The first
 * screen's own button, `data-cta="top"`, sits under the privacy banner until
 * the visitor has chosen, so it doesn't count before then.
 */
export function StickyCta({
  href,
  enquiry = {},
}: {
  href: string;
  enquiry?: Enquiry;
}) {
  const [onScreen, setOnScreen] = useState<string[] | null>(null);
  const undecided = useSyncExternalStore(
    subscribeConsent,
    () => getConsent() === "unset",
    () => true,
  );

  useEffect(() => {
    const visible = new Set<HTMLElement>();
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target as HTMLElement);
        else visible.delete(target as HTMLElement);
      }
      setOnScreen([...visible].map(({ dataset }) => dataset.cta ?? ""));
    });
    document
      .querySelectorAll("[data-cta]")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const offered = onScreen?.some((name) => !(undecided && name === "top"));
  if (!onScreen || offered) return null;
  return (
    <aside aria-label="Contact">
      <EnquiryLink
        href={href}
        enquiry={enquiry}
        className="sticky-cta fixed z-40 inline-flex h-11 items-center border border-primary bg-primary px-4 text-[13px] font-medium text-primary-foreground sm:hidden"
      >
        Start a project
      </EnquiryLink>
    </aside>
  );
}
