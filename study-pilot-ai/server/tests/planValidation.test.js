import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  calculateAvailableHours,
  calculateInclusiveUtcDays,
  isValidObjectId,
  MAX_PLAN_CHARS,
  validateConfirmInput,
  validatePreviewInput,
} from "../utils/planValidation.js";

test("calculateInclusiveUtcDays computes 5 inclusive days for 4 days after today", () => {
  const ref = new Date("2026-12-24T22:10:00.000Z");
  const deadline = new Date("2026-12-28T05:00:00.000Z");

  const result = calculateInclusiveUtcDays(deadline, ref);
  assert.equal(result.valid, true);
  assert.equal(result.days, 5);
  assert.equal(calculateAvailableHours(result.days, 1.5), 7.5);
});

test("calculateInclusiveUtcDays returns 1-day plan when deadline is today", () => {
  const ref = new Date("2026-12-24T23:59:59.000Z");
  const deadline = new Date("2026-12-24T00:00:00.000Z");

  const result = calculateInclusiveUtcDays(deadline, ref);
  assert.equal(result.valid, true);
  assert.equal(result.days, 1);
  assert.equal(calculateAvailableHours(result.days, 1.5), 1.5);
});

test("calculateInclusiveUtcDays rejects past deadlines and plans over 30 days", () => {
  const ref = new Date("2026-12-24T12:00:00.000Z");

  const yesterday = new Date("2026-12-23T12:00:00.000Z");
  assert.equal(calculateInclusiveUtcDays(yesterday, ref).valid, false);

  const day31 = new Date("2027-01-23T12:00:00.000Z"); // 30 days after -> 31 inclusive days
  assert.equal(calculateInclusiveUtcDays(day31, ref).valid, false);

  const day30 = new Date("2027-01-22T12:00:00.000Z"); // 29 days after -> 30 inclusive days
  assert.equal(calculateInclusiveUtcDays(day30, ref).valid, true);
  assert.equal(calculateInclusiveUtcDays(day30, ref).days, 30);
});

test("validatePreviewInput and validateConfirmInput enforce ObjectId, version, and 50,000-char limit", () => {
  const validId = new mongoose.Types.ObjectId().toString();
  assert.equal(isValidObjectId(validId), true);
  assert.equal(validatePreviewInput({ goalId: "bad-id" }).valid, false);
  assert.equal(validatePreviewInput({ goalId: validId }).valid, true);

  assert.equal(
    validateConfirmInput({
      goalId: validId,
      goalVersion: "2026-12-24T00:00:00.000Z",
      generatedPlan: "   ",
    }).valid,
    false
  );

  assert.equal(
    validateConfirmInput({
      goalId: validId,
      goalVersion: "2026-12-24T00:00:00.000Z",
      generatedPlan: "x".repeat(MAX_PLAN_CHARS + 1),
    }).valid,
    false
  );

  const ok = validateConfirmInput({
    goalId: validId,
    goalVersion: "2026-12-24T00:00:00.000Z",
    generatedPlan: "Day 1: Hooks",
    previewId: "prev-123",
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.data.previewId, "prev-123");
});
