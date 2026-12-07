import { Router } from "express";
import { analyzeCareerProfile } from "../services/careerResearchService.js";

const REQUIRED_STRING_FIELDS = ["targetRole", "experienceLevel", "location"];

function validateCareerRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  for (const field of REQUIRED_STRING_FIELDS) {
    const value = body[field];
    if (typeof value !== "string" || value.trim().length === 0) {
      return {
        error: `Field '${field}' is required and must be a non-empty string.`,
      };
    }
  }

  if (!Array.isArray(body.currentSkills)) {
    return {
      error: "Field 'currentSkills' is required and must be an array of strings.",
    };
  }

  const normalizedSkills = [];
  for (const skill of body.currentSkills) {
    if (typeof skill !== "string" || skill.trim().length === 0) {
      return {
        error: "Every item in 'currentSkills' must be a non-empty string.",
      };
    }
    normalizedSkills.push(skill.trim());
  }

  let weeksAvailable;
  if (body.weeksAvailable !== undefined && body.weeksAvailable !== null) {
    if (
      typeof body.weeksAvailable !== "number" ||
      !Number.isInteger(body.weeksAvailable) ||
      body.weeksAvailable < 1 ||
      body.weeksAvailable > 52
    ) {
      return {
        error:
          "Field 'weeksAvailable', when provided, must be an integer between 1 and 52.",
      };
    }
    weeksAvailable = body.weeksAvailable;
  }

  return {
    data: {
      targetRole: body.targetRole.trim(),
      experienceLevel: body.experienceLevel.trim(),
      location: body.location.trim(),
      currentSkills: normalizedSkills,
      weeksAvailable,
    },
  };
}

export function createCareerRouter({ agent }) {
  if (!agent || typeof agent.invoke !== "function") {
    throw new Error("A LangChain agent with an invoke() method is required.");
  }

  const router = Router();

  router.post("/analyze", async (req, res) => {
    const { data, error } = validateCareerRequest(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    try {
      const result = await analyzeCareerProfile({
        agent,
        ...data,
      });
      return res.status(200).json(result);
    } catch (err) {
      console.error("Career analysis failed:", err);
      return res.status(502).json({
        error: "Failed to complete career research. Please try again later.",
      });
    }
  });

  return router;
}
