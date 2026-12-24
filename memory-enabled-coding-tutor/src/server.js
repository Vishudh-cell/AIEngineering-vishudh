import { getEnvConfig } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createPersistentConversationMemory } from "./services/persistentConversationMemory.js";
import { createTutorAiService } from "./services/tutorAiService.js";
import { createApp } from "./app.js";

async function startServer() {
  const config = getEnvConfig();
  await connectDB(config.mongoUri);
  console.log("Connected to MongoDB.");

  const memoryService = createPersistentConversationMemory();
  const aiService = createTutorAiService({
    apiKey: config.geminiApiKey,
    model: config.geminiModel,
    temperature: config.geminiTemperature,
  });

  const app = createApp({ memoryService, aiService });

  app.listen(config.port, () => {
    console.log(
      `Persistent Coding Tutor API running at http://localhost:${config.port}`
    );
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
