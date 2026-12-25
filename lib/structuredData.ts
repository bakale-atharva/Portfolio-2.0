import type { PortfolioContent, Project } from "@/lib/content";
import { imageUrl, outsideUrl, projectPath } from "@/lib/project";

/**
 * What search engines are told about the site, in schema.org's words. Only
 * facts a visitor can read on the same page belong here.
 */

const present = <T>(values: (T | null)[]) => {
  const kept = values.filter((value) => value !== null);
  return kept.length > 0 ? kept : undefined;
};

const text = (value: string) => value.trim() || undefined;

export function homeData(content: PortfolioContent) {
  const { profile, projects, services, socialLinks, seo } = content;
  const site = seo.canonicalUrl;
  const person = { "@id": `${site}/#person` };

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        ...person,
        name: profile.name,
        url: site,
        jobTitle: text(profile.role),
        description: text(profile.bio),
        sameAs: present(socialLinks.map(({ url }) => outsideUrl(url))),
        makesOffer: present(
          services.map(({ title, description }) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: title,
              description: text(description),
              provider: person,
            },
          })),
        ),
      },
      {
        "@type": "WebSite",
        "@id": `${site}/#website`,
        url: site,
        name: `${profile.name} — Portfolio`,
        author: person,
      },
      {
        "@type": "ItemList",
        name: "Projects",
        itemListElement: projects.map(({ slug, title }, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: title,
          url: site + projectPath(slug),
        })),
      },
    ],
  };
}

export function projectData({ profile, seo }: PortfolioContent, project: Project) {
  const site = seo.canonicalUrl;
  const url = site + projectPath(project.slug);
  const image = imageUrl(project.image);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${url}#project`,
        url,
        name: project.title,
        description: text(project.summary),
        image: image ? new URL(image, site).href : undefined,
        dateCreated: /^\d{4}$/.test(project.year.trim())
          ? project.year.trim()
          : undefined,
        keywords: present(project.technologies.map((name) => name.trim() || null)),
        creator: {
          "@type": "Person",
          "@id": `${site}/#person`,
          name: profile.name,
          url: site,
        },
        sameAs: present([
          outsideUrl(project.liveUrl),
          outsideUrl(project.githubUrl),
        ]),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Portfolio", item: site },
          { "@type": "ListItem", position: 2, name: project.title, item: url },
        ],
      },
    ],
  };
}

/** Text safe to place inside a script tag: it can't close the tag early. */
export function toScript(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
