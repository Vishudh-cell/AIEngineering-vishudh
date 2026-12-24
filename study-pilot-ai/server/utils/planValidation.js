import mongoose from "mongoose";

export const MAX_PLAN_DAYS = 30;
export const MAX_PLAN_CHARS = 50000;

/**
 * Strictly validates a MongoDB ObjectId string.
 */
export function isValidObjectId(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }
  const trimmed = value.trim();
  return (
    mongoose.Types.ObjectId.isValid(trimmed) &&
    String(new mongoose.Types.ObjectId(trimmed)) === trimmed
  );
}

/**
 * Calculates inclusive UTC calendar days between `referenceDate` (defaults to today)
 * and `deadlineDate`. Rejects invalid dates, past deadlines, and ranges > 30 days.
 */
export function calculateInclusiveUtcDays(
  deadlineDate,
  referenceDate = new Date()
) {
  const today = new Date(referenceDate);
  if (Number.isNaN(today.getTime())) {
    return { valid: false, error: "Invalid reference date." };
  }
  today.setUTCHours(0, 0, 0, 0);

  const deadline = new Date(deadlineDate);
  if (Number.isNaN(deadline.getTime())) {
    return { valid: false, error: "Study goal has an invalid deadline date." };
  }
  deadline.setUTCHours(0, 0, 0, 0);

  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.round((deadline - today) / msPerDay) + 1;

  if (days <= 0) {
    return {
      valid: false,
      error: "Study goal deadline has already passed.",
    };
  }

  if (days > MAX_PLAN_DAYS) {
    return {
      valid: false,
      error: `AI plans currently support up to ${MAX_PLAN_DAYS} days.`,
    };
  }

  return { valid: true, days };
}

/**
 * Computes total available study hours rounded cleanly to 2 decimal places.
 */
export function calculateAvailableHours(days, hoursPerDay) {
  return Math.round(days * hoursPerDay * 100) / 100;
}

/**
 * Validates POST /api/plans/preview payload.
 */
export function validatePreviewInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const goalId = typeof body.goalId === "string" ? body.goalId.trim() : "";
  if (!isValidObjectId(goalId)) {
    return { valid: false, error: "A valid goal ID is required." };
  }

  return { valid: true, data: { goalId } };
}

/**
 * Validates POST /api/plans/confirm payload.
 */
export function validateConfirmInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const goalId = typeof body.goalId === "string" ? body.goalId.trim() : "";
  if (!isValidObjectId(goalId)) {
    return { valid: false, error: "A valid goal ID is required." };
  }

  const goalVersion =
    typeof body.goalVersion === "string" ? body.goalVersion.trim() : "";
  if (!goalVersion || Number.isNaN(Date.parse(goalVersion))) {
    return { valid: false, error: "A valid goalVersion ISO string is required." };
  }

  const generatedPlan =
    typeof body.generatedPlan === "string" ? body.generatedPlan.trim() : "";
  if (!generatedPlan) {
    return {
      valid: false,
      error: "generatedPlan must be non-empty.",
    };
  }
  if (generatedPlan.length > MAX_PLAN_CHARS) {
    return {
      valid: false,
      error: `generatedPlan must be at most ${MAX_PLAN_CHARS} characters.`,
    };
  }

  let previewId = null;
  if (body.previewId !== undefined && body.previewId !== null && body.previewId !== "") {
    if (typeof body.previewId !== "string" || body.previewId.trim().length > 100) {
      return { valid: false, error: "previewId must be a valid string." };
    }
    previewId = body.previewId.trim();
  }

  return {
    valid: true,
    data: {
      goalId,
      goalVersion,
      generatedPlan,
      previewId,
    },
  };
}
