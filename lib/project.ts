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

/**
 * The projects either side, in dashboard order. The list is a loop, so nobody
 * runs out of road. With two projects, both sides are the same one.
 */
export function neighbours(projects: Project[], slug: string) {
  const index = projects.findIndex((project) => project.slug === slug);
  if (index < 0 || projects.length < 2) return { previous: null, next: null };
  const next = projects[(index + 1) % projects.length];
  const previous = projects[(index - 1 + projects.length) % projects.length];
  return { previous: previous === next ? null : previous, next };
}

/** Cut to `limit` characters, at a word where possible, for search and shares. */
export function shorten(text: string, limit: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  // One character is kept back for the ellipsis.
  const room = clean.slice(0, limit);
  const space = room.lastIndexOf(" ");
  const cut = space > limit / 2 ? room.slice(0, space) : room.slice(0, -1);
  return `${cut.replace(/[\s.,;:–-]+$/, "")}…`;
}
