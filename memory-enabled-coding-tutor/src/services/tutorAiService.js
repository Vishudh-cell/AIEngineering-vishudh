import { ChatGoogle } from "@langchain/google";
import { buildTutorMessages } from "../prompts/tutorPrompt.js";

export class AiProviderError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "AiProviderError";
    this.statusCode = 502;
    this.cause = cause;
  }
}

export function extractTextFromAIMessage(aiMessage) {
  if (!aiMessage) return "";
  if (typeof aiMessage === "string") return aiMessage.trim();

  const { content } = aiMessage;
  if (typeof content === "string") return content.trim();

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part.text === "string") return part.text;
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
 * Reusable LangChain invocation layer for the coding tutor.
 */
export function createTutorAiService({
  apiKey,
  model = "gemini-2.5-flash",
  temperature = 0.2,
  llmClient = null,
} = {}) {
  let cachedClient = llmClient;

  function getClient() {
    if (cachedClient) return cachedClient;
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

  return {
    async generateReply({ history, currentPrompt }) {
      const messages = buildTutorMessages({ history, currentPrompt });

      let response;
      try {
        const client = getClient();
        response = await client.invoke(messages);
      } catch (err) {
        if (err instanceof AiProviderError) throw err;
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
    },
  };
}
