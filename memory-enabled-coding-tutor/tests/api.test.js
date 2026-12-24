import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createConversationMemory } from "../src/services/conversationMemory.js";
import { createTutorAiService } from "../src/services/tutorAiService.js";

async function withServer(app, fn) {
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("Chat A and Chat B maintain isolated histories, follow-ups see previous assistant message, and clearing A preserves B", async () => {
  const recordedCalls = [];
  const mockLlm = {
    async invoke(messages) {
      recordedCalls.push(messages);
      const lastPrompt = messages[messages.length - 1].content;
      const historyText = messages
        .slice(1, -1)
        .map((m) => m.content)
        .join(" ");

      if (lastPrompt.includes("which language")) {
        if (historyText.includes("Python")) return { content: "You prefer Python." };
        if (historyText.includes("JavaScript"))
          return { content: "You prefer JavaScript." };
        return { content: "No language mentioned yet." };
      }

      if (lastPrompt.includes("simplify the previous example")) {
        const prevAi = messages
          .slice(1, -1)
          .filter((m) => m._getType() === "ai")
          .pop();
        return {
          content: `Simplified version of (${prevAi?.content || "none"})`,
        };
      }

      return { content: `Example for: ${lastPrompt}` };
    },
  };

  const memoryService = createConversationMemory();
  const aiService = createTutorAiService({ llmClient: mockLlm });
  const app = createApp({ memoryService, aiService });

  await withServer(app, async (baseUrl) => {
    // Chat A turn 1
    const a1 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "chat-a",
        prompt: "My preferred language is JavaScript.",
      }),
    });
    assert.equal(a1.status, 200);
    // Current prompt appeared only once in model input
    assert.equal(recordedCalls[0].length, 2);

    // Chat B turn 1
    const b1 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "chat-b",
        prompt: "My preferred language is Python.",
      }),
    });
    assert.equal(b1.status, 200);

    // Chat A follow-up recalls JavaScript, not Python
    const a2 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "chat-a",
        prompt: "which language did I choose?",
      }),
    });
    assert.equal(a2.status, 200);
    assert.equal((await a2.json()).response, "You prefer JavaScript.");

    // Chat A follow-up to simplify previous example uses previous assistant message
    const a3 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "chat-a",
        prompt: "Please simplify the previous example.",
      }),
    });
    assert.equal(a3.status, 200);
    assert.match((await a3.json()).response, /You prefer JavaScript\./);

    // Clear Chat A -> 204
    const delA = await fetch(`${baseUrl}/api/tutor/conversations/chat-a`, {
      method: "DELETE",
    });
    assert.equal(delA.status, 204);

    // Chat A after clearing starts empty
    const a4 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "chat-a",
        prompt: "which language did I choose?",
      }),
    });
    assert.equal(a4.status, 200);
    assert.equal((await a4.json()).response, "No language mentioned yet.");

    // Chat B unaffected by clearing Chat A
    const b2 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "chat-b",
        prompt: "which language did I choose?",
      }),
    });
    assert.equal(b2.status, 200);
    assert.equal((await b2.json()).response, "You prefer Python.");
  });
});

test("Returns 400 for missing ID/empty prompt and 502 on model failure without mutating history", async () => {
  let shouldFail = false;
  let modelCalled = false;

  const mockLlm = {
    async invoke() {
      modelCalled = true;
      if (shouldFail) {
        throw new Error("Upstream Gemini failure");
      }
      return { content: "Closures capture lexical scope." };
    },
  };

  const memoryService = createConversationMemory();
  const aiService = createTutorAiService({ llmClient: mockLlm });
  const app = createApp({ memoryService, aiService });

  await withServer(app, async (baseUrl) => {
    // 400 on missing conversationId / empty prompt (no model call)
    const bad1 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "Explain closures" }),
    });
    assert.equal(bad1.status, 400);

    const bad2 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "chat-1", prompt: "   " }),
    });
    assert.equal(bad2.status, 400);
    assert.equal(modelCalled, false);

    // Successful turn 1
    const ok = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "chat-1",
        prompt: "Explain closures.",
      }),
    });
    assert.equal(ok.status, 200);
    assert.equal(memoryService.getHistory("chat-1").length, 2);

    // Failing turn 2 -> 502 and history remains length 2
    shouldFail = true;
    const fail = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "chat-1",
        prompt: "Give another example.",
      }),
    });
    assert.equal(fail.status, 502);
    assert.equal(memoryService.getHistory("chat-1").length, 2);
  });
});

test("GET /api/conversations, GET /api/conversations/:id/messages (200/404/400), and 500 when DB is unavailable", async () => {
  const mockMemory = {
    async getHistory() {
      throw new Error("MongoDB connection lost");
    },
    async appendTurn() {},
    async clear() {},
    async listConversations() {
      return [
        {
          id: "chat-2",
          title: "React hooks",
          updatedAt: "2026-12-22T18:00:00.000Z",
        },
        {
          id: "chat-1",
          title: "JS closures",
          updatedAt: "2026-12-22T17:00:00.000Z",
        },
      ];
    },
    async getConversationMessages(id) {
      if (id === "chat-1") {
        return {
          conversationId: "chat-1",
          messages: [
            { role: "user", content: "Explain closures" },
            { role: "assistant", content: "A closure captures lexical scope." },
          ],
        };
      }
      return null;
    },
  };

  const aiService = {
    async generateReply() {
      return "Should not be called";
    },
  };

  const app = createApp({ memoryService: mockMemory, aiService });
  await withServer(app, async (baseUrl) => {
    const listRes = await fetch(`${baseUrl}/api/conversations`);
    assert.equal(listRes.status, 200);
    const list = await listRes.json();
    assert.equal(list.length, 2);
    assert.equal(list[0].id, "chat-2");

    const foundRes = await fetch(`${baseUrl}/api/conversations/chat-1/messages`);
    assert.equal(foundRes.status, 200);
    const found = await foundRes.json();
    assert.equal(found.messages.length, 2);

    const missingRes = await fetch(
      `${baseUrl}/api/conversations/unknown-chat/messages`
    );
    assert.equal(missingRes.status, 404);

    const badIdRes = await fetch(
      `${baseUrl}/api/conversations/bad%20id!/messages`
    );
    assert.equal(badIdRes.status, 400);

    // DB failure during chat -> controlled HTTP 500
    const dbErrRes = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "chat-1",
        prompt: "Follow up",
      }),
    });
    assert.equal(dbErrRes.status, 500);
  });
});
