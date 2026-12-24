import { getEnvConfig } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createAiService } from "./services/aiService.js";
import { createApp } from "./app.js";

async function startServer() {
  const config = getEnvConfig();
  await connectDB(config.mongoUri);
  console.log("Connected to MongoDB.");

  const aiService = createAiService({
    apiKey: config.geminiApiKey,
    model: config.geminiModel,
    temperature: config.geminiTemperature,
  });

  const app = createApp({
    aiService,
    clientOrigin: config.clientOrigin,
  });

  app.listen(config.port, () => {
    console.log(
      `AI Project Submission Review API running at http://localhost:${config.port}`
    );
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
