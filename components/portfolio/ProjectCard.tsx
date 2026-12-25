import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import type { Project } from "@/lib/content";
import { StageGauge } from "@/components/datamatics/Marks";
import { LinkPending } from "@/components/motion/LinkPending";
import { SharedShot } from "@/components/motion/PageWipe";
import { Screenshot } from "@/components/portfolio/Screenshot";
import { imageUrl, outsideUrl, projectPath } from "@/lib/project";

const BUTTON =
  "inline-flex min-h-11 items-center gap-2 px-3.5 text-[13px] font-medium transition-colors";

interface ProjectCardProps {
  project: Project;
  index: number;
}

export function ProjectCard({ project, index }: ProjectCardProps) {
  const cardId = `PRJ-${String(index + 1).padStart(2, "0")}`;
  const image = imageUrl(project.image);
  const liveUrl = outsideUrl(project.liveUrl);
  const githubUrl = outsideUrl(project.githubUrl);
  // Without a picture there is nothing to set the details beside.
  const isShowcase = !image || project.layout === "showcase";
  const isReverse = !isShowcase && index % 2 === 1;

  return (
    <article className="border border-rule bg-background">
      <div
        className={`grid grid-cols-1 ${
          isShowcase ? "grid-cols-1" : "lg:grid-cols-12"
        } items-stretch`}
      >
        {/* Plate: grayscale screenshot inside a 1px hairline frame */}
        {image && (
          <div
            className={`relative bg-tile p-4 sm:p-6 flex items-center justify-center border-b lg:border-b-0 border-rule ${
              isShowcase
                ? "h-80 sm:h-96 w-full lg:border-b"
                : `lg:col-span-7 ${
                    isReverse ? "lg:order-2 lg:border-l" : "lg:border-r"
                  }`
            }`}
          >
            <SharedShot slug={project.slug}>
              <div className="relative w-full h-64 sm:h-72 lg:h-80 overflow-hidden border border-rule bg-background">
                <Screenshot
                  src={image}
                  alt={`Screenshot of ${project.title}`}
                  className="object-center"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 40vw"
                />
              </div>
            </SharedShot>
          </div>
        )}

        {/* Details */}
        <div
          className={`p-5 sm:p-8 flex flex-col justify-between space-y-6 ${
            isShowcase ? "w-full" : "lg:col-span-5"
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <div className="inline-flex items-center gap-2.5">
                <span className="inverted data inline-flex h-6 shrink-0 items-center whitespace-nowrap px-2 text-[11px] font-medium">
                  {cardId}
                </span>
                <StageGauge type="completed" label="Shipped" />
                <span className="signal-label text-foreground">
                  {project.role}
                </span>
              </div>
              <span className="data text-[12px] text-muted-foreground">
                {project.year}
              </span>
            </div>

            <h3 className="text-[24px] sm:text-[32px] leading-[1.05] font-semibold tracking-[-0.03em] text-foreground">
              <Link
                href={projectPath(project.slug)}
                className="hover:underline wrap-break-word"
              >
                {project.title}
                <LinkPending />
              </Link>
            </h3>

            <p className="max-w-[65ch] text-[14px] leading-6 text-muted-foreground wrap-break-word">
              {project.summary}
            </p>
          </div>

          <div className="space-y-5 pt-4 border-t border-border">
            {/* Section 9.12: Labels are NOT pills — 7px square + 11px mono muted text */}
            <ul className="flex flex-wrap gap-x-4 gap-y-2">
              {project.technologies.map((tech) => (
                <li
                  key={tech}
                  className="data inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"
                >
                  <span
                    aria-hidden="true"
                    className="size-[7px] bg-rule inline-block shrink-0"
                  />
                  <span>{tech}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                href={projectPath(project.slug)}
                className={`${BUTTON} bg-primary text-primary-foreground hover:bg-primary/85`}
              >
                View project
                <span className="sr-only">: {project.title}</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
                <LinkPending />
              </Link>
              {liveUrl && (
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${BUTTON} border border-rule hover:border-foreground`}
                >
                  Live site
                  <span className="sr-only">, opens in a new tab</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${BUTTON} border border-rule hover:border-foreground`}
                >
                  Source
                  <span className="sr-only">, opens in a new tab</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
