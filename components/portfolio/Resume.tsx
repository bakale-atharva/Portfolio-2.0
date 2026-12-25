import Link from "next/link";
import type { ReactNode } from "react";
import type { HistoryEntry, PortfolioContent } from "@/lib/content";
import { outsideUrl, projectPath } from "@/lib/project";

/** An address people can read, and type in from paper. */
export function readableUrl(url: string) {
  return url.replace(/^(https?:\/\/|mailto:)(www\.)?/, "").replace(/\/$/, "");
}

/** Built from the same content as the homepage. Empty parts are left out. */
export function Resume({ content }: { content: PortfolioContent }) {
  const { profile, socialLinks, history, projects, skillGroups } = content;
  const links = socialLinks.flatMap(({ name, url }) => {
    const address = outsideUrl(url);
    return address ? [{ name, address }] : [];
  });

  return (
    <article className="mx-auto max-w-[860px] px-4 py-10 sm:px-6 sm:py-16 print:max-w-none print:p-0">
      <header className="border-b border-foreground pb-6 print:pb-3">
        <h1 className="text-[40px] sm:text-[56px] leading-[0.95] font-semibold tracking-[-0.04em] break-words print:text-[30px]">
          {profile.name}
        </h1>
        <p className="mt-3 text-[16px] leading-6 print:mt-1.5 print:text-[12px] print:leading-4">
          {[profile.role, profile.location].filter(Boolean).join(", ")}
        </p>
        <ul className="mt-4 flex flex-wrap gap-x-5 text-[13.5px] print:mt-1.5 print:gap-x-4 print:text-[10.5px]">
          <li>
            <ResumeLink href={`mailto:${profile.email}`}>{profile.email}</ResumeLink>
          </li>
          {links.map(({ name, address }) => (
            <li key={name}>
              <ResumeLink href={address}>{readableUrl(address)}</ResumeLink>
            </li>
          ))}
        </ul>
      </header>

      {profile.bio && (
        <Part title="Profile">
          <p className="max-w-[65ch]">{profile.bio}</p>
        </Part>
      )}
      {history.work.length > 0 && (
        <Part title="Work">
          <Entries entries={history.work} />
        </Part>
      )}
      {projects.length > 0 && (
        <Part title="Projects">
          <ul className="space-y-6 print:space-y-2.5">
            {projects.map((project) => {
              const addresses = [project.liveUrl, project.githubUrl]
                .map(outsideUrl)
                .filter((address) => address !== null);
              return (
                <li key={project.slug} className="break-inside-avoid">
                  <Heading title={project.title} aside={project.year}>
                    <Link
                      href={projectPath(project.slug)}
                      className="-my-3 inline-block py-3 hover:underline"
                    >
                      {project.title}
                    </Link>
                  </Heading>
                  {project.summary && (
                    <p className="mt-1 max-w-[65ch] break-words text-muted-foreground print:mt-0.5 print:text-foreground">
                      {project.summary}
                    </p>
                  )}
                  {project.technologies.length > 0 && (
                    <p className="mt-1 text-[13px] leading-5 print:mt-0.5 print:text-[10px] print:leading-[14px]">
                      {project.technologies.join(", ")}
                    </p>
                  )}
                  {addresses.length > 0 && (
                    <p className="flex flex-wrap gap-x-5 text-[13px] print:gap-x-4 print:text-[10px]">
                      {addresses.map((address) => (
                        <ResumeLink key={address} href={address}>
                          {readableUrl(address)}
                        </ResumeLink>
                      ))}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </Part>
      )}
      {skillGroups.length > 0 && (
        <Part title="Skills">
          <dl className="space-y-3 print:space-y-1">
            {skillGroups.map(({ category, skills }) => (
              <div key={category} className="break-inside-avoid">
                <dt className="font-medium">{category}</dt>
                <dd className="text-muted-foreground print:text-foreground">
                  {skills.join(", ")}
                </dd>
              </div>
            ))}
          </dl>
        </Part>
      )}
      {history.education.length > 0 && (
        <Part title="Education">
          <Entries entries={history.education} />
        </Part>
      )}
    </article>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-8 gap-y-3 border-b border-rule py-8 text-[14.5px] leading-6 last:border-b-0 sm:grid-cols-[120px_minmax(0,1fr)] print:grid-cols-[72px_minmax(0,1fr)] print:gap-x-5 print:py-3 print:text-[11px] print:leading-[15px]">
      <h2 className="font-semibold">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Heading({
  title,
  aside,
  children,
}: {
  title: string;
  aside: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h3 className="min-w-0 font-medium break-words">{children ?? title}</h3>
      {aside && <span className="data shrink-0 text-[12px] print:text-[10px]">{aside}</span>}
    </div>
  );
}

function Entries({ entries }: { entries: HistoryEntry[] }) {
  return (
    <ul className="space-y-6 print:space-y-2.5">
      {entries.map((entry, index) => (
        <li key={index} className="break-inside-avoid">
          <Heading title={entry.title} aside={entry.period} />
          {entry.place && <p>{entry.place}</p>}
          {entry.details && (
            <p className="mt-1 max-w-[65ch] whitespace-pre-line break-words text-muted-foreground print:text-foreground">
              {entry.details}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

function ResumeLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      className="inline-flex min-h-11 items-center break-all underline decoration-rule underline-offset-4 hover:decoration-foreground sm:min-h-7 print:min-h-0 print:no-underline"
    >
      {children}
    </a>
  );
}
