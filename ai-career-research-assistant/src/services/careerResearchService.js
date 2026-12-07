import { HumanMessage } from "@langchain/core/messages";
import { buildCareerPrompt } from "../agents/careerAgent.js";
import { extractFinalAgentText } from "../clients/aiClients.js";

/**
 * Runs the career research agent for a validated student profile and returns only the final text.
 */
export async function analyzeCareerProfile({
  agent,
  targetRole,
  currentSkills,
  experienceLevel,
  location,
  weeksAvailable,
}) {
  const prompt = buildCareerPrompt({
    targetRole,
    currentSkills,
    experienceLevel,
    location,
    weeksAvailable,
  });

  const result = await agent.invoke({
    messages: [new HumanMessage(prompt)],
  });

  const responseText = extractFinalAgentText(result);
  if (!responseText) {
    throw new Error("Agent returned an empty response.");
  }

  return { response: responseText };
}
