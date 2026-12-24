async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}

export function fetchRubrics() {
  return requestJson("/api/rubrics");
}

export function createRubric(payload) {
  return requestJson("/api/rubrics", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchSubmissions() {
  return requestJson("/api/submissions");
}

export function createSubmission(payload) {
  return requestJson("/api/submissions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function generateDraftReview(submissionId) {
  return requestJson(`/api/submissions/${encodeURIComponent(submissionId)}/reviews`, {
    method: "POST",
  });
}

export function fetchSubmissionReviews(submissionId) {
  return requestJson(`/api/submissions/${encodeURIComponent(submissionId)}/reviews`);
}

export function approveReview(reviewId, finalFeedback) {
  return requestJson(`/api/reviews/${encodeURIComponent(reviewId)}/approve`, {
    method: "PATCH",
    body: JSON.stringify({ finalFeedback }),
  });
}
