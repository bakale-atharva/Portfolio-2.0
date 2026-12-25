import Link from "next/link";
import { ArrowUp } from "lucide-react";
import type { Profile } from "@/lib/content";
import type { HomeSection } from "@/lib/sections";
import { LinkPending } from "@/components/motion/LinkPending";
import { Mark } from "@/components/datamatics/Marks";
import { PrivacyChoicesButton } from "@/components/portfolio/ConsentBanner";
import { Container } from "@/components/portfolio/Container";

const LINK =
  "tap inline-flex min-h-11 items-center text-[12px] text-muted-foreground underline hover:text-foreground transition-colors sm:min-h-8";

interface FooterProps {
  profile: Profile;
  /** Links to the homepage sections. Only the homepage has them to link to. */
  sections?: HomeSection[];
}

export function Footer({ profile, sections }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer data-cta className="bg-background py-8">
      <Container>
        {sections && (
          <nav
            aria-label="Footer"
            className="mb-6 flex flex-wrap gap-x-6 border-b border-border pb-4"
          >
            {sections.map(({ id, name }) => (
              <a
                key={id}
                href={`#${id}`}
                className="tap inline-flex h-11 items-center text-[13.5px] text-muted-foreground hover:text-foreground transition-colors"
              >
                {name}
              </a>
            ))}
          </nav>
        )}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <a
              href="#top"
              className="inline-flex h-11 items-center gap-2 text-foreground hover:opacity-80 transition-opacity"
              aria-label={`${profile.name}, back to top`}
            >
              <Mark size={16} />
              <span className="text-[15px] font-semibold tracking-[-0.03em]">
                {profile.name}
              </span>
            </a>
            <span className="data text-[11px] text-faint">/</span>
            <span className="data text-[11px] text-muted-foreground">
              {currentYear}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a href={`mailto:${profile.email}`} className={`${LINK} wrap-anywhere`}>
              {profile.email}
            </a>
            {(
              [
                ["Résumé", "/resume"],
                ["Privacy", "/privacy"],
                ["Terms", "/terms"],
              ] as const
            ).map(([name, href]) => (
              <Link key={href} href={href} className={LINK}>
                {name}
                <LinkPending />
              </Link>
            ))}
            <PrivacyChoicesButton />
            <span className="inline-flex items-center gap-2 data text-[11px] text-muted-foreground uppercase">
              <span
                aria-hidden="true"
                className="size-[7px] bg-state-completed inline-block"
              />
              <span>{profile.availability}</span>
            </span>

            <a
              href="#top"
              className="inline-flex items-center gap-1.5 h-11 sm:h-8 px-3 border border-rule text-[12px] text-foreground hover:border-foreground transition-colors"
            >
              <span>Top</span>
              <ArrowUp className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </Container>
    </footer>
  );
}
