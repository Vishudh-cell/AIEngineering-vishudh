import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import StudyGoal from "../models/StudyGoal.js";

async function seedReactGoal() {
  await connectDB();

  const deadline = new Date();
  deadline.setUTCHours(0, 0, 0, 0);
  deadline.setUTCDate(deadline.getUTCDate() + 4);

  const existing = await StudyGoal.findOne({ subject: "React" });
  if (existing) {
    existing.topics = ["Hooks", "Routing", "Redux"];
    existing.deadline = deadline;
    existing.hoursPerDay = 1.5;
    existing.proficiency = "Beginner";
    await existing.save();
    console.log("Updated seeded React goal:", {
      id: String(existing._id),
      deadline: existing.deadline.toISOString(),
    });
  } else {
    const created = await StudyGoal.create({
      subject: "React",
      topics: ["Hooks", "Routing", "Redux"],
      deadline,
      hoursPerDay: 1.5,
      proficiency: "Beginner",
      status: "active",
    });
    console.log("Created seeded React goal:", {
      id: String(created._id),
      deadline: created.deadline.toISOString(),
    });
  }

  await mongoose.disconnect();
}

seedReactGoal().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
