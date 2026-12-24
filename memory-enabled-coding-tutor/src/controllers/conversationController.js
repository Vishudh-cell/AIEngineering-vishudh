import { validateConversationId } from "../utils/validation.js";

/**
 * Creates Express handlers for reading persisted conversation metadata and messages.
 */
export function createConversationController({ memoryService }) {
  /**
   * GET /api/conversations
   */
  async function listConversations(_req, res) {
    try {
      const conversations = await memoryService.listConversations();
      return res.status(200).json(conversations);
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while listing conversations." });
    }
  }

  /**
   * GET /api/conversations/:id/messages
   */
  async function getConversationMessages(req, res) {
    const idCheck = validateConversationId(req.params.id);
    if (!idCheck.valid) {
      return res.status(400).json({ error: idCheck.error });
    }

    try {
      const result = await memoryService.getConversationMessages(idCheck.value);
      if (!result) {
        return res.status(404).json({ error: "Conversation not found." });
      }
      return res.status(200).json(result);
    } catch {
      return res
        .status(500)
        .json({ error: "Database error while loading conversation messages." });
    }
  }

  return {
    listConversations,
    getConversationMessages,
  };
}
