/**
 * Sends a prompt to POST /api/tutor/chat with the selected conversationId.
 */
export async function sendTutorMessage({ conversationId, prompt }) {
  const response = await fetch("/api/tutor/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversationId, prompt }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      data.error || `Tutor request failed with status ${response.status}`
    );
  }
  return data;
}

/**
 * Fetches persisted conversation metadata sorted by updatedAt descending.
 */
export async function fetchConversations() {
  const response = await fetch("/api/conversations");
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      data.error || `Failed to load conversations (${response.status})`
    );
  }
  return data;
}

/**
 * Fetches chronological messages for a persisted conversationId.
 */
export async function fetchConversationMessages(conversationId) {
  const response = await fetch(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages`
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      data.error || `Failed to load messages (${response.status})`
    );
  }
  return data;
}

/**
 * Clears persisted history for a specific conversationId.
 */
export async function deleteServerConversation(conversationId) {
  const response = await fetch(
    `/api/tutor/conversations/${encodeURIComponent(conversationId)}`,
    { method: "DELETE" }
  );

  if (!response.ok && response.status !== 204) {
    const data = await response.json().catch(() => ({}));
    throw new Error(
      data.error || `Failed to clear conversation (${response.status})`
    );
  }
}
