import type { HowIWorkContent } from "@/lib/content";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/portfolio/Container";
import { SectionHeader } from "@/components/portfolio/SectionHeader";

export function HowIWork({
  content: { intro, steps },
  step,
}: {
  content: HowIWorkContent;
  step: string;
}) {
  return (
    <section
      id="how-i-work"
      className="py-16 sm:py-24 border-b border-rule bg-background"
    >
      <Container>
        <SectionHeader
          label="PROCESS"
          step={step}
          title="How I work"
          blurb={intro}
        />
        <Reveal yOffset={4}>
          <ol className="grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
            {steps.map(({ title, description }, index) => (
              <li
                key={index}
                className="min-w-0 bg-background p-5 sm:p-6 sm:last:odd:col-span-2 lg:last:odd:col-span-1"
              >
                <span className="data text-[12px] text-muted-foreground">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-[20px] leading-7 font-semibold tracking-[-0.02em] break-words">
                  {title}
                </h3>
                <p className="mt-2 max-w-[60ch] text-[14px] leading-6 text-muted-foreground whitespace-pre-line break-words">
                  {description}
                </p>
              </li>
            ))}
          </ol>
        </Reveal>
      </Container>
    </section>
  );
}
