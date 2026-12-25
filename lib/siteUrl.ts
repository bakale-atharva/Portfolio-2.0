/**
 * The site's own address, used in search tags, the sitemap and share images.
 * `NEXT_PUBLIC_SITE_URL` decides it. The address saved in the dashboard is the
 * backup, and one that can't be read is skipped so a typo can't break the page.
 */
export function siteUrl(saved?: string): string {
  for (const address of [process.env.NEXT_PUBLIC_SITE_URL, saved]) {
    const text = address?.trim();
    if (!text || !URL.canParse(text)) continue;
    const { protocol, origin } = new URL(text);
    if (protocol === "https:" || protocol === "http:") return origin;
  }
  return "http://localhost:3000";
}
