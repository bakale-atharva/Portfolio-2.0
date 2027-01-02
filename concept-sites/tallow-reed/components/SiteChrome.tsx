"use client";

import { Link } from "@/concept-sites/tallow-reed/lib/nav";
import { usePathname } from "@/concept-sites/tallow-reed/lib/nav";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFirm = pathname.endsWith("/firm");

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isFirm ? "bg-ink text-white tr-firm" : "bg-white text-ink"
      }`}
    >
      <div
        className={`tr-gutter py-2 text-[15px] leading-[1.35] border-b relative z-30 ${
          isFirm
            ? "bg-ink text-white border-white/25"
            : "bg-white text-ink border-ink/20"
        }`}
        role="note"
      >
        Concept site by Atharva Bakale. Please don&apos;t enter real details.
      </div>

      <header
        className={`tr-gutter relative z-20 border-b ${
          isFirm
            ? "bg-ink text-white border-white/25"
            : "bg-white text-ink border-ink"
        }`}
      >
        <div className="flex items-center justify-between gap-4 min-h-14">
          <Link
            href="/"
            className="tr-heading text-[22px] leading-none no-underline text-current py-2 shrink-0"
          >
            Tallow &amp; Reed
          </Link>

          <nav aria-label="Main">
            <Link
              href="/checklist"
              className="inline-flex items-center min-h-[48px] text-[15px] font-semibold no-underline text-current hover:text-blue underline-offset-4 hover:underline"
            >
              Start my checklist
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>
    </div>
  );
}
