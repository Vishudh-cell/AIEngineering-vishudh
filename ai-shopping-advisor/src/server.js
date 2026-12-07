import { createShoppingAgent } from "./agents/shoppingAgent.js";
import { createApp } from "./app.js";
import { createGeminiModel, createTavilySearchTool } from "./clients/aiClients.js";
import { loadConfig } from "./config/env.js";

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
const app = createApp({ agent });

app.listen(config.port, () => {
  console.log(
    `AI Shopping Advisor listening on http://localhost:${config.port} (model: ${config.geminiModel})`
  );
});
