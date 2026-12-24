import { Rubric } from "../models/Rubric.js";
import { validateRubricInput } from "../utils/validation.js";

export async function createRubric(req, res) {
  const validation = validateRubricInput(req.body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  try {
    const rubric = await Rubric.create(validation.data);
    return res.status(201).json(rubric);
  } catch (err) {
    if (err?.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: "Failed to save rubric." });
  }
}

export async function listRubrics(_req, res) {
  try {
    const rubrics = await Rubric.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json(rubrics);
  } catch {
    return res.status(500).json({ error: "Failed to load rubrics." });
  }
}
