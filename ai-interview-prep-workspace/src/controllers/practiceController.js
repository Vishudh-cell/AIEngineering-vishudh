import { InterviewProfile } from "../models/InterviewProfile.js";
import { PracticeSet } from "../models/PracticeSet.js";
import { AnswerReview } from "../models/AnswerReview.js";
import { AiProviderError } from "../services/aiService.js";
import {
  validateGenerateInput,
  validateReviewInput,
} from "../utils/validation.js";

/**
 * Creates practice controllers with injected AI service for clean testability.
 */
export function createPracticeController({ aiService }) {
  /**
   * POST /api/practice/generate
   */
  async function generatePractice(req, res) {
    const validation = validateGenerateInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { profileId, questionCount } = validation.data;

    let profile;
    try {
      profile = await InterviewProfile.findById(profileId).lean();
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while fetching profile." });
    }

    if (!profile) {
      return res.status(404).json({ error: "Interview profile not found." });
    }

    let questionsText;
    try {
      questionsText = await aiService.generatePracticeQuestions({
        profile,
        questionCount,
      });
    } catch (err) {
      if (err instanceof AiProviderError || err?.statusCode === 502) {
        return res.status(502).json({
          error: err.message || "AI provider failed to generate questions.",
        });
      }
      return res.status(502).json({
        error: "AI provider failed to generate questions.",
      });
    }

    if (!questionsText || !questionsText.trim()) {
      return res.status(502).json({
        error: "AI provider returned an empty question set.",
      });
    }

    try {
      const savedSet = await PracticeSet.create({
        profileId: profile._id,
        questionCount,
        questionsText: questionsText.trim(),
      });
      return res.status(201).json(savedSet);
    } catch {
      return res
        .status(500)
        .json({ error: "Failed to save generated practice set." });
    }
  }

  /**
   * POST /api/practice/review
   */
  async function reviewAnswer(req, res) {
    const validation = validateReviewInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { profileId, question, answer, rubric } = validation.data;

    let profile;
    try {
      profile = await InterviewProfile.findById(profileId).lean();
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while fetching profile." });
    }

    if (!profile) {
      return res.status(404).json({ error: "Interview profile not found." });
    }

    let feedback;
    try {
      feedback = await aiService.evaluateCandidateAnswer({
        profile,
        question,
        answer,
        rubric,
      });
    } catch (err) {
      if (err instanceof AiProviderError || err?.statusCode === 502) {
        return res.status(502).json({
          error: err.message || "AI provider failed to evaluate answer.",
        });
      }
      return res.status(502).json({
        error: "AI provider failed to evaluate answer.",
      });
    }

    if (!feedback || !feedback.trim()) {
      return res.status(502).json({
        error: "AI provider returned empty feedback.",
      });
    }

    try {
      const savedReview = await AnswerReview.create({
        profileId: profile._id,
        question,
        answer,
        rubric,
        feedback: feedback.trim(),
      });
      return res.status(201).json(savedReview);
    } catch {
      return res
        .status(500)
        .json({ error: "Failed to save answer review." });
    }
  }

  return {
    generatePractice,
    reviewAnswer,
  };
}
