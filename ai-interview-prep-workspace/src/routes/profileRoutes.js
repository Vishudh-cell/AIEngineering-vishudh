import { Router } from "express";
import {
  createProfile,
  listProfilePracticeSets,
  listProfileReviews,
  listProfiles,
} from "../controllers/profileController.js";

export function createProfileRouter() {
  const router = Router();

  router.post("/", createProfile);
  router.get("/", listProfiles);
  router.get("/:id/reviews", listProfileReviews);
  router.get("/:id/practice-sets", listProfilePracticeSets);

  return router;
}
