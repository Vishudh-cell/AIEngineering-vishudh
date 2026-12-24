import mongoose from "mongoose";

export function isValidObjectId(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }
  const trimmed = value.trim();
  return (
    mongoose.Types.ObjectId.isValid(trimmed) &&
    String(new mongoose.Types.ObjectId(trimmed)) === trimmed
  );
}

export function validateRubricInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 3 || title.length > 150) {
    return {
      valid: false,
      error: "title must be between 3 and 150 characters.",
    };
  }

  const assignmentInstructions =
    typeof body.assignmentInstructions === "string"
      ? body.assignmentInstructions.trim()
      : "";
  if (
    assignmentInstructions.length < 5 ||
    assignmentInstructions.length > 5000
  ) {
    return {
      valid: false,
      error: "assignmentInstructions must be between 5 and 5000 characters.",
    };
  }

  if (!Array.isArray(body.criteria) || body.criteria.length === 0) {
    return {
      valid: false,
      error: "criteria must be a non-empty array of { name, description }.",
    };
  }

  const normalizedCriteria = [];
  for (const item of body.criteria) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return {
        valid: false,
        error: "Each criterion must be an object with name and description.",
      };
    }
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const description =
      typeof item.description === "string" ? item.description.trim() : "";
    if (name.length < 2 || name.length > 100) {
      return {
        valid: false,
        error: "Each criterion name must be between 2 and 100 characters.",
      };
    }
    if (description.length < 4 || description.length > 1000) {
      return {
        valid: false,
        error:
          "Each criterion description must be between 4 and 1000 characters.",
      };
    }
    normalizedCriteria.push({ name, description });
  }

  return {
    valid: true,
    data: {
      title,
      assignmentInstructions,
      criteria: normalizedCriteria,
    },
  };
}

export function validateSubmissionInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const rubricId =
    typeof body.rubricId === "string" ? body.rubricId.trim() : "";
  if (!isValidObjectId(rubricId)) {
    return { valid: false, error: "rubricId must be a valid MongoDB ID." };
  }

  const projectName =
    typeof body.projectName === "string" ? body.projectName.trim() : "";
  if (projectName.length < 2 || projectName.length > 150) {
    return {
      valid: false,
      error: "projectName must be between 2 and 150 characters.",
    };
  }

  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  if (summary.length < 5 || summary.length > 5000) {
    return {
      valid: false,
      error: "summary must be between 5 and 5000 characters.",
    };
  }

  let codeExcerpt = "";
  if (body.codeExcerpt !== undefined && body.codeExcerpt !== null) {
    if (typeof body.codeExcerpt !== "string") {
      return { valid: false, error: "codeExcerpt must be a string." };
    }
    codeExcerpt = body.codeExcerpt.trim();
    if (codeExcerpt.length > 20000) {
      return {
        valid: false,
        error: "codeExcerpt must be at most 20000 characters.",
      };
    }
  }

  return {
    valid: true,
    data: {
      rubricId,
      projectName,
      summary,
      codeExcerpt,
    },
  };
}

export function validateApproveInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const finalFeedback =
    typeof body.finalFeedback === "string" ? body.finalFeedback.trim() : "";
  if (!finalFeedback) {
    return { valid: false, error: "finalFeedback must be a non-empty string." };
  }
  if (finalFeedback.length > 20000) {
    return {
      valid: false,
      error: "finalFeedback must be at most 20000 characters.",
    };
  }

  return {
    valid: true,
    data: { finalFeedback },
  };
}
