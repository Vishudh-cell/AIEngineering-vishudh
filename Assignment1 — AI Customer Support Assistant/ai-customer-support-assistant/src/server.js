import { createApp } from './app.js';
import { assertGeminiApiKey, getEnvConfig } from './config/env.js';
import { getGeminiClient } from './services/geminiClient.js';

// Verify key exists (without printing it) and initialize the reusable Gemini client once.
assertGeminiApiKey();
getGeminiClient();

const { port } = getEnvConfig();
const app = createApp();

app.listen(port, () => {
  console.log(`AI Customer Support Assistant listening on port ${port}`);
});
