import mongoose from "mongoose";

/**
 * Connects to MongoDB using Mongoose.
 * @param {string} mongoUri
 */
export async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error("MONGODB_URI is required to connect to MongoDB.");
  }

  await mongoose.connect(mongoUri);
  return mongoose.connection;
}
