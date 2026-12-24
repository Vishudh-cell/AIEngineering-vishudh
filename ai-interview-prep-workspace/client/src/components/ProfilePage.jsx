import { useState } from "react";
import { createProfile } from "../api/client.js";

const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced"];

export default function ProfilePage({
  profiles,
  selectedProfileId,
  onSelectProfile,
  onProfileCreated,
  loadingProfiles,
}) {
  const [role, setRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("Intermediate");
  const [topicsInput, setTopicsInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const topics = topicsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    if (!role.trim()) {
      setError("Please enter a target role (e.g., Frontend Developer).");
      return;
    }
    if (topics.length === 0) {
      setError("Please enter at least one comma-separated topic.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createProfile({
        role: role.trim(),
        experienceLevel,
        topics,
      });
      setRole("");
      setTopicsInput("");
      setSuccess(`Created profile "${created.role}" (${created.experienceLevel}).`);
      onProfileCreated(created);
    } catch (err) {
      setError(err.message || "Failed to create profile.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid-two">
      <section className="card">
        <h2>Create Interview Profile</h2>
        <p className="muted">
          Save a role, experience level, and core topics to tailor practice questions and evaluations.
        </p>

        <form onSubmit={handleSubmit} className="stack">
          <label className="field">
            <span>Target Role</span>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g., Frontend Developer"
              disabled={submitting}
            />
          </label>

          <label className="field">
            <span>Experience Level</span>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              disabled={submitting}
            >
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Topics (comma-separated)</span>
            <input
              type="text"
              value={topicsInput}
              onChange={(e) => setTopicsInput(e.target.value)}
              placeholder="e.g., JavaScript, React, browser APIs"
              disabled={submitting}
            />
          </label>

          {error && <div className="alert error">{error}</div>}
          {success && <div className="alert success">{success}</div>}

          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? "Saving Profile..." : "Create Profile"}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Saved Profiles</h2>
        <p className="muted">
          Select an active profile for question generation and answer evaluation.
        </p>

        {loadingProfiles ? (
          <p className="muted">Loading profiles...</p>
        ) : profiles.length === 0 ? (
          <p className="empty-state">No profiles yet. Create your first profile on the left.</p>
        ) : (
          <ul className="profile-list">
            {profiles.map((profile) => {
              const isSelected = profile._id === selectedProfileId;
              return (
                <li
                  key={profile._id}
                  className={`profile-item ${isSelected ? "selected" : ""}`}
                >
                  <div className="profile-meta">
                    <div className="profile-title">
                      <strong>{profile.role}</strong>
                      <span className="badge">{profile.experienceLevel}</span>
                    </div>
                    <div className="topic-chips">
                      {profile.topics.map((topic) => (
                        <span key={topic} className="chip">
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn ${isSelected ? "secondary" : "primary"}`}
                    onClick={() => onSelectProfile(profile._id)}
                  >
                    {isSelected ? "Selected" : "Use Profile"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
