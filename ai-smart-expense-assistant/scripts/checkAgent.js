import { HumanMessage } from "@langchain/core/messages";
import { createExpenseAgent } from "../src/agents/expenseAgent.js";
import {
  createGeminiModel,
  extractFinalAgentText,
} from "../src/clients/geminiClient.js";
import { loadConfig } from "../src/config/env.js";

async function main() {
  const config = loadConfig();
  const model = createGeminiModel({
    apiKey: config.geminiApiKey,
    model: config.geminiModel,
    temperature: config.geminiTemperature,
  });

  const agent = createExpenseAgent({ model });
  const result = await agent.invoke({
    messages: [
      new HumanMessage(
        "Where am I spending the most money and how much budget is left?"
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
