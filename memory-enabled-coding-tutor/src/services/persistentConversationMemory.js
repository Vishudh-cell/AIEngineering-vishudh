import { Conversation } from "../models/Conversation.js";
import { Message } from "../models/Message.js";

export function deriveConversationTitle(firstPrompt) {
  const trimmed = typeof firstPrompt === "string" ? firstPrompt.trim() : "";
  return trimmed.slice(0, 100) || "Untitled Conversation";
}

/**
 * MongoDB-backed conversation history service.
 */
export function createPersistentConversationMemory() {
  return {
    /**
     * Fetches chronological { role, content } pairs for a conversationId.
     * Uses _id as a deterministic tie-breaker when timestamps are equal.
     */
    async getHistory(conversationId) {
      const docs = await Message.find({ conversationId })
        .sort({ createdAt: 1, _id: 1 })
        .select({ role: 1, content: 1, _id: 0 })
        .lean();

      return docs.map((doc) => ({
        role: doc.role,
        content: doc.content,
      }));
    },

    /**
     * Upserts Conversation metadata (retaining original title via $setOnInsert)
     * and persists both user and assistant messages after a successful AI turn.
     */
    async appendTurn(conversationId, userPrompt, assistantResponse) {
      const title = deriveConversationTitle(userPrompt);
      const now = new Date();

      await Conversation.updateOne(
        { _id: conversationId },
        {
          $setOnInsert: { title },
          $set: { updatedAt: now },
        },
        { upsert: true }
      );

      await Message.insertMany([
        { conversationId, role: "user", content: userPrompt },
        { conversationId, role: "assistant", content: assistantResponse },
      ]);
    },

    /**
     * Clears messages and metadata for a single conversation.
     */
    async clear(conversationId) {
      await Promise.all([
        Message.deleteMany({ conversationId }),
        Conversation.deleteOne({ _id: conversationId }),
      ]);
      return true;
    },

    /**
     * Lists conversations sorted by most recently updated first.
     */
    async listConversations() {
      const docs = await Conversation.find()
        .sort({ updatedAt: -1, _id: 1 })
        .select({ _id: 1, title: 1, updatedAt: 1 })
        .lean();

      return docs.map((doc) => ({
        id: doc._id,
        title: doc.title,
        updatedAt: doc.updatedAt,
      }));
    },

    /**
     * Checks whether a conversation exists and returns its chronological messages,
     * or null if the conversation ID is unknown.
     */
    async getConversationMessages(conversationId) {
      const convo = await Conversation.findById(conversationId).lean();
      if (!convo) {
        return null;
      }
      const messages = await this.getHistory(conversationId);
      return {
        conversationId: convo._id,
        messages,
      };
    },
  };
}
