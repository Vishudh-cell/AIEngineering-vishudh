import mongoose from "mongoose";

export const RUBRIC_TYPES = ["conceptual", "coding"];

const answerReviewSchema = new mongoose.Schema(
  {
    profileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewProfile",
      required: [true, "profileId is required."],
      index: true,
    },
    question: {
      type: String,
      required: [true, "Question is required."],
      trim: true,
      minlength: [1, "Question cannot be empty."],
      maxlength: [4000, "Question is too long."],
    },
    answer: {
      type: String,
      required: [true, "Answer is required."],
      trim: true,
      minlength: [1, "Answer cannot be empty."],
      maxlength: [20000, "Answer is too long."],
    },
    rubric: {
      type: String,
      enum: RUBRIC_TYPES,
      default: "conceptual",
    },
    feedback: {
      type: String,
      required: [true, "Feedback is required."],
      trim: true,
      minlength: [1, "Feedback cannot be empty."],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const AnswerReview = mongoose.model("AnswerReview", answerReviewSchema);
