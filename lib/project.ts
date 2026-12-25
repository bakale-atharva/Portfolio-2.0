import type { Project } from "@/lib/content";

/** Every address below is typed by hand in the dashboard, so none is trusted. */

export function projectPath(slug: string) {
  return `/work/${encodeURIComponent(slug)}`;
}

/** An absolute web address, or `null` for anything a visitor can't open. */
export function outsideUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  return URL.canParse(trimmed) ? trimmed : null;
}

/** A picture next/image can load, or `null` when there isn't one. */
export function imageUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (/^\/(?!\/)/.test(trimmed)) return trimmed;
  return outsideUrl(trimmed);
}

/** Only the site's own files and Convex uploads are set up for resizing. */
export function canResize(image: string) {
  return (
    image.startsWith("/") ||
    /^https:\/\/[^/]+\.convex\.cloud\//.test(image)
  );
}

export function findProject(projects: Project[], slug: string) {
  return projects.find((project) => project.slug === slug) ?? null;
}
