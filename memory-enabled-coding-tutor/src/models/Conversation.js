import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: [true, "Conversation ID is required."],
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Conversation title is required."],
      trim: true,
      maxlength: [100, "Title must be at most 100 characters."],
    },
  },
  {
    timestamps: true,
    _id: false,
  }
);

export const Conversation = mongoose.model("Conversation", conversationSchema);
