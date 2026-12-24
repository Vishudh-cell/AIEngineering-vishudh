import { Router } from "express";
import { createPracticeController } from "../controllers/practiceController.js";

export function createPracticeRouter({ aiService }) {
  const router = Router();
  const controller = createPracticeController({ aiService });

  router.post("/generate", controller.generatePractice);
  router.post("/review", controller.reviewAnswer);

  return router;
}
