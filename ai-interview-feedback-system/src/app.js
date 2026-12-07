import express from "express";
import { loadConfig } from "./config/env.js";
import { createGeminiClient } from "./llm/geminiClient.js";
import { createInterviewRouter } from "./routes/interviewRoutes.js";

/**
 * Creates the Express app. Initializes a reusable ChatGoogle client once outside routes
 * unless a custom model instance is injected (e.g., for testing).
 */
export function createApp({ llm } = {}) {
  const app = express();

  let modelClient = llm;
  if (!modelClient) {
    const config = loadConfig();
    modelClient = createGeminiClient({
      apiKey: config.geminiApiKey,
      model: config.geminiModel,
      temperature: config.geminiTemperature,
    });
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

  app.use("/interview", createInterviewRouter({ llm: modelClient }));

  return app;
}
