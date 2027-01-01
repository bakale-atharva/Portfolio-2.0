import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import type { Project, Service } from "@/lib/content";
import { projectPath } from "@/lib/project";
import { samplePath, youtubeId } from "@/lib/sample";
import { LinkPending } from "@/components/motion/LinkPending";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/portfolio/Container";
import { EnquiryLink } from "@/components/portfolio/EnquiryLink";
import { SectionHeader } from "@/components/portfolio/SectionHeader";

interface ServicesProps {
  services: Service[];
  projects: Project[];
  step: string;
}

export function Services({ services, projects, step }: ServicesProps) {
  return (
    <section
      id="services"
      className="py-16 sm:py-24 border-b border-rule bg-background"
    >
      <Container>
        <SectionHeader
          label="SERVICES & OFFERS"
          step={step}
          title="Specialized capabilities"
          blurb="Tailored engineering and architecture services for teams demanding precision and speed."
          meta={<span>{String(services.length).padStart(2, "0")} OFFERS</span>}
        />

        <Reveal yOffset={4}>
          <ul className="border border-rule divide-y divide-rule">
            {services.map((service, index) => {
              const hasSample = youtubeId(service.videoUrl) !== null;
              return (
                <li key={`${service.id}-${index}`}>
                  <ServiceRow
                    service={service}
                    number={index + 1}
                    proof={(service.projectSlugs ?? []).flatMap(
                      (slug) => projects.find((p) => p.slug === slug) ?? [],
                    )}
                  />
                  {hasSample && (
                    <Link
                      href={samplePath(service.title)}
                      aria-label={`Check sample: ${service.title}`}
                      className="flex min-h-11 w-full items-center justify-between border-t border-border pl-[56px] pr-4 text-[14px] font-medium transition-colors hover:bg-foreground hover:text-background focus-visible:bg-foreground focus-visible:text-background focus-visible:outline-none sm:pl-[64px] sm:pr-6 md:pl-[100px]"
                    >
                      <span>Check sample</span>
                      <span className="flex items-center gap-2">
                        <LinkPending />
                        <ArrowRight
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}

function ServiceRow({
  service,
  number,
  proof,
}: {
  service: Service;
  number: number;
  proof: Project[];
}) {
  const questions = service.questions ?? [];
  const hasSide = proof.length > 0 || questions.length > 0;

  return (
    // A native <details>, so it works from the keyboard and without JavaScript.
    <details className="group">
      <summary className="grid cursor-pointer list-none grid-cols-[28px_minmax(0,1fr)_20px] items-start gap-x-3 p-4 hover:bg-tile transition-colors sm:px-6 sm:py-5 md:grid-cols-[52px_minmax(0,5fr)_minmax(0,6fr)_20px] md:gap-x-6 [&::-webkit-details-marker]:hidden">
        <span className="data pt-1 text-[12px] leading-5 text-muted-foreground">
          {String(number).padStart(2, "0")}
        </span>
        <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.02em] break-words">
          {service.title}
        </h3>
        <p className="col-start-2 mt-1 line-clamp-2 text-[14px] group-open:line-clamp-none leading-6 text-muted-foreground md:col-start-3 md:mt-0.5">
          {service.problem || service.description}
        </p>
        <Plus
          className="col-start-3 row-start-1 mt-1 size-5 transition-transform group-open:rotate-45 motion-reduce:transition-none md:col-start-4"
          aria-hidden="true"
        />
      </summary>

      <div className="border-t border-border px-4 py-6 sm:px-6 md:pl-[100px]">
        <div
          className={hasSide ? "grid gap-8 lg:grid-cols-2 lg:gap-12" : undefined}
        >
          <div className="space-y-6">
            {service.problem && (
              <p className="max-w-[60ch] text-[14.5px] leading-6">
                {service.description}
              </p>
            )}
            {service.deliverables.length > 0 && (
              <div>
                <h4 className="text-[14px] font-medium">What you get</h4>
                <ul className="mt-3 space-y-2.5">
                  {service.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[14px] leading-6"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-[9px] size-[7px] shrink-0 bg-foreground"
                      />
                      <span className="min-w-0 break-words">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {hasSide && (
            <div className="space-y-6">
              {proof.length > 0 && (
                <div>
                  <h4 className="text-[14px] font-medium">Proof</h4>
                  <ul className="mt-3 divide-y divide-border border-y border-border">
                    {proof.map((project) => (
                      <li key={project.slug}>
                        <Link
                          href={projectPath(project.slug)}
                          className="flex min-h-11 items-center justify-between gap-3 py-2 text-[14px] hover:bg-tile transition-colors"
                        >
                          <span className="min-w-0 break-words">
                            {project.title}
                          </span>
                          <ArrowRight
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {questions.length > 0 && (
                <div>
                  <h4 className="text-[14px] font-medium">Common questions</h4>
                  <dl className="mt-3 space-y-4">
                    {questions.map(({ question, answer }) => (
                      <div key={question}>
                        <dt className="text-[14px] leading-6">{question}</dt>
                        <dd className="text-[14px] leading-6 text-muted-foreground max-w-[60ch]">
                          {answer}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          )}
        </div>

        <EnquiryLink
          href="#contact"
          enquiry={{ service: service.title }}
          className="mt-8 inline-flex min-h-11 items-center gap-3 bg-primary px-5 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary/85 transition-colors"
        >
          <span>{service.ctaText || "Start a project"}</span>
          <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
        </EnquiryLink>
      </div>
    </details>
  );
}
