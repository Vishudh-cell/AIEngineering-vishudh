import { HumanMessage } from "@langchain/core/messages";
import { extractFinalAgentText } from "../clients/geminiClient.js";
import { runWithMutationAuthorization } from "../tools/expenseTools.js";

/**
 * Invokes the expense agent with per-request mutation authorization context
 * and returns only the final natural-language response.
 */
export async function answerExpenseQuestion({
  agent,
  prompt,
  allowMutations = false,
}) {
  const result = await runWithMutationAuthorization(allowMutations, () =>
    agent.invoke({
      messages: [new HumanMessage(prompt)],
    })
  );

  const responseText = extractFinalAgentText(result);
  if (!responseText) {
    throw new Error("Expense agent returned an empty response.");
  }

  return { response: responseText };
}
