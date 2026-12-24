import dotenv from "dotenv";

dotenv.config();

export function getEnvConfig() {
  const port = Number(process.env.PORT) || 5000;
  const mongoUri =
    process.env.MONGODB_URI?.trim() ||
    "mongodb://127.0.0.1:27017/ai_submission_review";
  const geminiApiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    "";
  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const parsedTemp = Number(process.env.GEMINI_TEMPERATURE);
  const geminiTemperature = Number.isFinite(parsedTemp) ? parsedTemp : 0.2;
  const clientOrigin =
    process.env.CLIENT_ORIGIN?.trim() || "http://localhost:5173";

  return {
    port,
    mongoUri,
    geminiApiKey,
    geminiModel,
    geminiTemperature,
    clientOrigin,
  };
}
