import { ChatGoogle } from "@langchain/google";
import { buildInterviewerMessages } from "../prompts/interviewerPrompt.js";
import { buildEvaluatorMessages } from "../prompts/evaluatorPrompt.js";

export class AiProviderError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "AiProviderError";
    this.statusCode = 502;
    this.cause = cause;
  }
}

/**
 * Extracts only the plain-text response from a LangChain AIMessage.
 * Never returns raw provider metadata.
 */
export function extractTextFromAIMessage(aiMessage) {
  if (!aiMessage) {
    return "";
  }

  if (typeof aiMessage === "string") {
    return aiMessage.trim();
  }

  const { content } = aiMessage;

  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") {
          return part;
        }
        if (part && typeof part.text === "string") {
          return part.text;
        }
        return "";
      })
      .join("")
      .trim();
  }

  if (typeof aiMessage.text === "string") {
    return aiMessage.text.trim();
  }

  return "";
}

/**
 * Creates a reusable LangChain-based AI service for question generation and answer evaluation.
 */
export function createAiService({
  apiKey,
  model = "gemini-2.5-flash",
  temperature = 0.2,
  llmClient = null,
} = {}) {
  let cachedClient = llmClient;

  function getClient() {
    if (cachedClient) {
      return cachedClient;
    }
    if (!apiKey || typeof apiKey !== "string" || !apiKey.trim()) {
      throw new AiProviderError(
        "AI provider is not configured: missing GEMINI_API_KEY."
      );
    }
    cachedClient = new ChatGoogle({
      apiKey: apiKey.trim(),
      model,
      temperature,
    });
    return cachedClient;
  }

  async function invokeText(messages) {
    let response;
    try {
      const client = getClient();
      response = await client.invoke(messages);
    } catch (err) {
      if (err instanceof AiProviderError) {
        throw err;
      }
      throw new AiProviderError(
        `AI provider request failed: ${err?.message || "Unknown error"}`,
        err
      );
    }

    const text = extractTextFromAIMessage(response);
    if (!text) {
      throw new AiProviderError("AI provider returned an empty response.");
    }

    return text;
  }

  return {
    async generatePracticeQuestions({ profile, questionCount }) {
      const messages = buildInterviewerMessages(profile, questionCount);
      return invokeText(messages);
    },

    async evaluateCandidateAnswer({ profile, question, answer, rubric }) {
      const messages = buildEvaluatorMessages({
        profile,
        question,
        answer,
        rubric,
      });
      return invokeText(messages);
    },
  };
}
