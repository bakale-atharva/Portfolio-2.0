import type { ReactNode } from "react";
import { ArrowDownRight, ArrowRight, MapPin } from "lucide-react";
import type { HeroContent, Profile } from "@/lib/content";
import { TickBar } from "@/components/datamatics/Marks";
import { EnterWorldButton } from "@/components/world/EnterWorldButton";
import { Container } from "@/components/portfolio/Container";

interface HeroProps {
  profile: Profile;
  hero: HeroContent;
  /** The 3D city, on pages that have one. */
  backdrop?: ReactNode;
}

function enterDelay(ms: number) {
  return { "--enter-delay": `${ms}ms` } as React.CSSProperties;
}

export function Hero({ profile, hero, backdrop }: HeroProps) {
  const { panel } = hero;

  return (
    <section
      className={`relative border-b border-rule bg-background py-12 sm:py-16 lg:py-20 ${
        backdrop ? "pb-[34svh] sm:pb-[34svh] lg:pb-[34svh]" : ""
      }`}
    >
      {backdrop}
      <Container className="relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Headline, Bio, CTAs */}
          <div className="lg:col-span-7 flex flex-col space-y-6">
            <div
              className="datamatics-enter flex flex-wrap items-center gap-x-4 gap-y-2"
              style={enterDelay(0)}
            >
              <span className="inline-flex items-center gap-2 signal-label">
                <span
                  aria-hidden="true"
                  className="size-[7px] bg-state-completed inline-block"
                />
                <span className="text-foreground">{profile.availability}</span>
              </span>
              <span className="data text-[11px] text-faint">/</span>
              <span className="inline-flex items-center gap-1.5 data text-[11px] text-muted-foreground uppercase">
                <MapPin className="size-3.5" aria-hidden="true" />
                <span>{profile.location}</span>
              </span>
            </div>

            <div className="datamatics-enter" style={enterDelay(40)}>
              <h1 className="text-[44px] sm:text-[64px] xl:text-[84px] leading-[0.95] font-semibold tracking-[-0.04em] text-foreground">
                {hero.headlineLead}{" "}
                <span className="inverted inline-block px-2 pb-1">
                  {hero.headlineAccent}
                </span>{" "}
                {hero.headlineTrail}
              </h1>
            </div>

            <div
              className="datamatics-enter space-y-3 pt-2"
              style={enterDelay(80)}
            >
              <p className="text-[18px] sm:text-[22px] leading-[1.3] font-medium tracking-[-0.02em] text-foreground max-w-2xl">
                {profile.tagline}
              </p>
              <p className="text-[14.5px] leading-[1.7] text-muted-foreground max-w-[65ch]">
                {profile.bio}
              </p>
            </div>

            <div
              className="datamatics-enter flex flex-wrap items-center gap-3 pt-2"
              style={enterDelay(120)}
            >
              {backdrop && <EnterWorldButton variant="hero" />}
              <a
                href={hero.primaryCta.href}
                className={`inline-flex items-center gap-2 h-9 px-4 text-[14px] font-medium transition-colors ${
                  backdrop
                    ? "border border-rule bg-background text-foreground hover:border-foreground"
                    : "bg-primary text-primary-foreground hover:bg-primary/85"
                }`}
              >
                <span>{hero.primaryCta.label}</span>
                <ArrowDownRight className="size-4" aria-hidden="true" />
              </a>

              <a
                href={hero.secondaryCta.href}
                className="inline-flex items-center gap-2 h-9 px-4 border border-rule bg-background text-foreground hover:border-foreground text-[14px] font-medium transition-colors"
              >
                <span>{hero.secondaryCta.label}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right Column: Ruled System Telemetry Panel */}
          <div className="lg:col-span-5 datamatics-enter" style={enterDelay(100)}>
            <div className="border border-rule bg-background">
              <div className="flex items-center justify-between gap-4 border-b border-rule px-4 h-9">
                <span className="signal-label text-foreground">
                  {panel.signal}
                </span>
                <span className="inline-flex items-center gap-1.5 data text-[11px] text-muted-foreground uppercase">
                  <span
                    aria-hidden="true"
                    className="size-[7px] bg-state-completed inline-block"
                  />
                  <span>ACTIVE</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
                <span className="signal-label">{panel.roleLabel}</span>
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[13.5px] font-medium text-foreground truncate">
                    {profile.role}
                  </span>
                  <span className="inverted data inline-flex h-5 items-center px-1.5 text-[11px] font-medium shrink-0">
                    {panel.roleStatus}
                  </span>
                </div>
              </div>

              {panel.stats.map((stat) => (
                <div
                  key={stat.label}
                  className="border-b border-border last:border-b-0 px-4 py-3 space-y-2"
                >
                  <div className="flex justify-between items-center gap-4">
                    <span className="signal-label">{stat.label}</span>
                    <span className="data text-[12px] text-foreground">
                      {stat.value}
                    </span>
                  </div>
                  <TickBar
                    percent={stat.progress}
                    ticks={24}
                    label={`${stat.label}: ${stat.value}`}
                  />
                </div>
              ))}

              {panel.badges.length > 0 && (
                <div className="grid grid-cols-2 divide-x divide-rule">
                  {panel.badges.map((badge) => (
                    <div key={badge.label} className="px-4 py-3 space-y-1.5">
                      <div className="signal-label">{badge.label}</div>
                      <div>
                        <span
                          className={`data text-[12px] ${
                            badge.emphasis
                              ? "inverted inline-flex h-5 items-center px-1.5 text-[11px] font-medium"
                              : "text-foreground"
                          }`}
                        >
                          {badge.value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
