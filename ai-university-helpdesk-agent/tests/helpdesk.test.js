import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { HELPDESK_SYSTEM_PROMPT } from "../src/agents/helpdeskAgent.js";
import { createApp } from "../src/app.js";
import { extractFinalAgentText } from "../src/clients/geminiClient.js";
import {
  AVAILABLE_TOPICS,
  lookupUniversityInformation,
} from "../src/data/universityInfo.js";
import { getUniversityInformationTool } from "../src/tools/universityTool.js";

describe("lookupUniversityInformation", () => {
  it("matches valid topics with case and whitespace normalization", () => {
    const result = lookupUniversityInformation("  ATTENDANCE  ");
    assert.deepEqual(result, {
      found: true,
      topic: "attendance",
      information: "Students must maintain a minimum attendance of 75%.",
    });
  });

  it("returns not-found result for unknown topics", () => {
    const result = lookupUniversityInformation("hostel wifi");
    assert.equal(result.found, false);
    assert.equal(result.topic, "hostel wifi");
    assert.match(result.message, /No university policy found/);
  });
});

describe("getUniversityInformationTool", () => {
  it("returns policy JSON for a valid topic", async () => {
    const raw = await getUniversityInformationTool.invoke({ topic: "fees" });
    const parsed = JSON.parse(raw);
    assert.equal(parsed.found, true);
    assert.equal(parsed.topic, "fees");
    assert.match(parsed.information, /December 5/);
  });

  it("returns not-found JSON for an unknown topic", async () => {
    const raw = await getUniversityInformationTool.invoke({
      topic: "hostel wifi",
    });
    const parsed = JSON.parse(raw);
    assert.equal(parsed.found, false);
  });

  it("rejects invalid argument types via Zod schema", async () => {
    await assert.rejects(
      () => getUniversityInformationTool.invoke({ topic: 123 }),
      /validation|string|expected/i
    );
    await assert.rejects(
      () => getUniversityInformationTool.invoke({ topic: "   " }),
      /empty|validation/i
    );
  });
});

describe("HELPDESK_SYSTEM_PROMPT", () => {
  it("lists topic names without embedding policy facts", () => {
    for (const topic of AVAILABLE_TOPICS) {
      assert.ok(HELPDESK_SYSTEM_PROMPT.includes(topic));
    }
    assert.doesNotMatch(HELPDESK_SYSTEM_PROMPT, /December 15/);
    assert.doesNotMatch(HELPDESK_SYSTEM_PROMPT, /75%/);
  });
});

describe("POST /helpdesk/chat", () => {
  let server;
  let baseUrl;
  let invokeCalls = [];
  let nextHandler;

  const mockAgent = {
    async invoke(input) {
      invokeCalls.push(input);
      return nextHandler(input);
    },
  };

  before(async () => {
    const app = createApp({ agent: mockAgent });
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("returns 200 with only the final assistant text", async () => {
    invokeCalls = [];
    const expectedAnswer =
      "The university requires at least 75% attendance. Your attendance of 70% is below the threshold. Contact academic administration for guidance.";

    nextHandler = async () => ({
      messages: [
        new HumanMessage("What happens if my attendance is 70%?"),
        new AIMessage({
          content: "",
          tool_calls: [
            {
              id: "call_1",
              name: "get_university_information",
              args: { topic: "attendance" },
            },
          ],
        }),
        new ToolMessage({
          content: JSON.stringify({
            found: true,
            topic: "attendance",
            information: "Students must maintain a minimum attendance of 75%.",
          }),
          tool_call_id: "call_1",
        }),
        new AIMessage(expectedAnswer),
      ],
    });

    const res = await fetch(`${baseUrl}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "What happens if my attendance is 70%?",
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { response: expectedAnswer });
    assert.equal(invokeCalls.length, 1);
  });

  it("returns 400 for missing, empty, or non-string prompt without invoking agent", async () => {
    invokeCalls = [];

    for (const prompt of [undefined, "", "   \n ", 42]) {
      const res = await fetch(`${baseUrl}/helpdesk/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.ok(body.error);
    }

    assert.equal(invokeCalls.length, 0);
  });

  it("returns 400 for malformed JSON", async () => {
    invokeCalls = [];

    const res = await fetch(`${baseUrl}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });

    assert.equal(res.status, 400);
    assert.equal(invokeCalls.length, 0);
  });

  it("returns 502 on upstream agent error or empty response", async () => {
    nextHandler = async () => {
      throw new Error("Gemini API error");
    };

    const errRes = await fetch(`${baseUrl}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "When must I pay fees?" }),
    });
    assert.equal(errRes.status, 502);

    nextHandler = async () => ({
      messages: [new AIMessage("  ")],
    });
    const emptyRes = await fetch(`${baseUrl}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "When must I pay fees?" }),
    });
    assert.equal(emptyRes.status, 502);
  });
});

describe("extractFinalAgentText", () => {
  it("handles array content parts", () => {
    const result = {
      messages: [
        new AIMessage({
          content: [
            { type: "text", text: "End-term exams begin December 15. " },
            { type: "text", text: "Fees are due December 5." },
          ],
        }),
      ],
    };
    assert.equal(
      extractFinalAgentText(result),
      "End-term exams begin December 15. Fees are due December 5."
    );
  });
});
