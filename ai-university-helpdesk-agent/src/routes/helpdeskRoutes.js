import { Router } from "express";
import { answerHelpdeskQuestion } from "../services/helpdeskService.js";

function validateHelpdeskBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  if (typeof body.prompt !== "string" || body.prompt.trim().length === 0) {
    return {
      error: "Field 'prompt' is required and must be a non-empty string.",
    };
  }

  return {
    data: {
      prompt: body.prompt.trim(),
    },
  };
}

export function createHelpdeskRouter({ agent }) {
  if (!agent || typeof agent.invoke !== "function") {
    throw new Error("A LangChain agent with an invoke() method is required.");
  }

  const router = Router();

  router.post("/chat", async (req, res) => {
    const { data, error } = validateHelpdeskBody(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    try {
      const result = await answerHelpdeskQuestion({
        agent,
        prompt: data.prompt,
      });
      return res.status(200).json(result);
    } catch (err) {
      console.error("Helpdesk request failed:", err);
      return res.status(502).json({
        error: "Unable to process helpdesk request at this time.",
      });
    }
  });

  return router;
}
