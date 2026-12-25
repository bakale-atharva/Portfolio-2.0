import { Fragment, type ReactNode } from "react";
import type { PortfolioContent } from "@/lib/content";
import { getPortfolioContent } from "@/lib/portfolio";
import { homeSections, type SectionId } from "@/lib/sections";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { Header } from "@/components/portfolio/Header";
import { Hero } from "@/components/portfolio/Hero";
import { ProofRail } from "@/components/portfolio/ProofRail";
import { Projects } from "@/components/portfolio/Projects";
import { HowIWork } from "@/components/portfolio/HowIWork";
import { Services } from "@/components/portfolio/Services";
import { Skills } from "@/components/portfolio/Skills";
import { About } from "@/components/portfolio/About";
import { Contact } from "@/components/portfolio/Contact";
import { ConsentBanner } from "@/components/portfolio/ConsentBanner";
import { Footer } from "@/components/portfolio/Footer";
import { TwinDrawer } from "@/components/portfolio/TwinDrawer";
import { TwinSheet } from "@/components/portfolio/TwinSheet";

/**
 * The whole portfolio. `/demo` passes a 3D backdrop as `world`, `/` does not,
 * so the main page never references the 3D code.
 */
export async function PortfolioPage({
  world,
}: {
  world?: (content: PortfolioContent) => ReactNode;
}) {
  const content = await getPortfolioContent();

  if (!content) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-6">
        <div className="max-w-xl w-full border border-rule">
          <div
            aria-hidden="true"
            className="h-8 border-b border-rule opacity-60"
            style={{
              background:
                "repeating-linear-gradient(90deg, var(--border) 0 1px, transparent 1px 6px)",
            }}
          />
          <div className="p-6">
            <h1 className="text-[20px] leading-7 font-semibold tracking-[-0.02em]">
              Portfolio content not seeded yet
            </h1>
            <p className="mt-2 max-w-[60ch] text-[14px] leading-6 text-muted-foreground">
              Run{" "}
              <code className="data text-[13px] text-foreground">
                npx convex run seed:seedPortfolio
              </code>{" "}
              to load the initial content.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const {
    profile,
    hero,
    about,
    metrics,
    projects,
    projectCategories,
    services,
    howIWork,
    skillGroups,
    socialLinks,
  } = content;

  const sections = homeSections(howIWork ? [] : ["how-i-work"]);
  const render: Record<SectionId, (step: string) => ReactNode> = {
    services: (step) => (
      <Services services={services} projects={projects} step={step} />
    ),
    work: (step) => (
      <Projects projects={projects} categories={projectCategories} step={step} />
    ),
    "how-i-work": (step) =>
      howIWork && <HowIWork content={howIWork} step={step} />,
    about: (step) => <About profile={profile} about={about} step={step} />,
    skills: (step) => <Skills skillGroups={skillGroups} step={step} />,
    contact: (step) => (
      <Contact
        profile={profile}
        socialLinks={socialLinks}
        services={services}
        step={step}
      />
    ),
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SmoothScroll />
      <div className="scroll-progress" aria-hidden="true" />

      <Header profile={profile} projects={projects} sections={sections} />
      <main id="top" className="grow">
        <Hero profile={profile} hero={hero} backdrop={world?.(content)} />
        <ProofRail metrics={metrics} />
        {sections.map(({ id, step }) => (
          <Fragment key={id}>{render[id](step)}</Fragment>
        ))}
      </main>
      <Footer profile={profile} sections={sections} />
      {process.env.TWIN_VERSION === "eve" ? (
        <TwinSheet
          name={profile.name}
          site={{
            projects,
            services,
            hasHowIWork: !!howIWork,
            links: socialLinks.map(({ url }) => url),
          }}
        />
      ) : (
        <TwinDrawer ownerName={profile.name} />
      )}
      <ConsentBanner />
    </div>
  );
}
