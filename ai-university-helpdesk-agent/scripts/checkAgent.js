import { HumanMessage } from "@langchain/core/messages";
import { createHelpdeskAgent } from "../src/agents/helpdeskAgent.js";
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

  const agent = createHelpdeskAgent({ model });
  const result = await agent.invoke({
    messages: [new HumanMessage("When are exams and fees due?")],
  });

  console.log("Message sequence:", result.messages.map((m) => m.getType?.() || m.type));
  console.log("\nFinal response:\n");
  console.log(extractFinalAgentText(result));
}

main().catch((err) => {
  console.error("Agent check failed:", err.message);
  process.exitCode = 1;
});
