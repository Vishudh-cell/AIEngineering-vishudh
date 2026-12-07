import { tool } from "langchain";
import { z } from "zod";
import {
  AVAILABLE_TOPICS,
  lookupUniversityInformation,
} from "../data/universityInfo.js";

export const getUniversityInformationTool = tool(
  async ({ topic }) => {
    const result = lookupUniversityInformation(topic);
    console.log(
      `[Tool: get_university_information] Requested topic="${topic}" -> ${
        result.found ? "FOUND" : "NOT_FOUND"
      }`
    );
    return JSON.stringify(result);
  },
  {
    name: "get_university_information",
    description: `Retrieve official internal university policy information for a single topic. Known topics include: ${AVAILABLE_TOPICS.join(
      ", "
    )}. Call this tool once per relevant topic before answering.`,
    schema: z.object({
      topic: z
        .string()
        .trim()
        .min(1, "Topic cannot be empty.")
        .describe(
          `The university policy topic to look up (for example: ${AVAILABLE_TOPICS.join(
            ", "
          )}, or another topic keyword requested by the student).`
        ),
    }),
  }
);
