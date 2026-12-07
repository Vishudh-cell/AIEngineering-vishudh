import { ChatGoogle } from "@langchain/google";

/**
 * Creates a reusable ChatGoogle model instance configured for deterministic-leaning evaluation.
 */
export function createGeminiClient({
  apiKey,
  model = "gemini-2.5-flash",
  temperature = 0.2,
} = {}) {
  if (!apiKey || typeof apiKey !== "string" || !apiKey.trim()) {
    throw new Error(
      "Missing GEMINI_API_KEY (or GOOGLE_API_KEY) environment variable."
    );
  }

  return new ChatGoogle({
    apiKey: apiKey.trim(),
    model,
    temperature,
  });
}

/**
 * Extracts plain text from a LangChain AIMessage (handles string or content-part arrays).
 */
export function extractTextFromAIMessage(aiMessage) {
  if (!aiMessage) {
    return "";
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
