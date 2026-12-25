import { defineTool } from "eve/tools";
import { z } from "zod";
import { askSite } from "../lib/convex";

export default defineTool({
  description:
    "Show the visitor cards for up to four published projects, with links to their pages.",
  inputSchema: z.object({
    slugs: z
      .array(z.string())
      .min(1)
      .max(4)
      .describe("projectSlug values from search_portfolio results"),
  }),
  async execute({ slugs }) {
    const published = (await askSite()).projects.map(({ slug }) => slug);
    const known = [...new Set(slugs)].filter((s) => published.includes(s));
    if (known.length === 0) {
      throw new Error(`No such project. Choose from: ${published.join(", ")}`);
    }
    // Or it calls the cards on show "all my projects".
    return { slugs: known, projectsInTotal: published.length };
  },
});
