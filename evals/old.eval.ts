import { defineEval } from "eve/evals";
import { equals } from "eve/evals/expect";
import { api } from "../convex/_generated/api";
import { check, convex, QUESTIONS } from "./questions";

const VISITOR = "evals";

async function askOldTwin(prompt: string): Promise<string> {
  const client = convex();
  const { threadId } = await client.mutation(api.twin.startOrResumeThread, {
    visitorId: VISITOR,
    forceNew: true,
  });
  await client.mutation(api.twin.sendVisitorMessage, {
    visitorId: VISITOR,
    threadId,
    prompt,
  });
  for (let waited = 0; waited < 90; waited++) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const { page } = await client.query(api.twin.listTwinMessages, {
      threadId,
      paginationOpts: { numItems: 10, cursor: null },
      streamArgs: { kind: "list" },
    });
    const reply = page.findLast(({ role }) => role === "assistant");
    if (reply?.status === "failed") throw new Error("The old Twin failed.");
    if (reply?.status === "success" && reply.text) return reply.text;
  }
  throw new Error("The old Twin didn't answer in 90 seconds.");
}

/**
 * The Twin in `convex/`, for comparison only: its faults are reported, but
 * don't fail the run. Its questions are saved with the other chats.
 */
export default Object.entries(QUESTIONS)
  .filter(([, { newOnly }]) => !newOnly)
  .map(([name, { ask }]) =>
    defineEval({
      description: name,
      tags: ["old", name.split("/")[0]],
      async test(t) {
        const text = await askOldTwin(ask);
        t.log(`${name}: ${text}`);
        t.check(await check(name, { text }), equals([])).soft();
      },
    }),
  );
