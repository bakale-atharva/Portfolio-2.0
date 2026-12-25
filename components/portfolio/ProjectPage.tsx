import { ExternalLink } from "lucide-react";
import type { Project } from "@/lib/content";
import { Container } from "@/components/portfolio/Container";
import { Screenshot } from "@/components/portfolio/Screenshot";
import { imageUrl, outsideUrl } from "@/lib/project";

const BUTTON =
  "inline-flex min-h-11 items-center gap-2 px-4 text-[14px] font-medium transition-colors";

/** The top of a project's page. Anything the project lacks is left out. */
export function ProjectOverview({ project }: { project: Project }) {
  const liveUrl = outsideUrl(project.liveUrl);
  const githubUrl = outsideUrl(project.githubUrl);
  const image = imageUrl(project.image);
  const technologies = project.technologies.filter((name) => name.trim());

  return (
    <article className="py-12 sm:py-16">
      <Container>
        <h1 className="max-w-[16ch] text-[44px] sm:text-[64px] lg:text-[88px] leading-[0.95] font-semibold tracking-[-0.04em] wrap-break-word">
          {project.title}
        </h1>

        <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {project.summary && (
              <p className="max-w-[60ch] text-[17px] sm:text-[19px] leading-[1.55] wrap-break-word">
                {project.summary}
              </p>
            )}
            {(liveUrl || githubUrl) && (
              <div className="flex flex-wrap gap-2">
                {liveUrl && (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${BUTTON} bg-primary text-primary-foreground hover:bg-primary/85`}
                  >
                    Open live site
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
                    View source
                    <span className="sr-only">, opens in a new tab</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          <dl className="self-start border-t border-rule text-[14px] leading-6 lg:col-span-5">
            <Fact name="Role" value={project.role} />
            <Fact name="Year" value={project.year} />
            <Fact name="Built with" value={technologies.join(", ")} />
          </dl>
        </div>

        {image && (
          <div className="relative mt-12 aspect-[16/10] overflow-hidden border border-rule bg-tile">
            <Screenshot
              src={image}
              alt={`Screenshot of ${project.title}`}
              sizes="(max-width: 1280px) 100vw, 1216px"
              eager
              className="object-top"
            />
          </div>
        )}
      </Container>
    </article>
  );
}

function Fact({ name, value }: { name: string; value: string }) {
  if (!value.trim()) return null;
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-b border-border py-2.5">
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="wrap-break-word">{value}</dd>
    </div>
  );
}
