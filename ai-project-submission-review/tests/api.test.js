import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { Rubric } from "../src/models/Rubric.js";
import { Submission } from "../src/models/Submission.js";
import { Review } from "../src/models/Review.js";
import { AiProviderError } from "../src/services/aiService.js";

function withMockedModels(mocks, fn) {
  const originals = {
    rubricFindById: Rubric.findById,
    submissionFindById: Submission.findById,
    submissionFindByIdAndUpdate: Submission.findByIdAndUpdate,
    reviewCreate: Review.create,
    reviewFind: Review.find,
    reviewFindById: Review.findById,
  };

  if (mocks.rubricFindById) Rubric.findById = mocks.rubricFindById;
  if (mocks.submissionFindById) Submission.findById = mocks.submissionFindById;
  if (mocks.submissionFindByIdAndUpdate) {
    Submission.findByIdAndUpdate = mocks.submissionFindByIdAndUpdate;
  }
  if (mocks.reviewCreate) Review.create = mocks.reviewCreate;
  if (mocks.reviewFind) Review.find = mocks.reviewFind;
  if (mocks.reviewFindById) Review.findById = mocks.reviewFindById;

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      Rubric.findById = originals.rubricFindById;
      Submission.findById = originals.submissionFindById;
      Submission.findByIdAndUpdate = originals.submissionFindByIdAndUpdate;
      Review.create = originals.reviewCreate;
      Review.find = originals.reviewFind;
      Review.findById = originals.reviewFindById;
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

test("POST /api/submissions/:id/reviews returns 404 for missing submission without calling AI", async () => {
  let aiCalled = false;
  const aiService = {
    async generateDraftReview() {
      aiCalled = true;
      return "Draft";
    },
  };

  const missingId = new mongoose.Types.ObjectId().toString();
  await withMockedModels(
    {
      submissionFindById: () => ({ lean: async () => null }),
    },
    async () => {
      const app = createApp({ aiService });
      await withServer(app, async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/submissions/${missingId}/reviews`, {
          method: "POST",
        });
        assert.equal(res.status, 404);
      });
    }
  );

  assert.equal(aiCalled, false);
});

test("POST /api/submissions/:id/reviews returns 502 on AI failure and does not create a review", async () => {
  const submissionId = new mongoose.Types.ObjectId().toString();
  const rubricId = new mongoose.Types.ObjectId().toString();
  let reviewCreated = false;

  const aiService = {
    async generateDraftReview() {
      throw new AiProviderError("Model error");
    },
  };

  await withMockedModels(
    {
      submissionFindById: () => ({
        lean: async () => ({
          _id: submissionId,
          rubricId,
          projectName: "Demo",
          summary: "Summary",
          codeExcerpt: "",
        }),
      }),
      rubricFindById: () => ({
        lean: async () => ({
          _id: rubricId,
          title: "Rubric",
          assignmentInstructions: "Instructions",
          criteria: [{ name: "Validation", description: "Checks inputs." }],
        }),
      }),
      reviewCreate: async () => {
        reviewCreated = true;
        return {};
      },
    },
    async () => {
      const app = createApp({ aiService });
      await withServer(app, async (baseUrl) => {
        const res = await fetch(
          `${baseUrl}/api/submissions/${submissionId}/reviews`,
          { method: "POST" }
        );
        assert.equal(res.status, 502);
      });
    }
  );

  assert.equal(reviewCreated, false);
});

test("Draft generation, explicit approval, repeat approval 409, and bonus second draft without overwriting approved review", async () => {
  const submissionId = new mongoose.Types.ObjectId().toString();
  const rubricId = new mongoose.Types.ObjectId().toString();
  const reviewsStore = [];
  let submissionStatus = "pending";
  let draftCounter = 0;

  const aiService = {
    async generateDraftReview() {
      draftCounter += 1;
      return `Draft #${draftCounter}: Functionality observed; missing edge-case tests.`;
    },
  };

  await withMockedModels(
    {
      submissionFindById: () => ({
        lean: async () => ({
          _id: submissionId,
          rubricId,
          projectName: "Task Tracker",
          summary: "Implemented endpoints.",
          codeExcerpt: "app.post('/tasks', ...)",
          status: submissionStatus,
        }),
      }),
      rubricFindById: () => ({
        lean: async () => ({
          _id: rubricId,
          title: "REST API Rubric",
          assignmentInstructions: "Validate inputs.",
          criteria: [{ name: "Validation", description: "Checks inputs." }],
        }),
      }),
      reviewCreate: async (doc) => {
        const record = {
          _id: new mongoose.Types.ObjectId().toString(),
          ...doc,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        reviewsStore.unshift(record);
        return record;
      },
      reviewFind: () => ({
        sort: () => ({
          lean: async () => reviewsStore,
        }),
      }),
      reviewFindById: async (id) => {
        const found = reviewsStore.find((r) => r._id === id);
        if (!found) return null;
        return {
          ...found,
          async save() {
            Object.assign(found, {
              finalFeedback: this.finalFeedback,
              status: this.status,
              approvedAt: this.approvedAt,
            });
            return found;
          },
        };
      },
      submissionFindByIdAndUpdate: async (_id, update) => {
        submissionStatus = update.status;
        return { _id: submissionId, status: submissionStatus };
      },
    },
    async () => {
      const app = createApp({ aiService });
      await withServer(app, async (baseUrl) => {
        // 1. Generate first draft (not auto-approved)
        const gen1 = await fetch(
          `${baseUrl}/api/submissions/${submissionId}/reviews`,
          { method: "POST" }
        );
        assert.equal(gen1.status, 201);
        const draft1 = await gen1.json();
        assert.equal(draft1.status, "draft");
        assert.equal(draft1.finalFeedback, null);

        // 2. Approve with edited finalFeedback
        const approveRes = await fetch(
          `${baseUrl}/api/reviews/${draft1._id}/approve`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              finalFeedback: "Instructor-approved feedback",
            }),
          }
        );
        assert.equal(approveRes.status, 200);
        const approved = await approveRes.json();
        assert.equal(approved.status, "approved");
        assert.equal(approved.finalFeedback, "Instructor-approved feedback");
        assert.equal(submissionStatus, "reviewed");

        // 3. Repeat approval -> 409
        const repeatRes = await fetch(
          `${baseUrl}/api/reviews/${draft1._id}/approve`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ finalFeedback: "Another edit" }),
          }
        );
        assert.equal(repeatRes.status, 409);

        // 4. Bonus: generate a second draft for comparison without overwriting approved review
        const gen2 = await fetch(
          `${baseUrl}/api/submissions/${submissionId}/reviews`,
          { method: "POST" }
        );
        assert.equal(gen2.status, 201);

        const listRes = await fetch(
          `${baseUrl}/api/submissions/${submissionId}/reviews`
        );
        assert.equal(listRes.status, 200);
        const allReviews = await listRes.json();
        assert.equal(allReviews.length, 2);
        assert.equal(
          allReviews.find((r) => r._id === draft1._id)?.status,
          "approved"
        );
      });
    }
  );
});
