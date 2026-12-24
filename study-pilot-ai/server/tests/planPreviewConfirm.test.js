import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import mongoose from "mongoose";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { createPlansRouter } from "../routes/plans.js";
import { AiProviderError } from "../services/planner.service.js";

function withMockedModels(mocks, fn) {
  const originals = {
    goalFindById: StudyGoal.findById,
    planCreate: StudyPlan.create,
    planFindOne: StudyPlan.findOne,
  };

  if (mocks.goalFindById) StudyGoal.findById = mocks.goalFindById;
  if (mocks.planCreate) StudyPlan.create = mocks.planCreate;
  if (mocks.planFindOne) StudyPlan.findOne = mocks.planFindOne;

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      StudyGoal.findById = originals.goalFindById;
      StudyPlan.create = originals.planCreate;
      StudyPlan.findOne = originals.planFindOne;
    });
}

async function withTestApp({ generateStudyPlanFn }, fn) {
  const app = express();
  app.use(express.json());
  app.use("/api/plans", createPlansRouter({ generateStudyPlanFn }));

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function makeGoal({ daysFromToday, hoursPerDay = 1.5, updatedAt = new Date("2026-12-24T10:00:00.000Z") }) {
  const deadline = new Date();
  deadline.setUTCHours(0, 0, 0, 0);
  deadline.setUTCDate(deadline.getUTCDate() + daysFromToday);

  return {
    _id: new mongoose.Types.ObjectId(),
    subject: "React",
    topics: ["Hooks", "Routing", "Redux"],
    deadline,
    hoursPerDay,
    proficiency: "Beginner",
    updatedAt,
  };
}

test("Preview and regenerate do not create StudyPlan documents, and confirm saves once without calling Gemini", async () => {
  const goal = makeGoal({ daysFromToday: 4, hoursPerDay: 1.5 });
  const savedPlans = [];
  let modelCalls = 0;

  await withMockedModels(
    {
      goalFindById: async (id) => (String(id) === String(goal._id) ? goal : null),
      planFindOne: ({ previewId }) => ({
        lean: async () => savedPlans.find((p) => p.previewId === previewId) || null,
      }),
      planCreate: async (doc) => {
        const created = { _id: new mongoose.Types.ObjectId(), ...doc };
        savedPlans.push(created);
        return created;
      },
    },
    async () => {
      await withTestApp(
        {
          generateStudyPlanFn: async (loadedGoal, days) => {
            modelCalls += 1;
            assert.equal(loadedGoal.subject, "React");
            assert.equal(days, 5);
            return `Day 1: Hooks (1.5h) [call ${modelCalls}]`;
          },
        },
        async (baseUrl) => {
          // 1. Preview
          const p1 = await fetch(`${baseUrl}/api/plans/preview`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ goalId: String(goal._id) }),
          });
          assert.equal(p1.status, 200);
          const preview1 = await p1.json();
          assert.equal(preview1.days, 5);
          assert.equal(preview1.availableHours, 7.5);
          assert.equal(preview1.goalVersion, goal.updatedAt.toISOString());
          assert.equal(savedPlans.length, 0);

          // 2. Regenerate preview -> still 0 DB plans
          const p2 = await fetch(`${baseUrl}/api/plans/preview`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ goalId: String(goal._id) }),
          });
          assert.equal(p2.status, 200);
          const preview2 = await p2.json();
          assert.equal(savedPlans.length, 0);
          assert.equal(modelCalls, 2);

          // 3. Confirm preview -> saves 1 plan without invoking model again
          const confirmRes = await fetch(`${baseUrl}/api/plans/confirm`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              goalId: preview2.goalId,
              goalVersion: preview2.goalVersion,
              previewId: preview2.previewId,
              generatedPlan: "Day 1: Student-edited Hooks & Routing",
            }),
          });
          assert.equal(confirmRes.status, 201);
          const saved = await confirmRes.json();
          assert.equal(saved.source, "ai");
          assert.equal(String(saved.goalId), String(goal._id));
          assert.equal(saved.generatedPlan, "Day 1: Student-edited Hooks & Routing");
          assert.equal(savedPlans.length, 1);
          assert.equal(modelCalls, 2);

          // 4. Bonus: duplicate confirm with same previewId -> 409
          const dupRes = await fetch(`${baseUrl}/api/plans/confirm`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              goalId: preview2.goalId,
              goalVersion: preview2.goalVersion,
              previewId: preview2.previewId,
              generatedPlan: "Day 1: Duplicate",
            }),
          });
          assert.equal(dupRes.status, 409);
        }
      );
    }
  );
});

test("Confirm returns 409 when goal updatedAt changed after preview", async () => {
  const goal = makeGoal({
    daysFromToday: 4,
    updatedAt: new Date("2026-12-24T12:00:00.000Z"),
  });

  await withMockedModels(
    {
      goalFindById: async () => goal,
    },
    async () => {
      await withTestApp(
        {
          generateStudyPlanFn: async () => "Unused",
        },
        async (baseUrl) => {
          const res = await fetch(`${baseUrl}/api/plans/confirm`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              goalId: String(goal._id),
              goalVersion: "2026-12-24T10:00:00.000Z", // stale version
              generatedPlan: "Day 1: Hooks",
            }),
          });
          assert.equal(res.status, 409);
        }
      );
    }
  );
});

test("Invalid ID (400), unknown ID (404), past/over-30-day deadline (400), and empty model answer (502)", async () => {
  const pastGoal = makeGoal({ daysFromToday: -1 });
  const farGoal = makeGoal({ daysFromToday: 31 });
  const validGoal = makeGoal({ daysFromToday: 0 });
  const missingId = new mongoose.Types.ObjectId().toString();
  let modelCalls = 0;
  let planSaved = false;

  await withMockedModels(
    {
      goalFindById: async (id) => {
        if (String(id) === String(pastGoal._id)) return pastGoal;
        if (String(id) === String(farGoal._id)) return farGoal;
        if (String(id) === String(validGoal._id)) return validGoal;
        return null;
      },
      planCreate: async () => {
        planSaved = true;
        return {};
      },
    },
    async () => {
      await withTestApp(
        {
          generateStudyPlanFn: async () => {
            modelCalls += 1;
            throw new AiProviderError("AI returned an empty study plan");
          },
        },
        async (baseUrl) => {
          // Invalid ID -> 400
          const badId = await fetch(`${baseUrl}/api/plans/preview`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ goalId: "not-a-mongo-id" }),
          });
          assert.equal(badId.status, 400);

          // Unknown ID -> 404
          const unknown = await fetch(`${baseUrl}/api/plans/preview`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ goalId: missingId }),
          });
          assert.equal(unknown.status, 404);

          // Past deadline -> 400 without calling model
          const past = await fetch(`${baseUrl}/api/plans/preview`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ goalId: String(pastGoal._id) }),
          });
          assert.equal(past.status, 400);

          // Over 30 days -> 400 without calling model
          const far = await fetch(`${baseUrl}/api/plans/preview`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ goalId: String(farGoal._id) }),
          });
          assert.equal(far.status, 400);
          assert.equal(modelCalls, 0);

          // Empty model answer on valid goal -> 502 and no saved plan
          const emptyModel = await fetch(`${baseUrl}/api/plans/preview`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ goalId: String(validGoal._id) }),
          });
          assert.equal(emptyModel.status, 502);
          assert.equal(modelCalls, 1);
          assert.equal(planSaved, false);
        }
      );
    }
  );
});
