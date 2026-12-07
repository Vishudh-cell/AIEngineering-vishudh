import { Router } from "express";
import { answerExpenseQuestion } from "../services/expenseChatService.js";

function validateExpenseChatBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  if (typeof body.prompt !== "string" || body.prompt.trim().length === 0) {
    return {
      error: "Field 'prompt' is required and must be a non-empty string.",
    };
  }

  if (
    body.allowMutations !== undefined &&
    typeof body.allowMutations !== "boolean"
  ) {
    return {
      error: "Field 'allowMutations', when provided, must be a boolean.",
    };
  }

  return {
    data: {
      prompt: body.prompt.trim(),
      allowMutations: body.allowMutations === true,
    },
  };
}

export function createExpenseRouter({ agent }) {
  if (!agent || typeof agent.invoke !== "function") {
    throw new Error("A LangChain agent with an invoke() method is required.");
  }

  const router = Router();

  router.post("/chat", async (req, res) => {
    const { data, error } = validateExpenseChatBody(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    try {
      const result = await answerExpenseQuestion({
        agent,
        prompt: data.prompt,
        allowMutations: data.allowMutations,
      });
      return res.status(200).json(result);
    } catch (err) {
      console.error("Expense chat request failed:", err);
      return res.status(502).json({
        error: "Unable to process expense request at this time.",
      });
    }
  });

  return router;
}
