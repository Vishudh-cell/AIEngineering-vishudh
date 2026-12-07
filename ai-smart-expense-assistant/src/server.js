import { createExpenseAgent } from "./agents/expenseAgent.js";
import { createApp } from "./app.js";
import { createGeminiModel } from "./clients/geminiClient.js";
import { loadConfig } from "./config/env.js";

const config = loadConfig();

const model = createGeminiModel({
  apiKey: config.geminiApiKey,
  model: config.geminiModel,
  temperature: config.geminiTemperature,
});

const agent = createExpenseAgent({ model });
const app = createApp({ agent });

app.listen(config.port, () => {
  console.log(
    `AI Smart Expense Assistant listening on http://localhost:${config.port} (model: ${config.geminiModel})`
  );
});
