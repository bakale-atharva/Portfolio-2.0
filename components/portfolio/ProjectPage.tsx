import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import type { Project } from "@/lib/content";
import { EnquiryLink } from "@/components/portfolio/EnquiryLink";
import { Container } from "@/components/portfolio/Container";
import { LinkPending } from "@/components/motion/LinkPending";
import { SharedShot } from "@/components/motion/PageWipe";
import { Screenshot } from "@/components/portfolio/Screenshot";
import { imageUrl, outsideUrl, projectPath } from "@/lib/project";

const BUTTON =
  "inline-flex min-h-11 items-center gap-2 px-4 text-[14px] font-medium transition-colors";

/** The top of a project's page. Anything the project lacks is left out. */
export function ProjectOverview({ project }: { project: Project }) {
  const liveUrl = outsideUrl(project.liveUrl);
  const githubUrl = outsideUrl(project.githubUrl);
  const image = imageUrl(project.image);
  const facts = [
    ["Role", project.role],
    ["Year", project.year],
    ["Built with", project.technologies.filter((name) => name.trim()).join(", ")],
  ].filter(([, value]) => value.trim());

  return (
    <article className="pt-4 pb-12 sm:pt-8 sm:pb-16">
      <Container>
        {image && (
          <SharedShot slug={project.slug}>
            <div className="relative mb-8 aspect-[16/10] max-h-[50svh] w-full overflow-hidden border border-rule bg-tile sm:mb-12">
              <Screenshot
                src={image}
                alt={`Screenshot of ${project.title}`}
                sizes="(max-width: 1280px) 100vw, 1216px"
                eager
                className="object-top"
              />
            </div>
          </SharedShot>
        )}

        <h1 className="max-w-[16ch] text-[44px] sm:text-[64px] lg:text-[88px] leading-[0.95] font-semibold tracking-[-0.04em] wrap-break-word">
          {project.title}
        </h1>

        <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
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

          {facts.length > 0 && (
            <dl className="min-w-0 self-start border-t border-rule text-[14px] leading-6 lg:col-span-5">
              {facts.map(([name, value]) => (
                <div
                  key={name}
                  className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-b border-border py-2.5"
                >
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd className="wrap-break-word">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </Container>
    </article>
  );
}

export function ProjectEnquiry({ project }: { project: string }) {
  return (
    <section
      aria-labelledby="enquiry"
      className="border-t border-rule py-12 sm:py-16"
    >
      <Container className="flex flex-wrap items-end justify-between gap-6">
        <h2
          id="enquiry"
          className="max-w-[18ch] text-[30px] sm:text-[44px] leading-none font-semibold tracking-[-0.04em]"
        >
          Need something like this?
        </h2>
        <EnquiryLink
          data-cta
          href="/#contact"
          enquiry={{ project }}
          className={`${BUTTON} bg-primary text-primary-foreground hover:bg-primary/85`}
        >
          Start a project
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </EnquiryLink>
      </Container>
    </section>
  );
}

export function ProjectPager({
  previous,
  next,
}: {
  previous: Project | null;
  next: Project | null;
}) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="More projects" className="border-t border-rule">
      <Container>
        <div className="grid sm:grid-cols-2 max-sm:divide-y divide-border">
          {next && (
            <Link
              href={projectPath(next.slug)}
              className="group flex min-w-0 items-center justify-between gap-4 py-6 sm:order-2 sm:col-start-2 sm:py-10 sm:pl-6"
            >
              <span className="min-w-0">
                <span className="block text-[13px] text-muted-foreground">
                  Next project
                </span>
                <span className="mt-1 block truncate text-[24px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.03em] group-hover:underline">
                  {next.title}
                </span>
                <LinkPending />
              </span>
              <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          )}
          {previous && (
            <Link
              href={projectPath(previous.slug)}
              className="group flex min-w-0 items-center gap-4 py-6 sm:order-1 sm:row-start-1 sm:border-r sm:border-rule sm:py-10 sm:pr-6"
            >
              <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-[13px] text-muted-foreground">
                  Previous project
                </span>
                <span className="mt-1 block truncate text-[24px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.03em] group-hover:underline">
                  {previous.title}
                </span>
                <LinkPending />
              </span>
            </Link>
          )}
        </div>
      </Container>
    </nav>
  );
}
