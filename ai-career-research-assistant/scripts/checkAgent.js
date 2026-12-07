import { HumanMessage } from "@langchain/core/messages";
import { buildCareerPrompt, createCareerAgent } from "../src/agents/careerAgent.js";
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

  const agent = createCareerAgent({ model, searchTool });
  const prompt = buildCareerPrompt({
    targetRole: "Backend Developer",
    currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
    experienceLevel: "Fresher",
    location: "India",
  });

  const result = await agent.invoke({
    messages: [new HumanMessage(prompt)],
  });

  console.log("Message sequence:", result.messages.map((m) => m.getType?.() || m.type));
  console.log("\nFinal response:\n");
  console.log(extractFinalAgentText(result));
}

main().catch((err) => {
  console.error("Agent check failed:", err.message);
  process.exitCode = 1;
});
