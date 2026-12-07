import { assertGeminiApiKey, getEnvConfig } from '../src/config/env.js';
import { getGeminiClient } from '../src/services/geminiClient.js';

async function main() {
  assertGeminiApiKey();
  const { geminiModel } = getEnvConfig();
  const client = getGeminiClient();

  const response = await client.models.generateContent({
    model: geminiModel,
    contents: 'Reply with exactly: OK',
  });

  console.log('Gemini connectivity check succeeded:', response.text?.trim());
}

main().catch((error) => {
  console.error('Gemini connectivity check failed:', error?.message || 'Unknown error');
  process.exit(1);
});
