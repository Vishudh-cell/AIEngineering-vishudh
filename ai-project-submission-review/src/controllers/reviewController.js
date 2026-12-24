import { Rubric } from "../models/Rubric.js";
import { Submission } from "../models/Submission.js";
import { Review } from "../models/Review.js";
import { AiProviderError } from "../services/aiService.js";
import {
  isValidObjectId,
  validateApproveInput,
} from "../utils/validation.js";

export function createReviewController({ aiService }) {
  /**
   * POST /api/submissions/:id/reviews
   * Generates and persists a new draft review without overwriting existing reviews.
   */
  async function generateDraftReview(req, res) {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid submission ID." });
    }

    let submission;
    try {
      submission = await Submission.findById(id).lean();
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while fetching submission." });
    }

    if (!submission) {
      return res.status(404).json({ error: "Submission not found." });
    }

    let rubric;
    try {
      rubric = await Rubric.findById(submission.rubricId).lean();
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while fetching rubric." });
    }

    if (!rubric) {
      return res.status(404).json({ error: "Linked rubric not found." });
    }

    let draftFeedback;
    try {
      draftFeedback = await aiService.generateDraftReview({
        rubric,
        submission,
      });
    } catch (err) {
      if (err instanceof AiProviderError || err?.statusCode === 502) {
        return res.status(502).json({
          error: err.message || "AI provider failed to generate draft review.",
        });
      }
      return res.status(502).json({
        error: "AI provider failed to generate draft review.",
      });
    }

    if (!draftFeedback || !draftFeedback.trim()) {
      return res.status(502).json({
        error: "AI provider returned an empty draft review.",
      });
    }

    try {
      const review = await Review.create({
        submissionId: submission._id,
        draftFeedback: draftFeedback.trim(),
        finalFeedback: null,
        status: "draft",
        approvedAt: null,
      });
      return res.status(201).json(review);
    } catch {
      return res.status(500).json({ error: "Failed to save draft review." });
    }
  }

  /**
   * GET /api/submissions/:id/reviews
   */
  async function listSubmissionReviews(req, res) {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid submission ID." });
    }

    let submission;
    try {
      submission = await Submission.findById(id).lean();
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while fetching submission." });
    }

    if (!submission) {
      return res.status(404).json({ error: "Submission not found." });
    }

    try {
      const reviews = await Review.find({ submissionId: id })
        .sort({ createdAt: -1 })
        .lean();
      return res.status(200).json(reviews);
    } catch {
      return res.status(500).json({ error: "Failed to load reviews." });
    }
  }

  /**
   * PATCH /api/reviews/:id/approve
   */
  async function approveReview(req, res) {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid review ID." });
    }

    const validation = validateApproveInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    let review;
    try {
      review = await Review.findById(id);
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while fetching review." });
    }

    if (!review) {
      return res.status(404).json({ error: "Review not found." });
    }

    if (review.status === "approved") {
      return res.status(409).json({
        error: "This review has already been approved and cannot be approved again.",
      });
    }

    try {
      review.finalFeedback = validation.data.finalFeedback;
      review.status = "approved";
      review.approvedAt = new Date();
      await review.save();

      await Submission.findByIdAndUpdate(review.submissionId, {
        status: "reviewed",
      });

      return res.status(200).json(review);
    } catch {
      return res.status(500).json({ error: "Failed to approve review." });
    }
  }

  return {
    generateDraftReview,
    listSubmissionReviews,
    approveReview,
  };
}
