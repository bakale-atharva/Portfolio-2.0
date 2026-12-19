import Image from "next/image";
import { ExternalLink } from "lucide-react";
import type { Project } from "@/lib/content";
import { StageGauge } from "@/components/datamatics/Marks";

interface ProjectCardProps {
  project: Project;
  index: number;
}

export function ProjectCard({ project, index }: ProjectCardProps) {
  const cardId = `PRJ-${String(index + 1).padStart(2, "0")}`;
  const isShowcase = (project.layout ?? "standard") === "showcase";
  const isReverse = !isShowcase && index % 2 === 1;

  return (
    <article className="border border-rule bg-background">
      <div
        className={`grid grid-cols-1 ${
          isShowcase ? "grid-cols-1" : "lg:grid-cols-12"
        } items-stretch`}
      >
        {/* Plate: grayscale screenshot inside a 1px hairline frame */}
        <div
          className={`relative bg-tile p-4 sm:p-6 flex items-center justify-center border-b lg:border-b-0 border-rule ${
            isShowcase
              ? "h-80 sm:h-96 w-full lg:border-b"
              : `lg:col-span-7 ${
                  isReverse ? "lg:order-2 lg:border-l" : "lg:border-r"
                }`
          }`}
        >
          <div className="relative w-full h-64 sm:h-72 lg:h-80 overflow-hidden border border-rule bg-background">
            <Image
              src={project.image}
              alt={project.title}
              fill
              className="object-cover object-center grayscale contrast-[1.04]"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 40vw"
            />
            <div className="inverted data absolute top-0 left-0 z-10 h-6 px-2 text-[11px] font-medium inline-flex items-center">
              {cardId}
            </div>
          </div>
        </div>

        {/* Details */}
        <div
          className={`p-5 sm:p-8 flex flex-col justify-between space-y-6 ${
            isShowcase ? "w-full" : "lg:col-span-5"
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <div className="inline-flex items-center gap-2.5">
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
              {project.title}
            </h3>

            <p className="text-[14px] leading-6 text-muted-foreground">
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

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-9 px-3.5 bg-primary text-primary-foreground hover:bg-primary/85 text-[13px] font-medium transition-colors"
              >
                <span>Live preview</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>

              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-9 px-3.5 border border-rule bg-transparent text-foreground hover:border-foreground text-[13px] font-medium transition-colors"
                >
                  <span>Source</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
