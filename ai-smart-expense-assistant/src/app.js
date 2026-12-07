import express from "express";
import { createExpenseAgent } from "./agents/expenseAgent.js";
import { createGeminiModel } from "./clients/geminiClient.js";
import { loadConfig } from "./config/env.js";
import { createExpenseRouter } from "./routes/expenseRoutes.js";

/**
 * Creates the Express app. Initializes the Gemini model and expense agent once
 * outside routes unless a custom agent is injected (e.g., for testing).
 */
export function createApp({ agent } = {}) {
  const app = express();

  let expenseAgent = agent;
  if (!expenseAgent) {
    const config = loadConfig();
    const model = createGeminiModel({
      apiKey: config.geminiApiKey,
      model: config.geminiModel,
      temperature: config.geminiTemperature,
    });
    expenseAgent = createExpenseAgent({ model });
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

  app.use("/expenses", createExpenseRouter({ agent: expenseAgent }));

  return app;
}
