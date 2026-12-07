import express from "express";
import { createShoppingAgent } from "./agents/shoppingAgent.js";
import { createGeminiModel, createTavilySearchTool } from "./clients/aiClients.js";
import { loadConfig } from "./config/env.js";
import { createShoppingRouter } from "./routes/shoppingRoutes.js";

/**
 * Creates the Express app. Initializes the Gemini model, TavilySearch tool,
 * and shopping advisor agent once outside routes unless injected for testing.
 */
export function createApp({ agent } = {}) {
  const app = express();

  let shoppingAgent = agent;
  if (!shoppingAgent) {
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
    shoppingAgent = createShoppingAgent({ model, searchTool });
  }

  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/shopping", createShoppingRouter({ agent: shoppingAgent }));

  return app;
}
