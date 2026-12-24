import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { InterviewProfile } from "../src/models/InterviewProfile.js";
import { PracticeSet } from "../src/models/PracticeSet.js";
import { AnswerReview } from "../src/models/AnswerReview.js";
import { AiProviderError } from "../src/services/aiService.js";

function withMockedModels(mocks, fn) {
  const originals = {
    profileCreate: InterviewProfile.create,
    profileFind: InterviewProfile.find,
    profileFindById: InterviewProfile.findById,
    practiceCreate: PracticeSet.create,
    reviewCreate: AnswerReview.create,
    reviewFind: AnswerReview.find,
  };

  if (mocks.profileCreate) InterviewProfile.create = mocks.profileCreate;
  if (mocks.profileFind) InterviewProfile.find = mocks.profileFind;
  if (mocks.profileFindById) InterviewProfile.findById = mocks.profileFindById;
  if (mocks.practiceCreate) PracticeSet.create = mocks.practiceCreate;
  if (mocks.reviewCreate) AnswerReview.create = mocks.reviewCreate;
  if (mocks.reviewFind) AnswerReview.find = mocks.reviewFind;

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      InterviewProfile.create = originals.profileCreate;
      InterviewProfile.find = originals.profileFind;
      InterviewProfile.findById = originals.profileFindById;
      PracticeSet.create = originals.practiceCreate;
      AnswerReview.create = originals.reviewCreate;
      AnswerReview.find = originals.reviewFind;
    });
}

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

test("POST /api/practice/generate returns 400/404 without calling AI model", async () => {
  let aiCalled = false;
  const aiService = {
    async generatePracticeQuestions() {
      aiCalled = true;
      return "1. Question";
    },
    async evaluateCandidateAnswer() {
      aiCalled = true;
      return "Feedback";
    },
  };

  const validMissingId = new mongoose.Types.ObjectId().toString();
  await withMockedModels(
    {
      profileFindById: () => ({
        lean: async () => null,
      }),
    },
    async () => {
      const app = createApp({ aiService });
      await withServer(app, async (baseUrl) => {
        const badCountRes = await fetch(`${baseUrl}/api/practice/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileId: validMissingId, questionCount: 15 }),
        });
        assert.equal(badCountRes.status, 400);

        const missingProfileRes = await fetch(`${baseUrl}/api/practice/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileId: validMissingId, questionCount: 5 }),
        });
        assert.equal(missingProfileRes.status, 404);
      });
    }
  );

  assert.equal(aiCalled, false);
});

test("POST /api/practice/generate returns 502 on AI failure and does not persist PracticeSet", async () => {
  const profileId = new mongoose.Types.ObjectId().toString();
  let practiceSaved = false;

  const aiService = {
    async generatePracticeQuestions() {
      throw new AiProviderError("Upstream Gemini failure");
    },
    async evaluateCandidateAnswer() {
      return "";
    },
  };

  await withMockedModels(
    {
      profileFindById: () => ({
        lean: async () => ({
          _id: profileId,
          role: "Frontend Developer",
          experienceLevel: "Intermediate",
          topics: ["JavaScript", "React"],
        }),
      }),
      practiceCreate: async () => {
        practiceSaved = true;
        return {};
      },
    },
    async () => {
      const app = createApp({ aiService });
      await withServer(app, async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/practice/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileId, questionCount: 5 }),
        });
        assert.equal(res.status, 502);
      });
    }
  );

  assert.equal(practiceSaved, false);
});

test("POST /api/practice/review persists AnswerReview on valid AI output and GET /api/profiles/:id/reviews returns it", async () => {
  const profileId = new mongoose.Types.ObjectId().toString();
  const savedReviews = [];

  const aiService = {
    async generatePracticeQuestions() {
      return "1. Explain closures in JavaScript.";
    },
    async evaluateCandidateAnswer({ rubric }) {
      return `Correctness: Correct (${rubric} rubric).\nMissing Concepts: None.\nReasoning Quality: Clear.\nOne Concrete Improvement: Mention memory retention.`;
    },
  };

  await withMockedModels(
    {
      profileFindById: () => ({
        lean: async () => ({
          _id: profileId,
          role: "Frontend Developer",
          experienceLevel: "Intermediate",
          topics: ["JavaScript"],
        }),
      }),
      reviewCreate: async (doc) => {
        const record = {
          _id: new mongoose.Types.ObjectId().toString(),
          ...doc,
          createdAt: new Date().toISOString(),
        };
        savedReviews.push(record);
        return record;
      },
      reviewFind: () => ({
        sort: () => ({
          lean: async () => savedReviews,
        }),
      }),
    },
    async () => {
      const app = createApp({ aiService });
      await withServer(app, async (baseUrl) => {
        const reviewRes = await fetch(`${baseUrl}/api/practice/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profileId,
            question: "Explain closures",
            answer: "A closure bundles a function with its lexical environment.",
            rubric: "conceptual",
          }),
        });
        assert.equal(reviewRes.status, 201);
        const created = await reviewRes.json();
        assert.equal(created.profileId, profileId);
        assert.match(created.feedback, /Correctness/);

        const listRes = await fetch(
          `${baseUrl}/api/profiles/${profileId}/reviews`
        );
        assert.equal(listRes.status, 200);
        const list = await listRes.json();
        assert.equal(list.length, 1);
        assert.equal(list[0].question, "Explain closures");
      });
    }
  );
});
