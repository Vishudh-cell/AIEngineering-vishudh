import { Router } from "express";
import {
  createSubmission,
  listSubmissions,
} from "../controllers/submissionController.js";

export function createSubmissionRouter({ reviewController }) {
  const router = Router();

  router.post("/", createSubmission);
  router.get("/", listSubmissions);
  router.post("/:id/reviews", reviewController.generateDraftReview);
  router.get("/:id/reviews", reviewController.listSubmissionReviews);

  return router;
}
