import { defineTool } from "eve/tools";
import { z } from "zod";
import { askConvex } from "../lib/convex";

export default defineTool({
  description:
    "Look up facts in Atharva's published portfolio: profile, availability, projects, services, skills, and how to get in touch. Use it before stating any fact about him.",
  inputSchema: z.object({
    query: z
      .string()
      .min(1)
      .max(300)
      .describe("A few key words, such as 'Next.js projects' or 'availability'"),
  }),
  execute: async ({ query }) => ({
    results: await askConvex("/twin/search", { query }),
  }),
});
