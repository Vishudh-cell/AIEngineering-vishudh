import { Rubric } from "../models/Rubric.js";
import { Submission } from "../models/Submission.js";
import { validateSubmissionInput } from "../utils/validation.js";

export async function createSubmission(req, res) {
  const validation = validateSubmissionInput(req.body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  const { rubricId, projectName, summary, codeExcerpt } = validation.data;

  let rubric;
  try {
    rubric = await Rubric.findById(rubricId).lean();
  } catch {
    return res
      .status(500)
      .json({ error: "Database error while verifying rubric." });
  }

  if (!rubric) {
    return res.status(404).json({ error: "Referenced rubric not found." });
  }

  try {
    const submission = await Submission.create({
      rubricId: rubric._id,
      projectName,
      summary,
      codeExcerpt,
      status: "pending",
    });
    return res.status(201).json(submission);
  } catch (err) {
    if (err?.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: "Failed to save submission." });
  }
}

export async function listSubmissions(_req, res) {
  try {
    const submissions = await Submission.find()
      .populate("rubricId", "title criteria assignmentInstructions")
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json(submissions);
  } catch {
    return res.status(500).json({ error: "Failed to load submissions." });
  }
}
