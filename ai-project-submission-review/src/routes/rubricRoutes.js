import { Router } from "express";
import { createRubric, listRubrics } from "../controllers/rubricController.js";

export function createRubricRouter() {
  const router = Router();
  router.post("/", createRubric);
  router.get("/", listRubrics);
  return router;
}
