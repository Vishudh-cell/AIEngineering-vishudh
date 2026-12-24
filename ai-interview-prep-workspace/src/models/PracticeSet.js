import mongoose from "mongoose";

const practiceSetSchema = new mongoose.Schema(
  {
    profileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewProfile",
      required: [true, "profileId is required."],
      index: true,
    },
    questionCount: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    questionsText: {
      type: String,
      required: [true, "questionsText is required."],
      trim: true,
      minlength: [1, "questionsText cannot be empty."],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const PracticeSet = mongoose.model("PracticeSet", practiceSetSchema);
