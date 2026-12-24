/**
 * Demonstrates the three stages of conversation history management
 * using synthetic prompts and a deterministic mock LangChain model:
 *   Stage 1: Stateless (system + current user prompt only)
 *   Stage 2: Single global JS array (cross-conversation leakage risk)
 *   Stage 3: Map keyed by conversationId (isolated per-chat history)
 */
import { buildTutorMessages } from "../src/prompts/tutorPrompt.js";
import { createConversationMemory } from "../src/services/conversationMemory.js";

function summarizeMessages(messages) {
  return messages.map((m) => ({
    type: m._getType ? m._getType() : m.constructor.name,
    preview: m.content.slice(0, 72),
  }));
}

function mockModelRespond(messages) {
  const historyText = messages
    .slice(1, -1)
    .map((m) => m.content)
    .join(" | ");
  const lastPrompt = messages[messages.length - 1].content;

  if (lastPrompt.includes("which language")) {
    if (historyText.includes("Python")) return "Your preferred language is Python.";
    if (historyText.includes("JavaScript"))
      return "Your preferred language is JavaScript.";
    return "I do not see any preferred language in the messages provided to me.";
  }
  return "Noted! Let's practice with a small example.";
}

console.log("=== STAGE 1: STATELESS (System + Current Prompt Only) ===");
const s1Turn1 = buildTutorMessages({
  history: [],
  currentPrompt: "My preferred language is JavaScript.",
});
const s1Turn2 = buildTutorMessages({
  history: [],
  currentPrompt: "Which language did I say I prefer?",
});
console.log("Turn 2 input seen by model:", summarizeMessages(s1Turn2));
console.log("Turn 2 reply:", mockModelRespond(s1Turn2));

console.log("\n=== STAGE 2: GLOBAL ARRAY (Shared History Risk) ===");
const globalArray = [];
// Chat A turn 1
globalArray.push(
  { role: "user", content: "My preferred language is JavaScript." },
  { role: "assistant", content: "Noted! Let's practice JavaScript." }
);
// Chat B turn 1 overwrites/pollutes global array
globalArray.push(
  { role: "user", content: "My preferred language is Python." },
  { role: "assistant", content: "Noted! Let's practice Python." }
);
// Chat A asks follow-up -> sees Chat B's Python message!
const s2ChatAFollowup = buildTutorMessages({
  history: globalArray,
  currentPrompt: "which language did I say I prefer?",
});
console.log("Chat A input seen by model:", summarizeMessages(s2ChatAFollowup));
console.log("Chat A reply (LEAKED from B!):", mockModelRespond(s2ChatAFollowup));

console.log("\n=== STAGE 3: MAP KEYED BY CONVERSATION ID (Isolated) ===");
const mapMemory = createConversationMemory();
mapMemory.appendTurn(
  "chat-a",
  "My preferred language is JavaScript.",
  "Noted! Let's practice JavaScript."
);
mapMemory.appendTurn(
  "chat-b",
  "My preferred language is Python.",
  "Noted! Let's practice Python."
);
const s3ChatAFollowup = buildTutorMessages({
  history: mapMemory.getHistory("chat-a"),
  currentPrompt: "which language did I say I prefer?",
});
console.log("Chat A input seen by model:", summarizeMessages(s3ChatAFollowup));
console.log("Chat A reply (ISOLATED):", mockModelRespond(s3ChatAFollowup));
