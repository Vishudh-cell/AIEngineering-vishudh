import { useEffect, useState } from "react";
import { fetchRubrics, fetchSubmissions } from "./api/client.js";
import RubricForm from "./components/RubricForm.jsx";
import SubmissionForm from "./components/SubmissionForm.jsx";
import ReviewWorkspace from "./components/ReviewWorkspace.jsx";

const STORAGE_KEY = "ai_review_selected_submission_id";

export default function App() {
  const [activeTab, setActiveTab] = useState("review");
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState(
    () => localStorage.getItem(STORAGE_KEY) || ""
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");

    Promise.all([fetchRubrics(), fetchSubmissions()])
      .then(([rubricList, submissionList]) => {
        if (cancelled) return;
        setRubrics(rubricList);
        setSubmissions(submissionList);

        if (submissionList.length > 0) {
          const savedExists = submissionList.some(
            (s) => s._id === selectedSubmissionId
          );
          const nextId = savedExists
            ? selectedSubmissionId
            : submissionList[0]._id;
          setSelectedSubmissionId(nextId);
          localStorage.setItem(STORAGE_KEY, nextId);
        } else {
          setSelectedSubmissionId("");
          localStorage.removeItem(STORAGE_KEY);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err.message || "Failed to load dashboard data.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleSelectSubmission(id) {
    setSelectedSubmissionId(id);
    localStorage.setItem(STORAGE_KEY, id);
    setActiveTab("review");
  }

  function handleRubricCreated(created) {
    setRubrics((prev) => [created, ...prev]);
  }

  function handleSubmissionCreated(created) {
    const linkedRubric = rubrics.find((r) => r._id === created.rubricId);
    const enriched = linkedRubric
      ? { ...created, rubricId: linkedRubric }
      : created;
    setSubmissions((prev) => [enriched, ...prev]);
    handleSelectSubmission(created._id);
  }

  function handleSubmissionStatusUpdated(submissionId, nextStatus) {
    setSubmissions((prev) =>
      prev.map((s) =>
        s._id === submissionId ? { ...s, status: nextStatus } : s
      )
    );
  }

  const selectedSubmission =
    submissions.find((s) => s._id === selectedSubmissionId) || null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>AI Project Submission Review Dashboard</h1>
          <p className="muted">
            Human-in-the-loop TA review workflow: draft with AI, verify evidence, edit &amp; approve
          </p>
        </div>

        {selectedSubmission && (
          <div className="active-pill">
            <span>Selected:</span>
            <strong>{selectedSubmission.projectName}</strong>
            <span
              className={`badge ${
                selectedSubmission.status === "reviewed"
                  ? "approved"
                  : "pending"
              }`}
            >
              {selectedSubmission.status}
            </span>
          </div>
        )}
      </header>

      <nav className="tabs">
        <button
          type="button"
          className={`tab ${activeTab === "rubrics" ? "active" : ""}`}
          onClick={() => setActiveTab("rubrics")}
        >
          1. Rubrics
        </button>
        <button
          type="button"
          className={`tab ${activeTab === "submissions" ? "active" : ""}`}
          onClick={() => setActiveTab("submissions")}
        >
          2. Submissions
        </button>
        <button
          type="button"
          className={`tab ${activeTab === "review" ? "active" : ""}`}
          onClick={() => setActiveTab("review")}
        >
          3. Review &amp; Approve
        </button>
      </nav>

      {loadError && <div className="alert error">{loadError}</div>}

      {loading ? (
        <section className="card">
          <p className="muted">Loading dashboard...</p>
        </section>
      ) : (
        <main>
          {activeTab === "rubrics" && (
            <RubricForm
              rubrics={rubrics}
              onRubricCreated={handleRubricCreated}
            />
          )}
          {activeTab === "submissions" && (
            <SubmissionForm
              rubrics={rubrics}
              submissions={submissions}
              selectedSubmissionId={selectedSubmissionId}
              onSelectSubmission={handleSelectSubmission}
              onSubmissionCreated={handleSubmissionCreated}
            />
          )}
          {activeTab === "review" && (
            <ReviewWorkspace
              submission={selectedSubmission}
              onSubmissionStatusUpdated={handleSubmissionStatusUpdated}
            />
          )}
        </main>
      )}
    </div>
  );
}
