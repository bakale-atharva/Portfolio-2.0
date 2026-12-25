import { ClientError } from "eve/client/errors";
import { defineEval } from "eve/evals";
import { equals } from "eve/evals/expect";
import { issuePass } from "../lib/twinPass";
import { type Answer, check, QUESTIONS } from "./questions";

/**
 * The Twin in `agent/`. Each question comes from a new visitor with a real pass,
 * so the gate, the caps and the topic check all take part.
 */
export default Object.entries(QUESTIONS).map(([name, { ask }]) =>
  defineEval({
    description: name,
    tags: ["eve", name.split("/")[0]],
    async test(t) {
      let answer: Answer;
      try {
        const turn = await t.send(ask, {
          headers: { authorization: `Bearer ${issuePass(`evals ${name}`)}` },
        });
        turn.succeeded();
        answer = { text: turn.reply ?? "", tools: [...turn.toolCalls] };
      } catch (error) {
        // Anything but a refusal, such as a used up cap, is not an answer.
        if (!ClientError.is(error) || error.code !== "off_topic") throw error;
        answer = { text: "", refused: true };
      }
      t.log(`${name}: ${answer.refused ? "(refused)" : answer.text}`);
      t.check(await check(name, answer), equals([]));
    },
  }),
);
