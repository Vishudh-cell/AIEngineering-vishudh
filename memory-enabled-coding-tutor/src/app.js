import express from "express";
import cors from "cors";
import { createTutorRouter } from "./routes/tutorRoutes.js";
import { createConversationRouter } from "./routes/conversationRoutes.js";

export function createApp({ memoryService, aiService }) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/tutor", createTutorRouter({ memoryService, aiService }));
  app.use("/api/conversations", createConversationRouter({ memoryService }));

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Malformed JSON payload." });
    }
    return next(err);
  });

  return app;
}
