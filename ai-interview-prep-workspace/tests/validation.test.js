import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  isValidObjectId,
  validateGenerateInput,
  validateProfileInput,
  validateReviewInput,
} from "../src/utils/validation.js";

test("isValidObjectId accepts valid ObjectId and rejects malformed strings", () => {
  const validId = new mongoose.Types.ObjectId().toString();
  assert.equal(isValidObjectId(validId), true);
  assert.equal(isValidObjectId("not-an-id"), false);
  assert.equal(isValidObjectId("123456789012"), false);
  assert.equal(isValidObjectId(""), false);
});

test("validateProfileInput validates role, experienceLevel, and non-empty topics", () => {
  const valid = validateProfileInput({
    role: "  Frontend Developer ",
    experienceLevel: "Intermediate",
    topics: ["JavaScript", "React", "JavaScript", "browser APIs"],
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.data, {
    role: "Frontend Developer",
    experienceLevel: "Intermediate",
    topics: ["JavaScript", "React", "browser APIs"],
  });

  assert.equal(
    validateProfileInput({
      role: "A",
      experienceLevel: "Intermediate",
      topics: ["JS"],
    }).valid,
    false
  );
  assert.equal(
    validateProfileInput({
      role: "Frontend Developer",
      experienceLevel: "Expert",
      topics: ["JS"],
    }).valid,
    false
  );
  assert.equal(
    validateProfileInput({
      role: "Frontend Developer",
      experienceLevel: "Beginner",
      topics: [],
    }).valid,
    false
  );
});

test("validateGenerateInput enforces integer questionCount between 1 and 10", () => {
  const validId = new mongoose.Types.ObjectId().toString();

  assert.equal(
    validateGenerateInput({ profileId: validId, questionCount: 5 }).valid,
    true
  );
  assert.equal(
    validateGenerateInput({ profileId: validId, questionCount: 1 }).valid,
    true
  );
  assert.equal(
    validateGenerateInput({ profileId: validId, questionCount: 10 }).valid,
    true
  );

  assert.equal(
    validateGenerateInput({ profileId: validId, questionCount: 0 }).valid,
    false
  );
  assert.equal(
    validateGenerateInput({ profileId: validId, questionCount: 11 }).valid,
    false
  );
  assert.equal(
    validateGenerateInput({ profileId: validId, questionCount: 2.5 }).valid,
    false
  );
  assert.equal(
    validateGenerateInput({ profileId: "bad-id", questionCount: 5 }).valid,
    false
  );
});

test("validateReviewInput validates question, answer, and optional rubric", () => {
  const validId = new mongoose.Types.ObjectId().toString();

  const defaultRubric = validateReviewInput({
    profileId: validId,
    question: "Explain closures",
    answer: "A closure retains access to its lexical scope.",
  });
  assert.equal(defaultRubric.valid, true);
  assert.equal(defaultRubric.data.rubric, "conceptual");

  const codingRubric = validateReviewInput({
    profileId: validId,
    question: "Reverse a linked list",
    answer: "Iterate with prev and curr pointers.",
    rubric: "coding",
  });
  assert.equal(codingRubric.valid, true);
  assert.equal(codingRubric.data.rubric, "coding");

  assert.equal(
    validateReviewInput({
      profileId: validId,
      question: "   ",
      answer: "Some answer",
    }).valid,
    false
  );
  assert.equal(
    validateReviewInput({
      profileId: validId,
      question: "Explain closures",
      answer: "   ",
    }).valid,
    false
  );
  assert.equal(
    validateReviewInput({
      profileId: validId,
      question: "Explain closures",
      answer: "Some answer",
      rubric: "behavioral",
    }).valid,
    false
  );
});
