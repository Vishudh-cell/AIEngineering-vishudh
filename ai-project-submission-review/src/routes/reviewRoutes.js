import { Router } from "express";

export function createReviewRouter({ reviewController }) {
  const router = Router();
  router.patch("/:id/approve", reviewController.approveReview);
  return router;
}
