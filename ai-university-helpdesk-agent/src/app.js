import express from "express";
import { createHelpdeskAgent } from "./agents/helpdeskAgent.js";
import { createGeminiModel } from "./clients/geminiClient.js";
import { loadConfig } from "./config/env.js";
import { createHelpdeskRouter } from "./routes/helpdeskRoutes.js";

/**
 * Creates the Express app. Initializes the Gemini model and helpdesk agent once
 * outside routes unless a custom agent is injected (e.g., for testing).
 */
export function createApp({ agent } = {}) {
  const app = express();

  let helpdeskAgent = agent;
  if (!helpdeskAgent) {
    const config = loadConfig();
    const model = createGeminiModel({
      apiKey: config.geminiApiKey,
      model: config.geminiModel,
      temperature: config.geminiTemperature,
    });
    helpdeskAgent = createHelpdeskAgent({ model });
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

  app.use("/helpdesk", createHelpdeskRouter({ agent: helpdeskAgent }));

  return app;
}
