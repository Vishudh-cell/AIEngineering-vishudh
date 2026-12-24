import express from "express";
import cors from "cors";
import { createProfileRouter } from "./routes/profileRoutes.js";
import { createPracticeRouter } from "./routes/practiceRoutes.js";

export function createApp({ aiService, clientOrigin = "http://localhost:5173" }) {
  const app = express();

  app.use(
    cors({
      origin: clientOrigin,
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/profiles", createProfileRouter());
  app.use("/api/practice", createPracticeRouter({ aiService }));

  // Malformed JSON handler
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Malformed JSON payload." });
    }
    return next(err);
  });

  return app;
}
