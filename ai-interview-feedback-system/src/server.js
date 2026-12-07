import { createApp } from "./app.js";
import { loadConfig } from "./config/env.js";
import { createGeminiClient } from "./llm/geminiClient.js";

const config = loadConfig();

const llm = createGeminiClient({
  apiKey: config.geminiApiKey,
  model: config.geminiModel,
  temperature: config.geminiTemperature,
});

const app = createApp({ llm });

app.listen(config.port, () => {
  console.log(
    `AI Interview Feedback System listening on http://localhost:${config.port} (model: ${config.geminiModel})`
  );
});
