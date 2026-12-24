import { llm as defaultLlm } from "./llm.service.js";
import {
  STUDY_PLANNER_SYSTEM_PROMPT,
  buildStudyPlannerPrompt,
} from "../prompts/PlanGenerationPrompt.js";

export class AiProviderError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "AiProviderError";
    this.statusCode = 502;
    this.cause = cause;
  }
}

export function extractTextFromResult(result) {
  if (!result) return "";
  if (typeof result === "string") return result.trim();
  if (typeof result.text === "string") return result.text.trim();
  if (typeof result.content === "string") return result.content.trim();
  if (Array.isArray(result.content)) {
    return result.content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("")
      .trim();
  }
  return "";
}

export async function generateStudyPlan(goal, days, llmClient = defaultLlm) {
  const prompt = buildStudyPlannerPrompt(goal, days);

  const messages = [
    {
      role: "system",
      content: STUDY_PLANNER_SYSTEM_PROMPT,
    },
    {
      role: "user",
      content: prompt,
    },
  ];

  let result;
  try {
    result = await llmClient.invoke(messages);
  } catch (err) {
    throw new AiProviderError(
      `AI provider failed to generate study plan: ${err?.message || "Unknown error"}`,
      err
    );
  }

  const generatedPlan = extractTextFromResult(result);
  if (!generatedPlan) {
    throw new AiProviderError("AI returned an empty study plan");
  }

  return generatedPlan;
}
