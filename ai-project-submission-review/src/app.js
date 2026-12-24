import express from "express";
import cors from "cors";
import { createReviewController } from "./controllers/reviewController.js";
import { createRubricRouter } from "./routes/rubricRoutes.js";
import { createSubmissionRouter } from "./routes/submissionRoutes.js";
import { createReviewRouter } from "./routes/reviewRoutes.js";

export function createApp({ aiService, clientOrigin = "http://localhost:5173" }) {
  const app = express();

  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  const reviewController = createReviewController({ aiService });

  app.use("/api/rubrics", createRubricRouter());
  app.use("/api/submissions", createSubmissionRouter({ reviewController }));
  app.use("/api/reviews", createReviewRouter({ reviewController }));

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Malformed JSON payload." });
    }
    return next(err);
  });

  return app;
}
