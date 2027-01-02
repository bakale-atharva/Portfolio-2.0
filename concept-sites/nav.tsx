"use client";

import NextLink from "next/link";
import {
  usePathname as useNextPathname,
  useRouter as useNextRouter,
} from "next/navigation";
import { useMemo, type ComponentProps } from "react";
import { CONCEPT_SITES_PATH } from "@/lib/concept-sites";

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & {
  href: string;
};

/**
 * Each concept site writes its addresses as if it had a domain of its own, so
 * "/" is its home page. This adds and removes the path it really lives at.
 */
export function createSiteNav(slug: string) {
  const base = `${CONCEPT_SITES_PATH}/${slug}`;
  const full = (href: string) => {
    if (!href.startsWith("/")) return href;
    return href.startsWith("/#") || href === "/"
      ? `${base}${href.slice(1)}`
      : `${base}${href}`;
  };

  function Link({ href, ...props }: LinkProps) {
    return <NextLink href={full(href)} {...props} />;
  }

  function usePathname(): string {
    const pathname = useNextPathname();
    return pathname.startsWith(base)
      ? pathname.slice(base.length) || "/"
      : pathname;
  }

  function useRouter() {
    const router = useNextRouter();
    return useMemo(
      () => ({
        push: (href: string, options?: { scroll?: boolean }) =>
          router.push(full(href), options),
        replace: (href: string, options?: { scroll?: boolean }) =>
          router.replace(full(href), options),
      }),
      [router],
    );
  }

  return { Link, usePathname, useRouter };
}
