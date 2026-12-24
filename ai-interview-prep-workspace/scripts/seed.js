import mongoose from "mongoose";
import { getEnvConfig } from "../src/config/env.js";
import { connectDB } from "../src/config/db.js";
import { InterviewProfile } from "../src/models/InterviewProfile.js";
import { PracticeSet } from "../src/models/PracticeSet.js";
import { AnswerReview } from "../src/models/AnswerReview.js";

const SEED_PROFILES = [
  {
    role: "Frontend Developer",
    experienceLevel: "Intermediate",
    topics: ["JavaScript", "React", "browser APIs"],
  },
  {
    role: "Backend Engineer",
    experienceLevel: "Advanced",
    topics: ["Node.js", "MongoDB", "Distributed Systems", "API Security"],
  },
];

async function seed() {
  const { mongoUri } = getEnvConfig();
  await connectDB(mongoUri);

  // Idempotent seed: insert only if a matching role + experienceLevel does not exist
  const createdOrExisting = [];
  for (const profileData of SEED_PROFILES) {
    const existing = await InterviewProfile.findOne({
      role: profileData.role,
      experienceLevel: profileData.experienceLevel,
    });

    if (existing) {
      createdOrExisting.push(existing);
    } else {
      const created = await InterviewProfile.create(profileData);
      createdOrExisting.push(created);
    }
  }

  const allProfiles = await InterviewProfile.find().sort({ createdAt: -1 }).lean();
  const practiceCount = await PracticeSet.countDocuments();
  const reviewCount = await AnswerReview.countDocuments();

  console.log(`Seed complete. Profiles in DB: ${allProfiles.length}`);
  console.log(
    allProfiles.map((p) => ({
      id: String(p._id),
      role: p.role,
      experienceLevel: p.experienceLevel,
      topics: p.topics,
    }))
  );
  console.log(`Existing PracticeSets: ${practiceCount}, AnswerReviews: ${reviewCount}`);

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
