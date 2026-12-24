import mongoose from "mongoose";

export const MESSAGE_ROLES = ["user", "assistant"];

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: String,
      required: [true, "conversationId is required."],
      ref: "Conversation",
      trim: true,
    },
    role: {
      type: String,
      required: [true, "role is required."],
      enum: MESSAGE_ROLES,
    },
    content: {
      type: String,
      required: [true, "content is required."],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for deterministic chronological retrieval
messageSchema.index({ conversationId: 1, createdAt: 1, _id: 1 });

export const Message = mongoose.model("Message", messageSchema);
