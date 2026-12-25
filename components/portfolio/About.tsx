import Link from "next/link";
import { Download, ShieldCheck, Zap } from "lucide-react";
import type { AboutContent, Profile } from "@/lib/content";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/portfolio/Container";
import { SectionHeader } from "@/components/portfolio/SectionHeader";

interface AboutProps {
  profile: Profile;
  about: AboutContent;
  step: string;
}

export function About({ profile, about, step }: AboutProps) {
  return (
    <section
      id="about"
      className="py-16 sm:py-24 border-b border-rule bg-background"
    >
      <Container>
        <SectionHeader
          label={about.sectionLabel}
          step={step}
          title={about.heading}
          blurb={about.intro}
          meta={<span>{profile.location}</span>}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 border border-rule divide-y lg:divide-y-0 lg:divide-x divide-rule">
          {/* Left Column: Bio, Philosophy & Strengths */}
          <div className="lg:col-span-7 flex flex-col">
            <Reveal yOffset={4}>
              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <span className="inverted data inline-flex h-6 items-center px-2 text-[11px] font-medium uppercase">
                    {profile.role}
                  </span>
                </div>

                <h3 className="text-[24px] sm:text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-foreground">
                  {about.cardHeading}
                </h3>

                <p className="text-[14.5px] leading-[1.7] text-muted-foreground max-w-[72ch]">
                  {profile.bio}
                </p>

                <div className="border-t border-border pt-5 text-[14px] leading-6 text-foreground flex items-start gap-3">
                  <Zap
                    className="size-4 text-muted-foreground shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <p>
                    <span className="font-medium">{about.philosophyLabel}</span>{" "}
                    <span className="text-muted-foreground">
                      {about.philosophy}
                    </span>
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal yOffset={4} delay={0.05}>
              <div className="border-t border-rule">
                <div className="signal-label px-6 sm:px-8 py-3 border-b border-border">
                  {about.strengthsLabel}
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-border">
                  {about.strengths.map((item, i) => (
                    <li
                      key={item.title}
                      className={`p-5 sm:p-6 space-y-1.5 ${
                        i % 2 === 1 ? "sm:border-l sm:border-border" : ""
                      } ${i >= 2 ? "sm:border-t sm:border-border" : ""}`}
                    >
                      <div className="flex items-start gap-2.5 text-[14px] font-medium text-foreground">
                        <span
                          aria-hidden="true"
                          className="size-[7px] bg-foreground shrink-0 mt-1.5"
                        />
                        <span>{item.title}</span>
                      </div>
                      <p className="text-[13px] leading-5 text-muted-foreground pl-[17px]">
                        {item.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          {/* Right Column: Status Sheet & Resume CTA */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <Reveal yOffset={4} delay={0.1}>
              <div className="h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-rule px-6 py-3.5">
                    <span className="signal-label text-foreground">
                      {about.statusLabel}
                    </span>
                    <ShieldCheck
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="p-6 sm:p-8 space-y-5">
                    <div className="inline-flex items-center gap-2 border border-rule px-2.5 h-7">
                      <span
                        aria-hidden="true"
                        className="size-[7px] bg-state-completed inline-block"
                      />
                      <span className="data text-[11px] uppercase text-foreground">
                        {profile.availability}
                      </span>
                    </div>

                    <p className="text-[14px] leading-6 text-muted-foreground">
                      {about.availabilityNote}
                    </p>
                  </div>
                </div>

                <div className="border-t border-rule p-6 sm:p-8 space-y-3">
                  <Link
                    href="/resume"
                    className="flex min-h-11 items-center justify-center bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary/85 transition-colors"
                  >
                    View résumé
                  </Link>
                  {profile.resumeUrl && (
                    <>
                      <a
                        href={profile.resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2.5 min-h-11 px-4 border border-rule hover:border-foreground text-[13px] font-medium transition-colors"
                      >
                        <Download className="size-4" aria-hidden="true" />
                        <span>{about.resumeCtaLabel}</span>
                      </a>

                      <p className="data text-[11px] text-center text-muted-foreground">
                        {about.resumeNote}
                      </p>
                    </>
                  )}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
