import {
  CONCEPT_SITES,
  CONCEPT_SITES_SERVICE,
  type ConceptSite,
} from "@/lib/concept-sites";

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be",
]);

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Extracts an 11-character YouTube video ID from a trusted YouTube URL, or returns `null`. */
export function youtubeId(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  let candidate: string | null = null;
  if (host === "youtu.be") {
    candidate = url.pathname.slice(1).split("/")[0] ?? null;
  } else if (url.pathname === "/watch") {
    candidate = url.searchParams.get("v");
  } else {
    const match = url.pathname.match(/^\/(?:shorts|embed)\/([^/?#]+)/);
    candidate = match?.[1] ?? null;
  }

  return candidate && YOUTUBE_ID_RE.test(candidate) ? candidate : null;
}

/** Converts a service title like "AI Agents & Chatbots" into "ai-agents-chatbots". */
export function serviceSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Public sample page path for a service. */
export function samplePath(title: string): string {
  return `/sample/${serviceSlug(title)}`;
}

/** Canonical watch URL for a validated YouTube video ID. */
export function youtubeUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

/** Concept sites attached to a service, or an empty array if none. */
export function sampleSites(title: string): readonly ConceptSite[] {
  return serviceSlug(title) === CONCEPT_SITES_SERVICE ? CONCEPT_SITES : [];
}

/** True when a service has a YouTube sample video or concept sites. */
export function hasSample(service: {
  title: string;
  videoUrl?: string | null;
}): boolean {
  return (
    youtubeId(service.videoUrl) !== null ||
    sampleSites(service.title).length > 0
  );
}
