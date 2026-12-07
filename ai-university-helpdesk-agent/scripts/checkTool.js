import { getUniversityInformationTool } from "../src/tools/universityTool.js";

async function main() {
  console.log("1) Valid topic:");
  console.log(await getUniversityInformationTool.invoke({ topic: "attendance" }));

  console.log("\n2) Unknown topic:");
  console.log(await getUniversityInformationTool.invoke({ topic: "hostel wifi" }));

  console.log("\n3) Invalid argument type (expecting Zod validation error):");
  try {
    await getUniversityInformationTool.invoke({ topic: 123 });
  } catch (err) {
    console.log("Caught validation error:", err.message);
  }
}

main().catch((err) => {
  console.error("Tool check failed:", err);
  process.exitCode = 1;
});
