import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

let cachedLlm = null;

export function getLlm() {
  if (cachedLlm) {
    return cachedLlm;
  }

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY in .env");
  }

  cachedLlm = new ChatGoogleGenerativeAI({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.7,
    maxRetries: 2,
    maxOutputTokens: 5000,
  });

  return cachedLlm;
}

export const llm = {
  async invoke(messages) {
    return getLlm().invoke(messages);
  },
};
