"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { LinkPending } from "@/components/motion/LinkPending";
import { askAbout, type Enquiry } from "@/lib/enquiry";

/** Goes to the contact form and tells it what the visitor was looking at. */
export function EnquiryLink({
  enquiry,
  href,
  children,
  ...props
}: Omit<ComponentProps<"a">, "href" | "onClick"> & {
  enquiry: Enquiry;
  href: string;
}) {
  const onClick = () => askAbout(enquiry);
  // Next's Link doesn't scroll again when the address already ends in the hash.
  return href.startsWith("#") ? (
    <a {...props} href={href} onClick={onClick}>
      {children}
    </a>
  ) : (
    <Link {...props} href={href} onClick={onClick}>
      {children}
      <LinkPending />
    </Link>
  );
}
