import mongoose from "mongoose";

const criterionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Criterion name is required."],
      trim: true,
      minlength: [2, "Criterion name must be at least 2 characters."],
      maxlength: [100, "Criterion name must be at most 100 characters."],
    },
    description: {
      type: String,
      required: [true, "Criterion description is required."],
      trim: true,
      minlength: [4, "Criterion description must be at least 4 characters."],
      maxlength: [1000, "Criterion description must be at most 1000 characters."],
    },
  },
  { _id: false }
);

const rubricSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Rubric title is required."],
      trim: true,
      minlength: [3, "Rubric title must be at least 3 characters."],
      maxlength: [150, "Rubric title must be at most 150 characters."],
    },
    criteria: {
      type: [criterionSchema],
      required: [true, "At least one criterion is required."],
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length > 0;
        },
        message: "Rubric must contain at least one criterion.",
      },
    },
    assignmentInstructions: {
      type: String,
      required: [true, "Assignment instructions are required."],
      trim: true,
      minlength: [5, "Assignment instructions must be at least 5 characters."],
      maxlength: [5000, "Assignment instructions must be at most 5000 characters."],
    },
  },
  { timestamps: true }
);

export const Rubric = mongoose.model("Rubric", rubricSchema);
