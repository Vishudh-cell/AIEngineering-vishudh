import mongoose from "mongoose";
import { EXPERIENCE_LEVELS } from "../models/InterviewProfile.js";
import { RUBRIC_TYPES } from "../models/AnswerReview.js";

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
 * Validates and normalizes POST /api/profiles payload.
 */
export function validateProfileInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const role = typeof body.role === "string" ? body.role.trim() : "";
  if (role.length < 2 || role.length > 120) {
    return {
      valid: false,
      error: "role must be a string between 2 and 120 characters.",
    };
  }

  const experienceLevel =
    typeof body.experienceLevel === "string"
      ? body.experienceLevel.trim()
      : "";
  if (!EXPERIENCE_LEVELS.includes(experienceLevel)) {
    return {
      valid: false,
      error: `experienceLevel must be one of: ${EXPERIENCE_LEVELS.join(", ")}.`,
    };
  }

  if (!Array.isArray(body.topics) || body.topics.length === 0) {
    return {
      valid: false,
      error: "topics must be a non-empty array of strings.",
    };
  }

  const normalizedTopics = body.topics
    .map((t) => (typeof t === "string" ? t.trim() : ""))
    .filter(Boolean);

  if (
    normalizedTopics.length !== body.topics.length ||
    normalizedTopics.length === 0
  ) {
    return {
      valid: false,
      error: "Every entry in topics must be a non-empty string.",
    };
  }

  // Deduplicate while preserving order
  const uniqueTopics = [...new Set(normalizedTopics)];

  return {
    valid: true,
    data: {
      role,
      experienceLevel,
      topics: uniqueTopics,
    },
  };
}

/**
 * Validates POST /api/practice/generate payload.
 */
export function validateGenerateInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const profileId =
    typeof body.profileId === "string" ? body.profileId.trim() : "";
  if (!isValidObjectId(profileId)) {
    return { valid: false, error: "profileId must be a valid MongoDB ID." };
  }

  const count = Number(body.questionCount);
  if (!Number.isInteger(count) || count < 1 || count > 10) {
    return {
      valid: false,
      error: "questionCount must be an integer between 1 and 10.",
    };
  }

  return {
    valid: true,
    data: {
      profileId,
      questionCount: count,
    },
  };
}

/**
 * Validates POST /api/practice/review payload.
 */
export function validateReviewInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const profileId =
    typeof body.profileId === "string" ? body.profileId.trim() : "";
  if (!isValidObjectId(profileId)) {
    return { valid: false, error: "profileId must be a valid MongoDB ID." };
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) {
    return { valid: false, error: "question must be a non-empty string." };
  }
  if (question.length > 4000) {
    return {
      valid: false,
      error: "question must be at most 4000 characters.",
    };
  }

  const answer = typeof body.answer === "string" ? body.answer.trim() : "";
  if (!answer) {
    return { valid: false, error: "answer must be a non-empty string." };
  }
  if (answer.length > 20000) {
    return {
      valid: false,
      error: "answer must be at most 20000 characters.",
    };
  }

  let rubric = "conceptual";
  if (body.rubric !== undefined && body.rubric !== null && body.rubric !== "") {
    if (
      typeof body.rubric !== "string" ||
      !RUBRIC_TYPES.includes(body.rubric.trim())
    ) {
      return {
        valid: false,
        error: `rubric must be one of: ${RUBRIC_TYPES.join(", ")}.`,
      };
    }
    rubric = body.rubric.trim();
  }

  return {
    valid: true,
    data: {
      profileId,
      question,
      answer,
      rubric,
    },
  };
}
