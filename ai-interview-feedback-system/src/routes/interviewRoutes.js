import { Router } from "express";
import { evaluateInterviewAnswer } from "../services/interviewEvaluator.js";

const REQUIRED_FIELDS = ["topic", "difficulty", "question", "candidateAnswer"];

function validateEvaluateBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  for (const field of REQUIRED_FIELDS) {
    const value = body[field];
    if (typeof value !== "string" || value.trim().length === 0) {
      return {
        error: `Field '${field}' is required and must be a non-empty string.`,
      };
    }
  }

  if (
    body.referenceAnswer !== undefined &&
    body.referenceAnswer !== null &&
    typeof body.referenceAnswer !== "string"
  ) {
    return {
      error: "Field 'referenceAnswer', when provided, must be a string.",
    };
  }

  return {
    data: {
      topic: body.topic.trim(),
      difficulty: body.difficulty.trim(),
      question: body.question.trim(),
      candidateAnswer: body.candidateAnswer.trim(),
      referenceAnswer:
        typeof body.referenceAnswer === "string"
          ? body.referenceAnswer.trim()
          : undefined,
    },
  };
}

export function createInterviewRouter({ llm }) {
  if (!llm || typeof llm.invoke !== "function") {
    throw new Error("A LangChain chat model with an invoke() method is required.");
  }

  const router = Router();

  router.post("/evaluate", async (req, res) => {
    const { data, error } = validateEvaluateBody(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    try {
      const result = await evaluateInterviewAnswer({
        llm,
        ...data,
      });
      return res.status(200).json(result);
    } catch (err) {
      console.error("Interview evaluation failed:", err);
      return res.status(502).json({
        error: "Failed to evaluate interview answer. Please try again later.",
      });
    }
  });

  return router;
}
