import { Router } from "express";
import { createTutorController } from "../controllers/tutorController.js";

export function createTutorRouter({ memoryService, aiService }) {
  const router = Router();
  const controller = createTutorController({ memoryService, aiService });

  router.post("/chat", controller.chat);
  router.delete("/conversations/:id", controller.clearConversation);

  return router;
}
