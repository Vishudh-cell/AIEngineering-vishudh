import { AiProviderError } from "../services/tutorAiService.js";
import {
  validateChatInput,
  validateConversationId,
} from "../utils/validation.js";

/**
 * Creates Express handlers for the persistent memory-enabled coding tutor.
 */
export function createTutorController({ memoryService, aiService }) {
  /**
   * POST /api/tutor/chat
   */
  async function chat(req, res) {
    const validation = validateChatInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { conversationId, prompt } = validation.data;

    let history;
    try {
      history = await memoryService.getHistory(conversationId);
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while loading conversation history." });
    }

    let reply;
    try {
      reply = await aiService.generateReply({
        history,
        currentPrompt: prompt,
      });
    } catch (err) {
      if (err instanceof AiProviderError || err?.statusCode === 502) {
        return res.status(502).json({
          error: err.message || "AI provider failed to generate response.",
        });
      }
      return res.status(502).json({
        error: "AI provider failed to generate response.",
      });
    }

    if (!reply || !reply.trim()) {
      return res.status(502).json({
        error: "AI provider returned an empty response.",
      });
    }

    const cleanReply = reply.trim();

    try {
      // Store both messages only after a successful, non-empty response
      await memoryService.appendTurn(conversationId, prompt, cleanReply);
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while saving conversation turn." });
    }

    return res.status(200).json({
      conversationId,
      response: cleanReply,
    });
  }

  /**
   * DELETE /api/tutor/conversations/:id
   */
  async function clearConversation(req, res) {
    const idCheck = validateConversationId(req.params.id);
    if (!idCheck.valid) {
      return res.status(400).json({ error: idCheck.error });
    }

    try {
      await memoryService.clear(idCheck.value);
      return res.status(204).send();
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while clearing conversation." });
    }
  }

  return {
    chat,
    clearConversation,
  };
}
