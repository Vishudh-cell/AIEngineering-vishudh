import { HumanMessage } from "@langchain/core/messages";
import { extractFinalAgentText } from "../clients/geminiClient.js";

/**
 * Invokes the helpdesk agent with the user's prompt and returns only the final text.
 */
export async function answerHelpdeskQuestion({ agent, prompt }) {
  const result = await agent.invoke({
    messages: [new HumanMessage(prompt)],
  });

  const responseText = extractFinalAgentText(result);
  if (!responseText) {
    throw new Error("Helpdesk agent returned an empty response.");
  }

  return { response: responseText };
}
