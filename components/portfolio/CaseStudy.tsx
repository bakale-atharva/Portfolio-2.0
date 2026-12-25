import type { ReactNode } from "react";
import type { CaseStudy as CaseStudyContent } from "@/lib/content";
import { ArchitectureDiagram } from "@/components/portfolio/ArchitectureDiagram";
import { Container } from "@/components/portfolio/Container";
import { Screenshot } from "@/components/portfolio/Screenshot";
import { cleanDiagram } from "@/lib/diagram";
import { imageUrl } from "@/lib/project";

/**
 * The write-up under a project's summary. Each part appears only when it has
 * something in it, and the contents list follows suit.
 */
export function CaseStudy({ study }: { study: CaseStudyContent }) {
  const constraints = study.constraints.filter((item) => item.trim());
  const decisions = study.decisions.filter((item) => item.title.trim());
  const screenshots = study.screenshots.flatMap((shot) => {
    const src = imageUrl(shot.image);
    return src ? [{ ...shot, src }] : [];
  });

  const sections: { id: string; title: string; body: ReactNode }[] = [];
  if (study.problem.trim()) {
    sections.push({
      id: "problem",
      title: "Problem",
      body: (
        <>
          <Prose text={study.problem} />
          <Aside title="Who it's for" text={study.audience} />
        </>
      ),
    });
  }
  if (study.role.trim() || constraints.length > 0) {
    sections.push({
      id: "role",
      title: "Role and constraints",
      body: (
        <>
          <Prose text={study.role} />
          {constraints.length > 0 && (
            <ul className="max-w-[65ch] divide-y divide-border border-y border-border">
              {constraints.map((item) => (
                <li key={item} className="py-3 wrap-break-word">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </>
      ),
    });
  }
  if (cleanDiagram(study.diagram).nodes.length > 0) {
    sections.push({
      id: "architecture",
      title: "How it works",
      body: <ArchitectureDiagram diagram={study.diagram} />,
    });
  }
  if (decisions.length > 0) {
    sections.push({
      id: "decisions",
      title: "Decisions",
      body: (
        <ol className="space-y-10">
          {decisions.map((decision) => (
            <li key={decision.title} className="border-t border-rule pt-5">
              <h3 className="max-w-[40ch] text-[19px] sm:text-[22px] font-semibold leading-[1.25] tracking-[-0.02em] wrap-break-word">
                {decision.title}
              </h3>
              <div className="mt-4 grid gap-x-10 gap-y-5 md:grid-cols-2">
                <Side title="What I chose" text={decision.choice} />
                <Side title="What I gave up" text={decision.tradeoff} muted />
              </div>
            </li>
          ))}
        </ol>
      ),
    });
  }
  if (screenshots.length > 0) {
    sections.push({
      id: "screens",
      title: "Screens",
      body: (
        <div className="space-y-8">
          {screenshots.map((shot) => (
            <figure key={shot.src}>
              <div className="relative aspect-[16/10] overflow-hidden border border-rule bg-tile">
                <Screenshot
                  src={shot.src}
                  alt={shot.alt}
                  sizes="(max-width: 1024px) 100vw, 920px"
                  className="object-top"
                />
              </div>
              {shot.caption.trim() && (
                <figcaption className="mt-3 max-w-[65ch] text-[14px] leading-6 text-muted-foreground">
                  {shot.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      ),
    });
  }
  if (study.outcome.trim()) {
    sections.push({
      id: "outcome",
      title: "Outcome",
      body: <Prose text={study.outcome} />,
    });
  }
  if (study.nextSteps.trim()) {
    sections.push({
      id: "next",
      title: "What I'd change",
      body: <Prose text={study.nextSteps} />,
    });
  }
  if (sections.length === 0) return null;

  return (
    <div className="border-t border-rule">
      <Container className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12 xl:gap-20">
        <nav aria-label="On this page" className="hidden lg:block">
          <ul className="sticky top-0 py-16 text-[14px]">
            {sections.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="tap flex min-h-9 items-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="divide-y divide-rule">
          {sections.map(({ id, title, body }) => (
            <section
              key={id}
              aria-labelledby={id}
              className="space-y-6 py-12 sm:py-16 text-[16px] leading-[1.7]"
            >
              <h2
                id={id}
                className="scroll-mt-12 text-[30px] sm:text-[44px] leading-none font-semibold tracking-[-0.04em]"
              >
                {title}
              </h2>
              {body}
            </section>
          ))}
        </div>
      </Container>
    </div>
  );
}

/** A blank line in the dashboard starts a new paragraph. */
function Prose({ text, className = "" }: { text: string; className?: string }) {
  const paragraphs = text.split(/\n\s*\n/).filter((part) => part.trim());
  if (paragraphs.length === 0) return null;
  return (
    <div className={`max-w-[65ch] space-y-4 wrap-break-word ${className}`}>
      {paragraphs.map((part, i) => (
        <p key={i}>{part.trim()}</p>
      ))}
    </div>
  );
}

function Aside({ title, text }: { title: string; text: string }) {
  if (!text.trim()) return null;
  return (
    <div className="max-w-[65ch] border-l border-foreground pl-5">
      <h3 className="text-[14px] font-medium">{title}</h3>
      <Prose text={text} className="text-muted-foreground" />
    </div>
  );
}

function Side({
  title,
  text,
  muted = false,
}: {
  title: string;
  text: string;
  muted?: boolean;
}) {
  if (!text.trim()) return null;
  return (
    <div className="text-[15px] leading-[1.65]">
      <h4 className="mb-1 text-[13px] text-muted-foreground">{title}</h4>
      <Prose text={text} className={muted ? "text-muted-foreground" : ""} />
    </div>
  );
}
