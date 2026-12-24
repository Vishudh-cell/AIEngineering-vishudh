const CONVERSATION_ID_REGEX = /^[A-Za-z0-9_-]{1,100}$/;

/**
 * Validates a conversationId string (non-empty, safe characters, max 100 chars).
 */
export function validateConversationId(id) {
  if (typeof id !== "string" || !id.trim()) {
    return { valid: false, error: "conversationId must be a non-empty string." };
  }
  const trimmed = id.trim();
  if (!CONVERSATION_ID_REGEX.test(trimmed)) {
    return {
      valid: false,
      error:
        "conversationId must be 1–100 characters using letters, numbers, hyphens, or underscores.",
    };
  }
  return { valid: true, value: trimmed };
}

/**
 * Validates POST /api/tutor/chat payload.
 */
export function validateChatInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const idCheck = validateConversationId(body.conversationId);
  if (!idCheck.valid) {
    return { valid: false, error: idCheck.error };
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) {
    return { valid: false, error: "prompt must be a non-empty string." };
  }
  if (prompt.length > 10000) {
    return { valid: false, error: "prompt must be at most 10000 characters." };
  }

  return {
    valid: true,
    data: {
      conversationId: idCheck.value,
      prompt,
    },
  };
}
