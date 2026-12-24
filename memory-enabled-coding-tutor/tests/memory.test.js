import test from "node:test";
import assert from "node:assert/strict";
import { createConversationMemory } from "../src/services/conversationMemory.js";

test("unseen conversationId returns empty array without mutating Map", () => {
  const memory = createConversationMemory();
  assert.deepEqual(memory.getHistory("unseen-id"), []);
  assert.equal(memory.has("unseen-id"), false);
  assert.equal(memory.size(), 0);
});

test("appendTurn isolates histories by conversationId and returns defensive copies", () => {
  const memory = createConversationMemory();
  memory.appendTurn("chat-a", "Preferred: JS", "Got it, JavaScript.");
  memory.appendTurn("chat-b", "Preferred: Python", "Got it, Python.");

  const historyA = memory.getHistory("chat-a");
  const historyB = memory.getHistory("chat-b");

  assert.equal(historyA.length, 2);
  assert.equal(historyB.length, 2);
  assert.equal(historyA[0].content, "Preferred: JS");
  assert.equal(historyB[0].content, "Preferred: Python");

  // Mutating returned array should not mutate internal Map state
  historyA.push({ role: "user", content: "tampered" });
  assert.equal(memory.getHistory("chat-a").length, 2);
});

test("clear removes only the targeted conversationId", () => {
  const memory = createConversationMemory();
  memory.appendTurn("chat-a", "Q1", "A1");
  memory.appendTurn("chat-b", "Q2", "A2");

  assert.equal(memory.clear("chat-a"), true);
  assert.equal(memory.has("chat-a"), false);
  assert.deepEqual(memory.getHistory("chat-a"), []);

  // Chat B remains intact
  assert.equal(memory.has("chat-b"), true);
  assert.equal(memory.getHistory("chat-b").length, 2);
});
