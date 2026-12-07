import { createHelpdeskAgent } from "./agents/helpdeskAgent.js";
import { createApp } from "./app.js";
import { createGeminiModel } from "./clients/geminiClient.js";
import { loadConfig } from "./config/env.js";

const config = loadConfig();

const model = createGeminiModel({
  apiKey: config.geminiApiKey,
  model: config.geminiModel,
  temperature: config.geminiTemperature,
});

const agent = createHelpdeskAgent({ model });
const app = createApp({ agent });

app.listen(config.port, () => {
  console.log(
    `AI University Helpdesk Agent listening on http://localhost:${config.port} (model: ${config.geminiModel})`
  );
});
