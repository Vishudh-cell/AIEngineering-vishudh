import { GoogleGenAI } from '@google/genai';
import { assertGeminiApiKey, getEnvConfig } from '../config/env.js';
import { buildSupportPrompt } from '../prompts/supportPrompt.js';

let sharedClient = null;

/**
 * Returns a single reusable GoogleGenAI client instance across requests.
 * @returns {GoogleGenAI}
 */
export function getGeminiClient() {
  if (!sharedClient) {
    const apiKey = assertGeminiApiKey();
    sharedClient = new GoogleGenAI({ apiKey });
  }
  return sharedClient;
}

/**
 * Generates a policy-grounded customer support reply using Gemini.
 * @param {{ customerName: string, complaint: string, tone: string }} input
 * @param {{ client?: { models: { generateContent: Function } }, model?: string }} [options]
 * @returns {Promise<string>}
 */
export async function generateSupportReply(input, options = {}) {
  const { geminiModel } = getEnvConfig();
  const client = options.client ?? getGeminiClient();
  const model = options.model ?? geminiModel;
  const prompt = buildSupportPrompt(input);

  const result = await client.models.generateContent({
    model,
    contents: prompt,
    config: {
      temperature: 0.2,
    },
  });

  const text = typeof result?.text === 'string' ? result.text.trim() : '';
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  return text;
}
