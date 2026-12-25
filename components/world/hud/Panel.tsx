"use client";

import Link from "next/link";
import { ArrowRight, ExternalLink, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { ContactForm } from "@/components/portfolio/ContactForm";
import { outsideUrl, projectPath } from "@/lib/project";
import type { CityContent, Stop } from "@/lib/world/layout";
import { closePanel, startTour, visit } from "@/lib/world/sim";

const BUTTON =
  "inline-flex min-h-11 items-center gap-2 border border-rule px-3.5 text-left text-[13px] font-medium hover:border-foreground transition-colors cursor-pointer";
const PRIMARY =
  "inline-flex min-h-11 items-center gap-2 bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary/85 transition-colors cursor-pointer";

/** Beside the view, or a sheet at the bottom on phones. */
export function Panel({
  id,
  stops,
  content,
  next,
}: {
  /** A stop, or `stops` for the list of them. */
  id: string;
  stops: Stop[];
  content: CityContent;
  next: Stop;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLElement>(null);

  // It opens while driving, so tell screen readers and bring the keyboard here.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    const world = panel.current?.closest<HTMLElement>(".world-full");
    return () => {
      if (!document.activeElement || document.activeElement === document.body) {
        world?.focus({ preventScroll: true });
      }
    };
  }, [id]);

  const project = content.projects.find(({ slug }) => id === `project:${slug}`);
  let label = "";
  let title = "";
  let body: ReactNode = null;
  if (id === "stops") {
    label = "Go straight to";
    title = "Stops";
    body = <Stops stops={stops} />;
  } else if (id === "contact") {
    label = "End of the street";
    title = "Tell me what you need";
    body = <ContactForm email={content.email} services={content.services} />;
  } else if (project) {
    label = [project.role, project.year].filter(Boolean).join(" / ");
    title = project.title;
    body = <ProjectDetails project={project} />;
  }
  if (!body) return null;

  return (
    <section
      ref={panel}
      data-tall={id === "contact" ? "" : undefined}
      aria-labelledby="world-panel-title"
      className="world-panel absolute flex flex-col border-foreground bg-background text-foreground"
    >
      <header className="flex items-start justify-between gap-3 border-b border-rule py-3 pl-5 pr-3">
        <div className="min-w-0 pt-1">
          {label && <p className="signal-label">{label}</p>}
          <h2
            ref={heading}
            id="world-panel-title"
            tabIndex={-1}
            className="mt-1 text-[24px] sm:text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] wrap-break-word outline-none"
          >
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={closePanel}
          aria-label={id === "contact" ? "Close and go back to the start" : "Close"}
          className="inline-flex size-11 shrink-0 items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </header>
      <div
        key={id}
        // Smooth scrolling is paused in here and would swallow the wheel.
        data-lenis-prevent
        className="min-h-0 grow space-y-4 overflow-y-auto overscroll-contain px-5 py-4"
      >
        {body}
      </div>
      {project && (
        // On phones the sheet covers the driving controls.
        <footer className="border-t border-rule p-3 sm:hidden">
          <button
            type="button"
            className={`${BUTTON} w-full justify-between`}
            onClick={() => startTour(next)}
          >
            <span className="truncate">Fly to {next.label}</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </footer>
      )}
    </section>
  );
}

function ProjectDetails({ project }: { project: CityContent["projects"][number] }) {
  const { slug, title, summary } = project;
  const liveUrl = outsideUrl(project.liveUrl);
  const githubUrl = outsideUrl(project.githubUrl);
  return (
    <>
      <p className="text-[14px] leading-6 text-muted-foreground">{summary}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={projectPath(slug)} className={PRIMARY}>
          View project
          <span className="sr-only">: {title}</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
        {liveUrl && (
          <OutLink href={liveUrl} of={title}>
            Live site
          </OutLink>
        )}
        {githubUrl && (
          <OutLink href={githubUrl} of={title}>
            Source
          </OutLink>
        )}
      </div>
    </>
  );
}

function OutLink({
  href,
  of,
  children,
}: {
  href: string;
  of: string;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={BUTTON}>
      <span>
        {children}
        <span className="sr-only"> of {of}, opens in a new tab</span>
      </span>
      <ExternalLink className="size-3.5" aria-hidden="true" />
    </a>
  );
}

/** Every stop as a plain button, for anyone who can't or won't drive. */
function Stops({ stops }: { stops: Stop[] }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {stops.map((stop) => (
        <li key={stop.id}>
          <button
            type="button"
            onClick={() => visit(stop)}
            className="flex min-h-11 w-full items-center justify-between gap-3 px-1 text-left text-[14px] hover:bg-accent transition-colors cursor-pointer"
          >
            <span className="min-w-0 truncate">{stop.label}</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
