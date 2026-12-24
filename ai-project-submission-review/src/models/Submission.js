import mongoose from "mongoose";

export const SUBMISSION_STATUSES = ["pending", "reviewed"];

const submissionSchema = new mongoose.Schema(
  {
    rubricId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Rubric",
      required: [true, "rubricId is required."],
      index: true,
    },
    projectName: {
      type: String,
      required: [true, "projectName is required."],
      trim: true,
      minlength: [2, "projectName must be at least 2 characters."],
      maxlength: [150, "projectName must be at most 150 characters."],
    },
    summary: {
      type: String,
      required: [true, "summary is required."],
      trim: true,
      minlength: [5, "summary must be at least 5 characters."],
      maxlength: [5000, "summary must be at most 5000 characters."],
    },
    codeExcerpt: {
      type: String,
      default: "",
      trim: true,
      maxlength: [20000, "codeExcerpt must be at most 20000 characters."],
    },
    status: {
      type: String,
      enum: SUBMISSION_STATUSES,
      default: "pending",
    },
  },
  { timestamps: true }
);

export const Submission = mongoose.model("Submission", submissionSchema);
