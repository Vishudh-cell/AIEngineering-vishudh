import crypto from "node:crypto";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import {
  AiProviderError,
  generateStudyPlan as defaultGenerateStudyPlan,
} from "../services/planner.service.js";
import {
  calculateAvailableHours,
  calculateInclusiveUtcDays,
  validateConfirmInput,
  validatePreviewInput,
} from "../utils/planValidation.js";

export function createPlanAiController({
  generateStudyPlanFn = defaultGenerateStudyPlan,
} = {}) {
  /**
   * POST /api/plans/preview
   * Fetches goal from MongoDB, validates deadline, invokes planner without saving.
   */
  async function previewPlan(req, res) {
    const validation = validatePreviewInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { goalId } = validation.data;

    let goal;
    try {
      goal = await StudyGoal.findById(goalId);
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while loading study goal." });
    }

    if (!goal) {
      return res.status(404).json({ error: "Study goal not found." });
    }

    const dayCheck = calculateInclusiveUtcDays(goal.deadline);
    if (!dayCheck.valid) {
      return res.status(400).json({ error: dayCheck.error });
    }

    const days = dayCheck.days;
    const availableHours = calculateAvailableHours(days, goal.hoursPerDay);

    let generatedPlan;
    try {
      generatedPlan = await generateStudyPlanFn(goal, days);
    } catch (err) {
      if (err instanceof AiProviderError || err?.statusCode === 502) {
        return res.status(502).json({
          error: err.message || "AI provider failed to generate study plan.",
        });
      }
      return res.status(502).json({
        error: "AI provider failed to generate study plan.",
      });
    }

    if (!generatedPlan || !generatedPlan.trim()) {
      return res.status(502).json({
        error: "AI returned an empty study plan.",
      });
    }

    return res.status(200).json({
      previewId: crypto.randomUUID(),
      goalId: String(goal._id),
      days,
      availableHours,
      goalVersion: goal.updatedAt.toISOString(),
      generatedPlan: generatedPlan.trim(),
    });
  }

  /**
   * POST /api/plans/confirm
   * Revalidates goal, date, and goalVersion; persists approved draft without calling Gemini.
   */
  async function confirmPlan(req, res) {
    const validation = validateConfirmInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { goalId, goalVersion, generatedPlan, previewId } = validation.data;

    let goal;
    try {
      goal = await StudyGoal.findById(goalId);
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while loading study goal." });
    }

    if (!goal) {
      return res.status(404).json({ error: "Study goal not found." });
    }

    const dayCheck = calculateInclusiveUtcDays(goal.deadline);
    if (!dayCheck.valid) {
      return res.status(400).json({ error: dayCheck.error });
    }

    const currentVersion = goal.updatedAt.toISOString();
    if (currentVersion !== goalVersion) {
      return res.status(409).json({
        error:
          "Study goal was modified after this preview. Please generate a fresh preview.",
      });
    }

    if (previewId) {
      try {
        const existing = await StudyPlan.findOne({ previewId }).lean();
        if (existing) {
          return res.status(409).json({
            error: "This preview has already been confirmed and saved.",
          });
        }
      } catch {
        return res
          .status(500)
          .json({ error: "Database error while checking preview state." });
      }
    }

    try {
      const studyPlan = await StudyPlan.create({
        goalId: goal._id,
        title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
        generatedPlan,
        source: "ai",
        ...(previewId ? { previewId } : {}),
        tasks: [],
      });

      return res.status(201).json(studyPlan);
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json({
          error: "This preview has already been confirmed and saved.",
        });
      }
      return res
        .status(500)
        .json({ error: "Database error while saving study plan." });
    }
  }

  return {
    previewPlan,
    confirmPlan,
  };
}
