import { defineTool } from "eve/tools";
import { z } from "zod";
import { askSite } from "../lib/convex";

export default defineTool({
  description:
    "Draft a message to Atharva for the visitor. They get a button that puts it in the contact form, where they can edit it and send it themselves. Nothing is sent by this tool.",
  inputSchema: z.object({
    message: z
      .string()
      .min(1)
      .max(1500)
      .describe(
        "Written as the visitor, using only what they told you. No name or email: the form asks for those.",
      ),
    service: z
      .string()
      .optional()
      .describe("The exact title of the matching service, if there is one"),
  }),
  async execute({ message, service }) {
    const { services } = await askSite();
    if (service && !services.includes(service)) {
      throw new Error(
        `No such service. Leave it out, or choose from: ${services.join(", ")}`,
      );
    }
    return { message, ...(service && { service }) };
  },
});
