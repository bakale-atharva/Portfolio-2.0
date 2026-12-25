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
    const { projectSlugs } = await askSite();
    const known = [...new Set(slugs)].filter((s) => projectSlugs.includes(s));
    if (known.length === 0) {
      throw new Error(`No such project. Choose from: ${projectSlugs.join(", ")}`);
    }
    return { slugs: known };
  },
});
