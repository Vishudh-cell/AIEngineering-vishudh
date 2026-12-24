import { Router } from "express";
import { createConversationController } from "../controllers/conversationController.js";

export function createConversationRouter({ memoryService }) {
  const router = Router();
  const controller = createConversationController({ memoryService });

  router.get("/", controller.listConversations);
  router.get("/:id/messages", controller.getConversationMessages);

  return router;
}
