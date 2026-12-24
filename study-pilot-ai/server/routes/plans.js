import { Router } from "express";
import {
  listPlans,
  getPlan,
  createPlan,
  updatePlan,
  deletePlan,
} from "../controllers/plans.js";
import { createPlanAiController } from "../controllers/planAi.js";

export function createPlansRouter(options = {}) {
  const router = Router();
  const { previewPlan, confirmPlan } = createPlanAiController(options);

  router.post("/preview", previewPlan);
  router.post("/confirm", confirmPlan);
  router.post("/generate", previewPlan);
  router.route("/").get(listPlans).post(createPlan);
  router.route("/:id").get(getPlan).patch(updatePlan).delete(deletePlan);

  return router;
}

export default createPlansRouter();
