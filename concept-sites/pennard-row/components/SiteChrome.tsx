"use client";

import { Link } from "@/concept-sites/pennard-row/lib/nav";
import { usePathname } from "@/concept-sites/pennard-row/lib/nav";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isOffice = pathname.endsWith("/office");
  const isRepair = pathname.startsWith("/repair");

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isOffice ? "bg-ink text-paper pr-office" : "bg-paper text-ink"
      }`}
    >
      <div
        className={`pr-gutter py-2 text-[13px] leading-[1.35] border-b-2 relative z-30 ${
          isOffice
            ? "bg-ink text-paper border-paper/25"
            : "bg-paper text-ink border-ink/20"
        }`}
        role="note"
      >
        Concept site by Atharva Bakale. Please don&apos;t enter real details.
      </div>

      <header
        className={`pr-gutter relative z-20 border-b-2 ${
          isOffice
            ? "bg-ink text-paper border-paper/25"
            : "bg-paper text-ink border-ink"
        }`}
      >
        <div className="flex items-center justify-between gap-4 min-h-14">
          <Link
            href="/"
            className="pr-heading text-[22px] leading-none no-underline text-current py-2 shrink-0"
          >
            Pennard Row
          </Link>

          <nav aria-label="Main">
            <div className="flex items-center gap-6">
              <Link
                href="/"
                aria-current={
                  pathname === "/" || pathname.startsWith("/homes/")
                    ? "page"
                    : undefined
                }
                className="inline-flex items-center min-h-[48px] text-[15px] font-medium no-underline text-current hover:underline underline-offset-4"
              >
                <span className="hidden md:inline">Empty homes</span>
                <span className="md:hidden">Homes</span>
              </Link>
              <Link
                href="/repair"
                aria-current={isRepair ? "page" : undefined}
                className="inline-flex items-center min-h-[48px] text-[15px] font-medium no-underline text-current hover:underline underline-offset-4"
              >
                <span className="hidden md:inline">Report a repair</span>
                <span className="md:hidden">Repairs</span>
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>
    </div>
  );
}
