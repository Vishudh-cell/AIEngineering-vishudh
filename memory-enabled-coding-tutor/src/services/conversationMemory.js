/**
 * Map-backed in-memory conversation history service.
 * Each conversationId maps to an array of { role: "user" | "assistant", content: string }.
 */
export function createConversationMemory() {
  const store = new Map();

  return {
    /**
     * Returns a shallow copy of the conversation history for an ID.
     * Unseen IDs return an empty array without mutating the Map.
     */
    getHistory(conversationId) {
      const existing = store.get(conversationId);
      return existing ? existing.map((msg) => ({ ...msg })) : [];
    },

    /**
     * Checks whether a conversationId currently has stored history.
     */
    has(conversationId) {
      return store.has(conversationId);
    },

    /**
     * Appends a completed turn (user prompt + assistant response) to a conversation.
     * Should only be called after a successful, non-empty model response.
     */
    appendTurn(conversationId, userPrompt, assistantResponse) {
      const history = store.get(conversationId) || [];
      history.push(
        { role: "user", content: userPrompt },
        { role: "assistant", content: assistantResponse }
      );
      store.set(conversationId, history);
      return history.length;
    },

    /**
     * Clears a single conversation without affecting any other conversation.
     * Returns true if an entry existed, false otherwise.
     */
    clear(conversationId) {
      return store.delete(conversationId);
    },

    /**
     * Number of active conversations in memory.
     */
    size() {
      return store.size;
    },
  };
}
