import mongoose from "mongoose";
import { getEnvConfig } from "../src/config/env.js";
import { connectDB } from "../src/config/db.js";
import { Rubric } from "../src/models/Rubric.js";
import { Submission } from "../src/models/Submission.js";

const MOCK_RUBRIC = {
  title: "REST API Mini-Project Rubric",
  assignmentInstructions:
    "Build an Express + Mongoose REST endpoint with input validation, proper HTTP status codes, and clean module separation.",
  criteria: [
    {
      name: "Functionality",
      description:
        "Implements the requested endpoint behavior and persists/returns accurate records.",
    },
    {
      name: "Validation",
      description:
        "Validates IDs, required fields, and bounds before database writes or external calls.",
    },
    {
      name: "Error Handling",
      description:
        "Returns appropriate 4xx/5xx status codes and avoids leaking raw stack traces.",
    },
    {
      name: "Code Organization",
      description:
        "Separates routes, controllers, validation helpers, and models cleanly.",
    },
  ],
};

async function seed() {
  const { mongoUri } = getEnvConfig();
  await connectDB(mongoUri);

  let rubric = await Rubric.findOne({ title: MOCK_RUBRIC.title });
  if (!rubric) {
    rubric = await Rubric.create(MOCK_RUBRIC);
  }

  let submission = await Submission.findOne({
    rubricId: rubric._id,
    projectName: "Synthetic Task Tracker API",
  });
  if (!submission) {
    submission = await Submission.create({
      rubricId: rubric._id,
      projectName: "Synthetic Task Tracker API",
      summary:
        "Implemented POST /api/tasks and GET /api/tasks with Express and Mongoose. Added title length checks and basic try/catch error responses.",
      codeExcerpt: `export async function createTask(req, res) {\n  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";\n  if (!title) return res.status(400).json({ error: "Title is required." });\n  try {\n    const task = await Task.create({ title });\n    return res.status(201).json(task);\n  } catch {\n    return res.status(500).json({ error: "Database error." });\n  }\n}`,
      status: "pending",
    });
  }

  console.log("Seed complete.");
  console.log("Rubric:", { id: String(rubric._id), title: rubric.title });
  console.log("Submission:", {
    id: String(submission._id),
    projectName: submission.projectName,
    status: submission.status,
  });

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
