import dotenv from 'dotenv';

dotenv.config();

const PLACEHOLDER_KEY = 'your_gemini_api_key_here';

/**
 * Returns environment configuration for the server and Gemini SDK.
 * @returns {{ port: number, geminiApiKey: string | undefined, geminiModel: string }}
 */
export function getEnvConfig() {
  return {
    port: Number(process.env.PORT) || 3000,
    geminiApiKey: process.env.GEMINI_API_KEY?.trim(),
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  };
}

/**
 * Verifies that GEMINI_API_KEY is configured without logging or exposing its value.
 * @param {string | undefined} apiKey
 * @returns {string}
 */
export function assertGeminiApiKey(apiKey = getEnvConfig().geminiApiKey) {
  if (!apiKey || apiKey === PLACEHOLDER_KEY) {
    throw new Error('GEMINI_API_KEY is not configured. Set a valid key in .env.');
  }
  return apiKey;
}
