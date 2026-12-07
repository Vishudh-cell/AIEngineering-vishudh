export const universityInformation = [
  {
    topic: "attendance",
    information: "Students must maintain a minimum attendance of 75%.",
  },
  {
    topic: "examination",
    information: "End-term examinations begin on December 15.",
  },
  {
    topic: "fees",
    information: "The semester fee payment deadline is December 5.",
  },
  {
    topic: "library",
    information: "The library is open from 8 AM to 10 PM.",
  },
  {
    topic: "assignments",
    information: "Late submissions carry a penalty of 10% per day.",
  },
  {
    topic: "scholarship",
    information:
      "Students with a CGPA above 9 are eligible to apply for a merit scholarship.",
  },
];

export const AVAILABLE_TOPICS = universityInformation.map((entry) => entry.topic);

/**
 * Looks up a university policy by topic (case-insensitive, trimmed).
 */
export function lookupUniversityInformation(rawTopic) {
  if (typeof rawTopic !== "string") {
    return {
      found: false,
      topic: "",
      message: "Topic must be a non-empty string.",
    };
  }

  const normalizedTopic = rawTopic.trim().toLowerCase();
  if (!normalizedTopic) {
    return {
      found: false,
      topic: "",
      message: "Topic must be a non-empty string.",
    };
  }

  const match = universityInformation.find(
    (entry) => entry.topic.toLowerCase() === normalizedTopic
  );

  if (!match) {
    return {
      found: false,
      topic: normalizedTopic,
      message: `No university policy found for topic '${normalizedTopic}'.`,
    };
  }

  return {
    found: true,
    topic: match.topic,
    information: match.information,
  };
}
