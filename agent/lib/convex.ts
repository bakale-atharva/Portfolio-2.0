/** Asks the site's Convex backend, as the agent rather than as a visitor. */
export async function askConvex(path: string, body: object): Promise<unknown> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_CONVEX_SITE_URL}${path}`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.TWIN_SECRET}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) {
    throw new Error(`Convex answered ${response.status} to ${path}.`);
  }
  return await response.json();
}

/** What is on the site right now. */
export async function askSite() {
  return (await askConvex("/twin/site", {})) as {
    projects: { slug: string; title: string }[];
    services: string[];
    hasHowIWork: boolean;
  };
}
