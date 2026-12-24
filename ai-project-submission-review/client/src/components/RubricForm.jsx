import { useState } from "react";
import { createRubric } from "../api/client.js";

const DEFAULT_CRITERIA = [
  { name: "Functionality", description: "Meets core endpoint and behavior requirements." },
  { name: "Validation", description: "Validates IDs and request payloads before writes." },
  { name: "Error Handling", description: "Returns proper 4xx/5xx codes without raw errors." },
  { name: "Code Organization", description: "Separates routes, controllers, models, and prompts." },
];

export default function RubricForm({ rubrics, onRubricCreated }) {
  const [title, setTitle] = useState("");
  const [assignmentInstructions, setAssignmentInstructions] = useState("");
  const [criteria, setCriteria] = useState(DEFAULT_CRITERIA);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateCriterion(index, field, value) {
    setCriteria((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  function addCriterion() {
    setCriteria((prev) => [...prev, { name: "", description: "" }]);
  }

  function removeCriterion(index) {
    setCriteria((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!title.trim() || !assignmentInstructions.trim()) {
      setError("Title and assignment instructions are required.");
      return;
    }

    const cleanedCriteria = criteria
      .map((c) => ({
        name: c.name.trim(),
        description: c.description.trim(),
      }))
      .filter((c) => c.name || c.description);

    if (
      cleanedCriteria.length === 0 ||
      cleanedCriteria.some((c) => !c.name || !c.description)
    ) {
      setError("Every criterion must have both a name and a description.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createRubric({
        title: title.trim(),
        assignmentInstructions: assignmentInstructions.trim(),
        criteria: cleanedCriteria,
      });
      setTitle("");
      setAssignmentInstructions("");
      setCriteria(DEFAULT_CRITERIA);
      setSuccess(`Saved rubric "${created.title}".`);
      onRubricCreated(created);
    } catch (err) {
      setError(err.message || "Failed to save rubric.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid-two">
      <section className="card">
        <h2>Create Assignment Rubric</h2>
        <p className="muted">
          Define authoritative grading criteria and assignment instructions.
        </p>

        <form onSubmit={handleSubmit} className="stack">
          <label className="field">
            <span>Rubric Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., REST API Mini-Project Rubric"
              disabled={submitting}
            />
          </label>

          <label className="field">
            <span>Assignment Instructions</span>
            <textarea
              rows={3}
              value={assignmentInstructions}
              onChange={(e) => setAssignmentInstructions(e.target.value)}
              placeholder="Describe what the student was asked to build..."
              disabled={submitting}
            />
          </label>

          <div className="subsection">
            <div className="row-between">
              <h3>Criteria</h3>
              <button
                type="button"
                className="btn secondary"
                onClick={addCriterion}
                disabled={submitting}
              >
                + Add Criterion
              </button>
            </div>

            <div className="stack">
              {criteria.map((c, idx) => (
                <div key={idx} className="criterion-row">
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) => updateCriterion(idx, "name", e.target.value)}
                    placeholder="Criterion name"
                    disabled={submitting}
                  />
                  <input
                    type="text"
                    value={c.description}
                    onChange={(e) =>
                      updateCriterion(idx, "description", e.target.value)
                    }
                    placeholder="What to look for"
                    disabled={submitting}
                  />
                  {criteria.length > 1 && (
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => removeCriterion(idx)}
                      disabled={submitting}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}
          {success && <div className="alert success">{success}</div>}

          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? "Saving Rubric..." : "Save Rubric"}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Saved Rubrics ({rubrics.length})</h2>
        {rubrics.length === 0 ? (
          <p className="empty-state">No rubrics saved yet.</p>
        ) : (
          <div className="stack">
            {rubrics.map((r) => (
              <article key={r._id} className="subcard">
                <strong>{r.title}</strong>
                <p className="muted">{r.assignmentInstructions}</p>
                <ul className="compact-list">
                  {r.criteria.map((c, i) => (
                    <li key={i}>
                      <strong>{c.name}:</strong> {c.description}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
