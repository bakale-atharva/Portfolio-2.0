"use client";

import { createSiteNav } from "@/concept-sites/nav";

const nav = createSiteNav("tallow-reed");

export const Link = nav.Link;
export const usePathname = nav.usePathname;
export const useRouter = nav.useRouter;
