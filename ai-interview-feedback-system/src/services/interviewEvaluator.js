import { extractTextFromAIMessage } from "../llm/geminiClient.js";
import { buildEvaluationMessages } from "../prompts/interviewPrompt.js";

/**
 * Evaluates a candidate's interview answer using the provided LangChain chat model.
 */
export async function evaluateInterviewAnswer({
  llm,
  topic,
  difficulty,
  question,
  candidateAnswer,
  referenceAnswer,
}) {
  const messages = buildEvaluationMessages({
    topic,
    difficulty,
    question,
    candidateAnswer,
    referenceAnswer,
  });

  const aiMessage = await llm.invoke(messages);
  const responseText = extractTextFromAIMessage(aiMessage);

  if (!responseText) {
    throw new Error("Model returned an empty evaluation response.");
  }

  return { response: responseText };
}
