import test from "node:test";
import assert from "node:assert/strict";
import { Conversation } from "../src/models/Conversation.js";
import { Message } from "../src/models/Message.js";
import {
  createPersistentConversationMemory,
  deriveConversationTitle,
} from "../src/services/persistentConversationMemory.js";

test("deriveConversationTitle truncates first prompt to 100 characters", () => {
  const longPrompt = "A".repeat(140);
  const title = deriveConversationTitle(longPrompt);
  assert.equal(title.length, 100);
});

test("createPersistentConversationMemory upserts metadata with $setOnInsert and persists two messages", async () => {
  const origUpdateOne = Conversation.updateOne;
  const origInsertMany = Message.insertMany;
  const origFind = Message.find;

  const updateCalls = [];
  const insertedMessages = [];

  Conversation.updateOne = async (filter, update, options) => {
    updateCalls.push({ filter, update, options });
    return { acknowledged: true };
  };
  Message.insertMany = async (docs) => {
    insertedMessages.push(...docs);
    return docs;
  };
  Message.find = () => ({
    sort: (sortArg) => {
      assert.deepEqual(sortArg, { createdAt: 1, _id: 1 });
      return {
        select: () => ({
          lean: async () =>
            insertedMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      };
    },
  });

  try {
    const memory = createPersistentConversationMemory();
    await memory.appendTurn("chat-1", "First prompt", "First reply");
    await memory.appendTurn("chat-1", "Second prompt", "Second reply");

    assert.equal(updateCalls.length, 2);
    assert.equal(updateCalls[0].options.upsert, true);
    assert.equal(updateCalls[0].update.$setOnInsert.title, "First prompt");
    assert.equal(insertedMessages.length, 4);

    const history = await memory.getHistory("chat-1");
    assert.deepEqual(history, [
      { role: "user", content: "First prompt" },
      { role: "assistant", content: "First reply" },
      { role: "user", content: "Second prompt" },
      { role: "assistant", content: "Second reply" },
    ]);
  } finally {
    Conversation.updateOne = origUpdateOne;
    Message.insertMany = origInsertMany;
    Message.find = origFind;
  }
});

test("getConversationMessages returns null for unknown conversation ID", async () => {
  const origFindById = Conversation.findById;
  Conversation.findById = () => ({
    lean: async () => null,
  });

  try {
    const memory = createPersistentConversationMemory();
    const res = await memory.getConversationMessages("unknown-id");
    assert.equal(res, null);
  } finally {
    Conversation.findById = origFindById;
  }
});
