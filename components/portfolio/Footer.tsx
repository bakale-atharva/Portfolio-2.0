import { ArrowUp } from "lucide-react";
import type { Profile } from "@/lib/content";
import { Mark } from "@/components/datamatics/Marks";
import { PrivacyChoicesButton } from "@/components/portfolio/ConsentBanner";
import { Container } from "@/components/portfolio/Container";

interface FooterProps {
  profile: Profile;
}

export function Footer({ profile }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-background py-8">
      <Container>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <a
              href="#top"
              className="inline-flex items-center gap-2 text-foreground hover:opacity-80 transition-opacity"
              aria-label="Back to top"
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
              className="inline-flex items-center gap-1.5 h-8 px-3 border border-rule text-[12px] text-foreground hover:border-foreground transition-colors"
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
