import { CONTACT_LIMITS } from "@/convex/lib/contact";
import type { PortfolioContent, Project } from "@/lib/content";
import type { Enquiry } from "@/lib/enquiry";
import { findProject, outsideUrl, projectPath } from "@/lib/project";
import { homeSections } from "@/lib/sections";

/** Something the Twin shows beside its words. The visitor decides what to press. */
export type TwinAction =
  | { kind: "projects"; projects: Project[] }
  | { kind: "place"; label: string; href: string }
  | { kind: "draft"; enquiry: Enquiry & { draft: string } };

/** The part of the page's content that the chat needs. */
export type TwinSite = Pick<PortfolioContent, "projects" | "services"> & {
  hasHowIWork: boolean;
  /** Outside addresses shown on the page, such as social profiles. */
  links: string[];
};

/**
 * The model can write any address into a reply. Only ones the site already
 * uses become links.
 */
export function isKnownLink(href: string | undefined, site: TwinSite): boolean {
  if (!href) return false;
  const same = (link?: string) => link?.replace(/\/$/, "") === href.replace(/\/$/, "");
  return (
    same("/resume") ||
    site.links.some(same) ||
    site.projects.some(
      ({ slug, liveUrl, githubUrl }) =>
        same(projectPath(slug)) ||
        same(outsideUrl(liveUrl) ?? undefined) ||
        same(outsideUrl(githubUrl) ?? undefined),
    )
  );
}

/**
 * Turns a tool's answer into something to show. The chat model had a hand in
 * these values, so only names the page already knows are used: a made-up slug,
 * place or address shows nothing.
 */
export function twinAction(
  tool: string,
  output: unknown,
  site: TwinSite,
): TwinAction | null {
  if (!output || typeof output !== "object") return null;
  const values = output as Record<string, unknown>;

  if (tool === "show_projects" && Array.isArray(values.slugs)) {
    const projects = values.slugs
      .slice(0, 4)
      .map((slug) => findProject(site.projects, String(slug)))
      .filter((project) => project !== null);
    return projects.length > 0 ? { kind: "projects", projects } : null;
  }

  if (tool === "offer_section") {
    if (values.place === "resume") {
      return { kind: "place", label: "Open my résumé", href: "/resume" };
    }
    const section = homeSections(site.hasHowIWork ? [] : ["how-i-work"]).find(
      ({ id }) => id === values.place,
    );
    // From any page, not only the homepage.
    return section
      ? { kind: "place", label: `Go to ${section.name}`, href: `/#${section.id}` }
      : null;
  }

  if (tool === "draft_enquiry" && typeof values.message === "string") {
    const draft = values.message.trim().slice(0, CONTACT_LIMITS.message);
    const service = site.services.find(({ title }) => title === values.service);
    return draft
      ? { kind: "draft", enquiry: { draft, service: service?.title } }
      : null;
  }

  return null;
}
