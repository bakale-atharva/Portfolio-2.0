import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Service } from "@/lib/content";
import { samplePath, youtubeUrl } from "@/lib/sample";
import { LinkPending } from "@/components/motion/LinkPending";
import { EnquiryLink } from "@/components/portfolio/EnquiryLink";

interface SampleCardProps {
  service: Service;
  videoId: string | null;
  /** When true, the service title links to its dedicated `/sample/<service>` page. */
  linkTitle?: boolean;
}

export function SampleCard({
  service,
  videoId,
  linkTitle = false,
}: SampleCardProps) {
  const watchHref = videoId ? youtubeUrl(videoId) : null;
  const summary = service.problem || service.description;
  const deliverables = service.deliverables.slice(0, 3);

  const titleAndSummary = (
    <div className="space-y-3">
      <h2 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] break-words">
        {linkTitle ? (
          <Link
            href={samplePath(service.title)}
            className="inline-flex items-center gap-2 hover:underline underline-offset-4"
          >
            <span>{service.title}</span>
            <LinkPending />
          </Link>
        ) : (
          service.title
        )}
      </h2>
      {summary && (
        <p className="text-[14.5px] leading-6 text-muted-foreground">
          {summary}
        </p>
      )}
    </div>
  );

  const deliverablesList = deliverables.length > 0 && (
    <div>
      <h3 className="signal-label">What you get</h3>
      <ul className="mt-3 space-y-2.5">
        {deliverables.map((item) => (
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
  );

  const startProjectLink = (
    <EnquiryLink
      href="/#contact"
      enquiry={{ service: service.title }}
      className="inline-flex min-h-11 items-center gap-2.5 border border-rule px-5 py-2 text-[14px] font-medium transition-colors hover:border-foreground"
    >
      <span>{service.ctaText || "Start a project"}</span>
      <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
    </EnquiryLink>
  );

  if (!watchHref) {
    return (
      <article className="grid items-start gap-6 lg:grid-cols-12 lg:gap-10">
        <div className="space-y-6 lg:col-span-7">
          {titleAndSummary}
          <div className="pt-1">{startProjectLink}</div>
        </div>
        {deliverablesList && (
          <div className="lg:col-span-5">{deliverablesList}</div>
        )}
      </article>
    );
  }

  return (
    <article className="grid items-start gap-6 lg:grid-cols-12 lg:gap-10">
      <a
        href={watchHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Watch on YouTube: ${service.title}`}
        className="group relative block aspect-video w-full overflow-hidden border border-rule bg-background focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring lg:col-span-7"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center p-6 text-center text-[20px] leading-7 font-semibold tracking-[-0.02em] text-foreground"
        >
          {service.title}
        </span>
        <Image
          src={`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`}
          alt=""
          fill
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="object-cover"
        />
      </a>

      <div className="space-y-6 lg:col-span-5">
        {titleAndSummary}
        {deliverablesList}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href={watchHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2.5 bg-primary px-5 py-2 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary/85"
          >
            <span>Watch on YouTube</span>
            <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
          </a>
          {startProjectLink}
        </div>
      </div>
    </article>
  );
}
