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

export function fetchProfiles() {
  return requestJson("/api/profiles");
}

export function createProfile(payload) {
  return requestJson("/api/profiles", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function generatePracticeSet(payload) {
  return requestJson("/api/practice/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitAnswerReview(payload) {
  return requestJson("/api/practice/review", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchProfileReviews(profileId) {
  return requestJson(`/api/profiles/${encodeURIComponent(profileId)}/reviews`);
}

export function fetchProfilePracticeSets(profileId) {
  return requestJson(`/api/profiles/${encodeURIComponent(profileId)}/practice-sets`);
}
