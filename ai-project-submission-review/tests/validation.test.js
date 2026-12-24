import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  isValidObjectId,
  validateApproveInput,
  validateRubricInput,
  validateSubmissionInput,
} from "../src/utils/validation.js";

test("isValidObjectId validates MongoDB ObjectIds strictly", () => {
  const id = new mongoose.Types.ObjectId().toString();
  assert.equal(isValidObjectId(id), true);
  assert.equal(isValidObjectId("invalid-id"), false);
  assert.equal(isValidObjectId("123456789012"), false);
});

test("validateRubricInput requires title, assignmentInstructions, and valid criteria", () => {
  const ok = validateRubricInput({
    title: "REST API Rubric",
    assignmentInstructions: "Build a validated Express API.",
    criteria: [
      { name: "Functionality", description: "Implements required endpoints." },
    ],
  });
  assert.equal(ok.valid, true);

  assert.equal(
    validateRubricInput({
      title: "AB",
      assignmentInstructions: "Valid instructions",
      criteria: [{ name: "Functionality", description: "Valid description" }],
    }).valid,
    false
  );
  assert.equal(
    validateRubricInput({
      title: "Valid Title",
      assignmentInstructions: "Valid instructions",
      criteria: [],
    }).valid,
    false
  );
});

test("validateSubmissionInput allows empty codeExcerpt but requires rubricId, projectName, summary", () => {
  const rubricId = new mongoose.Types.ObjectId().toString();
  const summaryOnly = validateSubmissionInput({
    rubricId,
    projectName: "Task API",
    summary: "Implemented POST and GET endpoints with validation.",
  });
  assert.equal(summaryOnly.valid, true);
  assert.equal(summaryOnly.data.codeExcerpt, "");

  assert.equal(
    validateSubmissionInput({
      rubricId: "bad-id",
      projectName: "Task API",
      summary: "Valid summary here.",
    }).valid,
    false
  );
  assert.equal(
    validateSubmissionInput({
      rubricId,
      projectName: "Task API",
      summary: "hi",
    }).valid,
    false
  );
});

test("validateApproveInput rejects blank finalFeedback", () => {
  assert.equal(
    validateApproveInput({ finalFeedback: "Instructor-approved feedback" }).valid,
    true
  );
  assert.equal(validateApproveInput({ finalFeedback: "   " }).valid, false);
});
