"use client";

import { Link } from "@/concept-sites/pellworth/lib/nav";
import { usePathname } from "@/concept-sites/pellworth/lib/nav";
import { getTreatmentBySlug } from "@/concept-sites/pellworth/lib/treatments";

const NAV_ITEMS = [
  { href: "/treatments", label: "Treatments" },
  { href: "/visit", label: "Visit" },
  { href: "/book", label: "Book" },
] as const;

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Pages that open on the dark studio get a light menu laid over it.
  const onStudio =
    pathname === "/" ||
    (pathname.startsWith("/treatments/") &&
      getTreatmentBySlug(pathname.split("/")[2]) !== undefined);

  return (
    <div className="min-h-screen flex flex-col bg-ground text-ink">
      <div
        className={`pw-gutter py-2 text-[13px] leading-[1.4] border-b relative z-30 ${
          onStudio
            ? "bg-[#060707] text-ground border-ground/15"
            : "bg-ground text-ink border-[var(--hairline)]"
        }`}
        role="note"
      >
        Concept site by Atharva Bakale. Please don&apos;t enter real details.
      </div>

      <div className="relative z-20">
      <header
        className={`${
          onStudio
            ? "absolute top-0 left-0 right-0 text-ground"
            : "border-b border-[var(--hairline)] bg-ground text-ink"
        } pw-gutter`}
      >
        <div className="flex items-center justify-between gap-4 min-h-16">
          <Link
            href="/"
            className={`font-heading text-[22px] leading-none tracking-[-0.01em] no-underline py-2 shrink-0 ${
              onStudio ? "text-ground" : "text-ink"
            }`}
          >
            Pellworth
          </Link>

          <nav aria-label="Main">
            <ul className="flex items-center gap-5 sm:gap-8 list-none m-0 p-0">
              {NAV_ITEMS.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href === "/treatments" &&
                    pathname.startsWith("/treatments/")) ||
                  (item.href === "/book" &&
                    pathname.startsWith("/book/"));
                return (
                  <li key={item.href} className="shrink-0">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex items-center min-h-[44px] text-[15px] sm:text-[16px] font-medium no-underline transition-colors ${
                        onStudio
                          ? "text-ground hover:text-blush"
                          : active
                          ? "text-action underline underline-offset-4 decoration-1"
                          : "text-ink hover:text-action"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>
      </div>

      <main className="flex-1">{children}</main>
    </div>
  );
}
