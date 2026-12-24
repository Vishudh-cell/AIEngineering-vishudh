import mongoose from "mongoose";

export const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced"];

const interviewProfileSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      required: [true, "Role is required."],
      trim: true,
      minlength: [2, "Role must be at least 2 characters."],
      maxlength: [120, "Role must be at most 120 characters."],
    },
    experienceLevel: {
      type: String,
      required: [true, "Experience level is required."],
      enum: {
        values: EXPERIENCE_LEVELS,
        message: "Experience level must be Beginner, Intermediate, or Advanced.",
      },
    },
    topics: {
      type: [String],
      required: [true, "At least one topic is required."],
      validate: {
        validator(value) {
          return (
            Array.isArray(value) &&
            value.length > 0 &&
            value.every((t) => typeof t === "string" && t.trim().length > 0)
          );
        },
        message: "Topics must be a non-empty array of non-empty strings.",
      },
    },
  },
  {
    timestamps: true,
  }
);

export const InterviewProfile = mongoose.model(
  "InterviewProfile",
  interviewProfileSchema
);
