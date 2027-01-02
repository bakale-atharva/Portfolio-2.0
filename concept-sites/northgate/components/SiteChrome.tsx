"use client";

import { Link } from "@/concept-sites/northgate/lib/nav";
import { usePathname } from "@/concept-sites/northgate/lib/nav";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isHome ? "bg-blue text-chalk" : "bg-chalk text-black ng-light-page"
      }`}
    >
      <div
        className={`ng-gutter py-2 text-[13px] leading-[1.35] border-b-[3px] relative z-30 ${
          isHome
            ? "bg-black text-chalk border-chalk/25"
            : "bg-black text-chalk border-black"
        }`}
        role="note"
      >
        Concept site by Atharva Bakale. Please don&apos;t enter real details.
      </div>

      <header
        className={`ng-gutter relative z-20 border-b-[3px] ${
          isHome
            ? "bg-blue text-chalk border-chalk/25"
            : "bg-chalk text-black border-black"
        }`}
      >
        <div className="flex items-center justify-between gap-4 min-h-14">
          <Link
            href="/"
            className="ng-display text-[26px] leading-none no-underline text-current py-2 shrink-0"
          >
            NORTHGATE
          </Link>

          <nav aria-label="Main">
            <div className="flex items-center gap-6">
              {isHome ? (
                <>
                  <a
                    href="#week"
                    className="hidden md:inline-flex items-center min-h-[48px] text-[15px] font-medium uppercase tracking-[0.04em] no-underline text-current hover:text-yellow"
                  >
                    The week
                  </a>
                  <a
                    href="#week"
                    className="hidden md:inline-flex items-center min-h-[48px] text-[15px] font-medium uppercase tracking-[0.04em] no-underline text-current hover:text-yellow"
                  >
                    Book a free class
                  </a>
                  <a
                    href="#week"
                    className="md:hidden inline-flex items-center min-h-[48px] text-[15px] font-medium uppercase tracking-[0.04em] no-underline text-current hover:text-yellow"
                  >
                    Book
                  </a>
                </>
              ) : (
                <>
                  <Link
                    href="/#week"
                    className="hidden md:inline-flex items-center min-h-[48px] text-[15px] font-medium uppercase tracking-[0.04em] no-underline text-current hover:underline underline-offset-4"
                  >
                    The week
                  </Link>
                  <Link
                    href="/#week"
                    className="hidden md:inline-flex items-center min-h-[48px] text-[15px] font-medium uppercase tracking-[0.04em] no-underline text-current hover:underline underline-offset-4"
                  >
                    Book a free class
                  </Link>
                  <Link
                    href="/#week"
                    className="md:hidden inline-flex items-center min-h-[48px] text-[15px] font-medium uppercase tracking-[0.04em] no-underline text-current hover:underline underline-offset-4"
                  >
                    Book
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>
    </div>
  );
}
