import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { buildCareerPrompt } from "../src/agents/careerAgent.js";
import { createApp } from "../src/app.js";
import { extractFinalAgentText } from "../src/clients/aiClients.js";

describe("extractFinalAgentText", () => {
  it("extracts only the final AIMessage text, ignoring tool messages", () => {
    const result = {
      messages: [
        new HumanMessage("Analyze my profile"),
        new AIMessage({
          content: "",
          tool_calls: [
            { id: "call_1", name: "tavily_search", args: { query: "Backend Developer India" } },
          ],
        }),
        new ToolMessage({
          content: JSON.stringify({ results: [{ url: "https://example.com/jobs" }] }),
          tool_call_id: "call_1",
        }),
        new AIMessage("Final career roadmap grounded in https://example.com/jobs"),
      ],
    };

    assert.equal(
      extractFinalAgentText(result),
      "Final career roadmap grounded in https://example.com/jobs"
    );
  });

  it("extracts array content parts from the final AIMessage", () => {
    const result = {
      messages: [
        new HumanMessage("Analyze"),
        new AIMessage({
          content: [
            { type: "text", text: "Market Requirements:\n" },
            { type: "text", text: "- Node.js, SQL, Docker" },
          ],
        }),
      ],
    };

    assert.equal(
      extractFinalAgentText(result),
      "Market Requirements:\n- Node.js, SQL, Docker"
    );
  });
});

describe("buildCareerPrompt", () => {
  it("marks empty currentSkills as a beginner profile", () => {
    const prompt = buildCareerPrompt({
      targetRole: "AI Engineer",
      currentSkills: [],
      experienceLevel: "Fresher",
      location: "India",
    });

    assert.match(prompt, /None listed \(treat as a complete beginner/i);
    assert.match(prompt, /4-week learning roadmap/);
  });

  it("adapts roadmap duration when weeksAvailable is provided", () => {
    const prompt = buildCareerPrompt({
      targetRole: "Frontend Developer",
      currentSkills: ["React"],
      experienceLevel: "Junior",
      location: "Germany",
      weeksAvailable: 6,
    });

    assert.match(prompt, /6-week learning roadmap \(adapted to 6 weeks available\)/);
  });
});

describe("POST /career/analyze", () => {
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

  it("returns 200 with only the final agent text inside response", async () => {
    invokeCalls = [];
    const finalReport = [
      "1. Current Market Requirements: Node.js, Express, PostgreSQL, Docker.",
      "2. Existing Strengths: JavaScript, Node.js, Express, MongoDB.",
      "3. Skill Gaps & Priorities: SQL/PostgreSQL, Docker, Testing.",
      "4. Learning Roadmap: Week 1 SQL, Week 2 Testing, Week 3 Docker, Week 4 Deployment.",
      "5. Project Recommendations: Build a containerized REST API with PostgreSQL.",
      "6. Source URLs: https://example.com/backend-india",
    ].join("\n");

    nextHandler = async () => ({
      messages: [
        new HumanMessage("prompt"),
        new AIMessage({ content: "", tool_calls: [{ id: "1", name: "tavily_search", args: {} }] }),
        new ToolMessage({ content: "search results", tool_call_id: "1" }),
        new AIMessage(finalReport),
      ],
    });

    const res = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Backend Developer",
        currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
        experienceLevel: "Fresher",
        location: "India",
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { response: finalReport });
    assert.equal(invokeCalls.length, 1);
  });

  it("allows an empty currentSkills array and optional weeksAvailable", async () => {
    invokeCalls = [];
    nextHandler = async () => ({
      messages: [new AIMessage("Beginner 8-week AI Engineer plan")],
    });

    const res = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "AI Engineer",
        currentSkills: [],
        experienceLevel: "Fresher",
        location: "United States",
        weeksAvailable: 8,
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.response, "Beginner 8-week AI Engineer plan");
    assert.equal(invokeCalls.length, 1);
    assert.match(invokeCalls[0].messages[0].content, /8-week learning roadmap/);
  });

  it("returns 400 when targetRole is missing or whitespace-only", async () => {
    invokeCalls = [];

    for (const targetRole of [undefined, "", "   "]) {
      const res = await fetch(`${baseUrl}/career/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole,
          currentSkills: ["React"],
          experienceLevel: "Fresher",
          location: "India",
        }),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.ok(body.error);
    }

    assert.equal(invokeCalls.length, 0);
  });

  it("returns 400 when currentSkills is not an array of non-empty strings", async () => {
    invokeCalls = [];

    for (const currentSkills of ["JavaScript", [123], [""], ["React", "  "]]) {
      const res = await fetch(`${baseUrl}/career/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: "Frontend Developer",
          currentSkills,
          experienceLevel: "Fresher",
          location: "India",
        }),
      });
      assert.equal(res.status, 400);
    }

    assert.equal(invokeCalls.length, 0);
  });

  it("returns 400 for invalid weeksAvailable", async () => {
    invokeCalls = [];

    for (const weeksAvailable of [0, -2, 2.5, "4", 100]) {
      const res = await fetch(`${baseUrl}/career/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: "Frontend Developer",
          currentSkills: ["React"],
          experienceLevel: "Fresher",
          location: "India",
          weeksAvailable,
        }),
      });
      assert.equal(res.status, 400);
    }

    assert.equal(invokeCalls.length, 0);
  });

  it("returns 400 for malformed JSON", async () => {
    invokeCalls = [];

    const res = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });

    assert.equal(res.status, 400);
    assert.equal(invokeCalls.length, 0);
  });

  it("returns 502 when agent fails or returns empty text", async () => {
    nextHandler = async () => {
      throw new Error("Tavily network timeout");
    };

    const errRes = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Backend Developer",
        currentSkills: ["Node.js"],
        experienceLevel: "Fresher",
        location: "India",
      }),
    });
    assert.equal(errRes.status, 502);

    nextHandler = async () => ({ messages: [new AIMessage("   ")] });
    const emptyRes = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Backend Developer",
        currentSkills: ["Node.js"],
        experienceLevel: "Fresher",
        location: "India",
      }),
    });
    assert.equal(emptyRes.status, 502);
  });
});
