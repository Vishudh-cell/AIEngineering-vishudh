import { HumanMessage } from "@langchain/core/messages";
import { loadConfig } from "../src/config/env.js";
import {
  createGeminiClient,
  extractTextFromAIMessage,
} from "../src/llm/geminiClient.js";

async function main() {
  const config = loadConfig();
  const llm = createGeminiClient({
    apiKey: config.geminiApiKey,
    model: config.geminiModel,
    temperature: config.geminiTemperature,
  });

  const aiMessage = await llm.invoke([
    new HumanMessage("Reply with one sentence confirming you are ready."),
  ]);

  console.log("AIMessage type:", aiMessage.constructor?.name);
  console.log("Extracted text:", extractTextFromAIMessage(aiMessage));
  console.log("Response metadata:", aiMessage.response_metadata);
}

main().catch((err) => {
  console.error("LLM check failed:", err.message);
  process.exitCode = 1;
});
