import "dotenv/config";

export function loadConfig() {
  const port = Number(process.env.PORT) || 3000;
  const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  const geminiModel = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const parsedTemp = Number(process.env.GEMINI_TEMPERATURE);
  const geminiTemperature = Number.isFinite(parsedTemp) ? parsedTemp : 0.2;

  const tavilyApiKey = process.env.TAVILY_API_KEY || "";
  const parsedMaxResults = Number(process.env.TAVILY_MAX_RESULTS);
  const tavilyMaxResults =
    Number.isInteger(parsedMaxResults) && parsedMaxResults > 0
      ? parsedMaxResults
      : 5;
  const tavilyTopic = process.env.TAVILY_TOPIC || "general";
  const tavilySearchDepth = process.env.TAVILY_SEARCH_DEPTH || "advanced";

  return {
    port,
    geminiApiKey,
    geminiModel,
    geminiTemperature,
    tavilyApiKey,
    tavilyMaxResults,
    tavilyTopic,
    tavilySearchDepth,
  };
}
