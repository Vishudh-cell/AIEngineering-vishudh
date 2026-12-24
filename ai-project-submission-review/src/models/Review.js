import mongoose from "mongoose";

export const REVIEW_STATUSES = ["draft", "approved"];

const reviewSchema = new mongoose.Schema(
  {
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Submission",
      required: [true, "submissionId is required."],
      index: true,
    },
    draftFeedback: {
      type: String,
      required: [true, "draftFeedback is required."],
      trim: true,
      minlength: [1, "draftFeedback cannot be empty."],
    },
    finalFeedback: {
      type: String,
      default: null,
      trim: true,
      maxlength: [20000, "finalFeedback must be at most 20000 characters."],
    },
    status: {
      type: String,
      enum: REVIEW_STATUSES,
      default: "draft",
    },
    approvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const Review = mongoose.model("Review", reviewSchema);
