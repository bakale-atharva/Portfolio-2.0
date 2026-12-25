import { defineTool } from "eve/tools";
import { z } from "zod";
import { SECTION_IDS } from "../../lib/sections";
import { askSite } from "../lib/convex";

export default defineTool({
  description:
    "Offer the visitor a button to a section of the homepage, or to the résumé page. It doesn't move them.",
  inputSchema: z.object({ place: z.enum([...SECTION_IDS, "resume"]) }),
  async execute({ place }) {
    if (place === "how-i-work" && !(await askSite()).hasHowIWork) {
      throw new Error("That section isn't on the site yet. Offer another one.");
    }
    return { place };
  },
});
