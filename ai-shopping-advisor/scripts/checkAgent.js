import { HumanMessage } from "@langchain/core/messages";
import { createShoppingAgent } from "../src/agents/shoppingAgent.js";
import {
  createGeminiModel,
  createTavilySearchTool,
  extractFinalAgentText,
} from "../src/clients/aiClients.js";
import { loadConfig } from "../src/config/env.js";

async function main() {
  const config = loadConfig();
  const model = createGeminiModel({
    apiKey: config.geminiApiKey,
    model: config.geminiModel,
    temperature: config.geminiTemperature,
  });
  const searchTool = createTavilySearchTool({
    apiKey: config.tavilyApiKey,
    maxResults: config.tavilyMaxResults,
    topic: config.tavilyTopic,
    searchDepth: config.tavilySearchDepth,
  });

  const agent = createShoppingAgent({ model, searchTool });
  const result = await agent.invoke({
    messages: [
      new HumanMessage(
        "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"
      ),
    ],
  });

  console.log("Message sequence:", result.messages.map((m) => m.getType?.() || m.type));
  console.log("\nFinal response:\n");
  console.log(extractFinalAgentText(result));
}

main().catch((err) => {
  console.error("Agent check failed:", err.message);
  process.exitCode = 1;
});
