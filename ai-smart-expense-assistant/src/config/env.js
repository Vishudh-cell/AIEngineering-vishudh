import "dotenv/config";

export function loadConfig() {
  const port = Number(process.env.PORT) || 3000;
  const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  const geminiModel = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const parsedTemp = Number(process.env.GEMINI_TEMPERATURE);
  const geminiTemperature = Number.isFinite(parsedTemp) ? parsedTemp : 0.1;

  return {
    port,
    geminiApiKey,
    geminiModel,
    geminiTemperature,
  };
}
