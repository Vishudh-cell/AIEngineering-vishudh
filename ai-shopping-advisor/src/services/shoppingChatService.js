import { HumanMessage } from "@langchain/core/messages";
import { extractFinalAgentText } from "../clients/aiClients.js";

/**
 * Invokes the shopping advisor agent and returns only the final text.
 */
export async function answerShoppingQuestion({ agent, prompt }) {
  const result = await agent.invoke({
    messages: [new HumanMessage(prompt)],
  });

  const responseText = extractFinalAgentText(result);
  if (!responseText) {
    throw new Error("Shopping agent returned an empty response.");
  }

  return { response: responseText };
}
