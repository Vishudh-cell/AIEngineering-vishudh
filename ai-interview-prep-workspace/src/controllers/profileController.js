import { InterviewProfile } from "../models/InterviewProfile.js";
import { PracticeSet } from "../models/PracticeSet.js";
import { AnswerReview } from "../models/AnswerReview.js";
import {
  isValidObjectId,
  validateProfileInput,
} from "../utils/validation.js";

/**
 * POST /api/profiles
 */
export async function createProfile(req, res) {
  const validation = validateProfileInput(req.body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  try {
    const profile = await InterviewProfile.create(validation.data);
    return res.status(201).json(profile);
  } catch (err) {
    if (err?.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: "Failed to save interview profile." });
  }
}

/**
 * GET /api/profiles
 */
export async function listProfiles(_req, res) {
  try {
    const profiles = await InterviewProfile.find()
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json(profiles);
  } catch {
    return res.status(500).json({ error: "Failed to load interview profiles." });
  }
}

/**
 * GET /api/profiles/:id/reviews
 */
export async function listProfileReviews(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid profile ID." });
  }

  try {
    const profile = await InterviewProfile.findById(id).lean();
    if (!profile) {
      return res.status(404).json({ error: "Interview profile not found." });
    }

    const reviews = await AnswerReview.find({ profileId: id })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json(reviews);
  } catch {
    return res.status(500).json({ error: "Failed to load answer reviews." });
  }
}

/**
 * GET /api/profiles/:id/practice-sets
 */
export async function listProfilePracticeSets(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid profile ID." });
  }

  try {
    const profile = await InterviewProfile.findById(id).lean();
    if (!profile) {
      return res.status(404).json({ error: "Interview profile not found." });
    }

    const sets = await PracticeSet.find({ profileId: id })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json(sets);
  } catch {
    return res.status(500).json({ error: "Failed to load practice sets." });
  }
}
