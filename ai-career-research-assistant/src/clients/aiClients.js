import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";

/**
 * Creates a reusable ChatGoogle model instance.
 */
export function createGeminiModel({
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
 * Creates a reusable TavilySearch tool instance.
 */
export function createTavilySearchTool({
  apiKey,
  maxResults = 5,
  topic = "general",
  searchDepth = "advanced",
} = {}) {
  if (!apiKey || typeof apiKey !== "string" || !apiKey.trim()) {
    throw new Error("Missing TAVILY_API_KEY environment variable.");
  }

  return new TavilySearch({
    tavilyApiKey: apiKey.trim(),
    maxResults,
    topic,
    searchDepth,
  });
}

/**
 * Extracts plain text from a LangChain message (string or content-part array).
 */
export function extractTextFromMessage(message) {
  if (!message) {
    return "";
  }

  const { content } = message;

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

  if (typeof message.text === "string") {
    return message.text.trim();
  }

  return "";
}

function isAIMessageLike(msg) {
  if (!msg || typeof msg !== "object") {
    return false;
  }
  if (typeof msg.getType === "function") {
    return msg.getType() === "ai";
  }
  return msg.type === "ai" || msg.role === "assistant" || msg._getType?.() === "ai";
}

/**
 * Extracts only the final assistant text from an agent.invoke() result,
 * ignoring intermediate tool-call and tool-result messages.
 */
export function extractFinalAgentText(agentResult) {
  const messages = agentResult?.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return "";
  }

  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (isAIMessageLike(msg)) {
      const text = extractTextFromMessage(msg);
      if (text) {
        return text;
      }
    }
  }

  return "";
}
