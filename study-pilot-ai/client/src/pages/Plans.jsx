import React, { useState } from "react";
import { api } from "../services/api.js";

export default function Plans({ goals, plans, run, onRefresh }) {
  const [goalId, setGoal] = useState(""),
    [title, setTitle] = useState(""),
    [notes, setNotes] = useState(""),
    [tasks, setTasks] = useState(""),
    [editing, setEditing] = useState(null);

  const [preview, setPreview] = useState(null);
  const [previewDraft, setPreviewDraft] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiMessage, setAiMessage] = useState("");

  function reset() {
    setEditing(null);
    setTitle("");
    setNotes("");
    setTasks("");
  }

  function handleGoalChange(nextGoalId) {
    setGoal(nextGoalId);
    // Reset stale previews whenever the selected goal changes
    setPreview(null);
    setPreviewDraft("");
    setAiError("");
    setAiMessage("");
  }

  async function handlePreview() {
    if (!goalId || previewLoading || confirmLoading) return;
    setAiError("");
    setAiMessage("");
    setPreviewLoading(true);
    try {
      const data = await api("/plans/preview", "POST", { goalId });
      setPreview(data);
      setPreviewDraft(data.generatedPlan || "");
    } catch (err) {
      setAiError(err.message || "Failed to generate AI plan preview.");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleConfirm() {
    if (!preview || previewLoading || confirmLoading) return;
    const trimmed = previewDraft.trim();
    if (!trimmed) {
      setAiError("Plan text cannot be blank before confirming.");
      return;
    }

    setAiError("");
    setAiMessage("");
    setConfirmLoading(true);
    try {
      await api("/plans/confirm", "POST", {
        goalId: preview.goalId,
        goalVersion: preview.goalVersion,
        previewId: preview.previewId,
        generatedPlan: trimmed,
      });
      setPreview(null);
      setPreviewDraft("");
      setAiMessage("AI study plan confirmed and saved.");
      if (onRefresh) {
        await onRefresh();
      }
    } catch (err) {
      setAiError(err.message || "Failed to confirm AI study plan.");
    } finally {
      setConfirmLoading(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    const lines = tasks
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);
    const prior = plans.find((p) => p._id === editing);
    const body = {
      title,
      generatedPlan: notes,
      tasks: lines.map((title) => {
        const old = prior?.tasks.find((t) => t.title === title);
        return old || { title };
      }),
    };
    if (!editing) body.goalId = goalId;
    if (
      await run(
        editing ? "/plans/" + editing : "/plans",
        editing ? "PATCH" : "POST",
        body,
      )
    )
      reset();
  }

  return (
    <>
      <h1>Study plans</h1>
      <section className="panel">
        <h2>{editing ? "Edit plan" : "Create a manual plan or preview with AI"}</h2>
        <form onSubmit={submit}>
          <label>
            Study goal
            <select
              required
              disabled={!!editing || previewLoading || confirmLoading}
              value={goalId}
              onChange={(e) => handleGoalChange(e.target.value)}
            >
              <option value="">Select a goal</option>
              {goals.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.subject}
                </option>
              ))}
            </select>
          </label>
          <label>
            Plan title
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Study notes
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <label>
            Tasks (one per line)
            <textarea
              value={tasks}
              onChange={(e) => setTasks(e.target.value)}
            />
          </label>
          <div className="actions">
            <button disabled={previewLoading || confirmLoading}>
              {editing ? "Save changes" : "Save manual plan"}
            </button>
            {editing ? (
              <button type="button" className="secondary" onClick={reset}>
                Cancel
              </button>
            ) : (
              <button
                type="button"
                className="secondary"
                disabled={!goalId || previewLoading || confirmLoading}
                onClick={handlePreview}
              >
                {previewLoading
                  ? "Generating preview..."
                  : preview
                  ? "Regenerate Preview"
                  : "Preview AI Plan"}
              </button>
            )}
          </div>
        </form>

        {aiError && (
          <div role="alert" className="error" style={{ marginTop: "1rem" }}>
            {aiError}
          </div>
        )}
        {aiMessage && (
          <p role="status" style={{ marginTop: "1rem", color: "#15803d" }}>
            {aiMessage}
          </p>
        )}

        {preview && (
          <div
            className="panel"
            style={{ marginTop: "1rem", borderColor: "#2563eb" }}
          >
            <h3>AI Plan Preview (Not Saved Yet)</h3>
            <p>
              <strong>Days:</strong> {preview.days} |{" "}
              <strong>Total Budget:</strong> {preview.availableHours} hrs |{" "}
              <strong>Goal Version:</strong>{" "}
              <code>{preview.goalVersion}</code>
            </p>
            <label>
              Review &amp; edit draft before confirming
              <textarea
                rows={10}
                value={previewDraft}
                onChange={(e) => setPreviewDraft(e.target.value)}
                disabled={previewLoading || confirmLoading}
              />
            </label>
            <div className="actions">
              <button
                type="button"
                disabled={previewLoading || confirmLoading}
                onClick={handleConfirm}
              >
                {confirmLoading ? "Confirming..." : "Confirm & Save Plan"}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={previewLoading || confirmLoading}
                onClick={handlePreview}
              >
                {previewLoading ? "Regenerating..." : "Regenerate"}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={previewLoading || confirmLoading}
                onClick={() => {
                  setPreview(null);
                  setPreviewDraft("");
                }}
              >
                Discard Preview
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="cards">
        {plans.map((p) => {
          const total = p.tasks.length,
            done = p.tasks.filter((t) => t.completed).length;
          return (
            <article key={p._id}>
              <span className="tag">
                {p.goalId?.subject || "Study plan"} · {p.source}
              </span>
              <h2>{p.title}</h2>
              <p className="notes">{p.generatedPlan}</p>
              <progress max={total || 1} value={done} />
              <small>
                {done} / {total} tasks completed
              </small>
              {p.tasks.map((t) => (
                <label className="task" key={t._id}>
                  <input
                    type="checkbox"
                    checked={t.completed}
                    onChange={() =>
                      run("/plans/" + p._id, "PATCH", {
                        tasks: p.tasks.map((x) =>
                          x._id === t._id
                            ? { ...x, completed: !x.completed }
                            : x,
                        ),
                      })
                    }
                  />
                  <span>{t.title}</span>
                </label>
              ))}
              <div className="actions">
                <button
                  className="secondary"
                  onClick={() => {
                    setEditing(p._id);
                    setGoal(p.goalId?._id || "");
                    setTitle(p.title);
                    setNotes(p.generatedPlan);
                    setTasks(p.tasks.map((t) => t.title).join("\n"));
                  }}
                >
                  Edit
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    if (confirm("Delete this plan?"))
                      run("/plans/" + p._id, "DELETE");
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!plans.length && <p>No saved plans yet.</p>}
    </>
  );
}
