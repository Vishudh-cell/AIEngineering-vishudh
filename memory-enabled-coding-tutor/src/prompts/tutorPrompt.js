import {
  AIMessage,
  HumanMessage,
  SystemMessage,
} from "@langchain/core/messages";

export const TUTOR_SYSTEM_PROMPT = `You are a patient, accurate coding tutor.

Rules you MUST follow:
1. Explain programming concepts clearly with small, focused examples tailored to the learner's level and preferred language.
2. When the learner asks follow-ups (e.g., "simplify the previous example" or "which language did I mention?"), use the chronological conversation history provided to you.
3. Keep explanations concise, accurate, and practical. Never invent prior messages that are not in the conversation history.`;

/**
 * Assembles LangChain messages in chronological order:
 * [SystemMessage, ...historical Human/AI pairs, HumanMessage(currentPrompt)]
 */
export function buildTutorMessages({ history = [], currentPrompt }) {
  const messages = [new SystemMessage(TUTOR_SYSTEM_PROMPT)];

  for (const entry of history) {
    if (entry.role === "user") {
      messages.push(new HumanMessage(entry.content));
    } else if (entry.role === "assistant") {
      messages.push(new AIMessage(entry.content));
    }
  }

  messages.push(new HumanMessage(currentPrompt));
  return messages;
}
