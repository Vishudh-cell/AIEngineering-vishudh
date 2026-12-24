import { useState } from "react";
import { createSubmission } from "../api/client.js";

export default function SubmissionForm({
  rubrics,
  submissions,
  selectedSubmissionId,
  onSelectSubmission,
  onSubmissionCreated,
}) {
  const [rubricId, setRubricId] = useState(() => rubrics[0]?._id || "");
  const [projectName, setProjectName] = useState("");
  const [summary, setSummary] = useState("");
  const [codeExcerpt, setCodeExcerpt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const effectiveRubricId = rubricId || rubrics[0]?._id || "";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!effectiveRubricId) {
      setError("Create or select a rubric first.");
      return;
    }
    if (!projectName.trim() || !summary.trim()) {
      setError("Project name and submission summary are required.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSubmission({
        rubricId: effectiveRubricId,
        projectName: projectName.trim(),
        summary: summary.trim(),
        codeExcerpt: codeExcerpt.trim(),
      });
      setProjectName("");
      setSummary("");
      setCodeExcerpt("");
      setSuccess(`Created submission "${created.projectName}".`);
      onSubmissionCreated(created);
    } catch (err) {
      setError(err.message || "Failed to create submission.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid-two">
      <section className="card">
        <h2>Enter Synthetic Submission</h2>
        <p className="muted">
          Provide synthetic project summary and optional code excerpts for TA review.
        </p>

        <form onSubmit={handleSubmit} className="stack">
          <label className="field">
            <span>Rubric</span>
            <select
              value={effectiveRubricId}
              onChange={(e) => setRubricId(e.target.value)}
              disabled={submitting || rubrics.length === 0}
            >
              {rubrics.length === 0 ? (
                <option value="">No rubrics available</option>
              ) : (
                rubrics.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.title}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="field">
            <span>Project Name</span>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g., Synthetic Task Tracker API"
              disabled={submitting}
            />
          </label>

          <label className="field">
            <span>Submission Summary</span>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Summarize implemented endpoints, validation, and error handling..."
              disabled={submitting}
            />
          </label>

          <label className="field">
            <span>Selected Code Excerpt (Optional)</span>
            <textarea
              rows={6}
              value={codeExcerpt}
              onChange={(e) => setCodeExcerpt(e.target.value)}
              placeholder="Paste selected code excerpt (leave blank to test missing-evidence detection)..."
              disabled={submitting}
            />
          </label>

          {error && <div className="alert error">{error}</div>}
          {success && <div className="alert success">{success}</div>}

          <button
            type="submit"
            className="btn primary"
            disabled={submitting || rubrics.length === 0}
          >
            {submitting ? "Saving..." : "Create Submission"}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Submissions ({submissions.length})</h2>
        {submissions.length === 0 ? (
          <p className="empty-state">No submissions yet.</p>
        ) : (
          <ul className="item-list">
            {submissions.map((sub) => {
              const isSelected = sub._id === selectedSubmissionId;
              return (
                <li
                  key={sub._id}
                  className={`list-item ${isSelected ? "selected" : ""}`}
                >
                  <div>
                    <div className="row-gap">
                      <strong>{sub.projectName}</strong>
                      <span
                        className={`badge ${
                          sub.status === "reviewed" ? "approved" : "pending"
                        }`}
                      >
                        {sub.status}
                      </span>
                    </div>
                    <p className="muted">
                      Rubric: {sub.rubricId?.title || "Linked Rubric"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`btn ${isSelected ? "secondary" : "primary"}`}
                    onClick={() => onSelectSubmission(sub._id)}
                  >
                    {isSelected ? "Selected" : "Review"}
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
