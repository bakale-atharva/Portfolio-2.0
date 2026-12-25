import type { ReactNode } from "react";
import { Decode } from "@/components/motion/Decode";
import { Reveal } from "@/components/motion/Reveal";

interface SectionHeaderProps {
  label: string;
  /** Place on the page. Wins over a number written in the label. */
  step?: string;
  title?: ReactNode;
  blurb?: ReactNode;
  meta?: ReactNode;
  className?: string;
}

export function parseSectionLabel(label: string) {
  const match = label.match(/^\s*(?:\/\/)?\s*(\d+)\s+(.*)$/);
  if (!match) return { step: null, text: label.replace(/^\s*\/\/\s*/, "") };
  return { step: String(match[1]).padStart(2, "0"), text: match[2] };
}

export function SectionHeader({
  label,
  step: place,
  title,
  blurb,
  meta,
  className = "",
}: SectionHeaderProps) {
  const parsed = parseSectionLabel(label);
  const step = place ?? parsed.step;
  const { text } = parsed;

  return (
    <Reveal yOffset={4}>
      <header className={`border-b border-rule pb-6 mb-10 ${className}`}>
        <div className="signal-label flex items-center gap-2 mb-4">
          {step && <span className="text-foreground">{step}</span>}
          {step && <span className="text-faint">/</span>}
          <span>{text}</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="min-w-0 flex-1">
            {title && (
              <h2 className="text-[36px] sm:text-[44px] lg:text-[64px] leading-[0.95] font-semibold tracking-[-0.04em] text-foreground">
                <Decode>{title}</Decode>
              </h2>
            )}
            {blurb && (
              <p className="text-[14px] leading-6 text-muted-foreground mt-4 max-w-[60ch]">
                {blurb}
              </p>
            )}
          </div>

          {meta && (
            <div className="data text-[11px] leading-5 tracking-[0.14em] text-muted-foreground uppercase sm:text-right">
              {meta}
            </div>
          )}
        </div>
      </header>
    </Reveal>
  );
}
