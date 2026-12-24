import { useEffect, useState } from "react";
import {
  approveReview,
  fetchSubmissionReviews,
  generateDraftReview,
} from "../api/client.js";

export default function ReviewWorkspace({
  submission,
  onSubmissionStatusUpdated,
}) {
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [approvingId, setApprovingId] = useState("");
  const [draftEdits, setDraftEdits] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!submission?._id) {
      setReviews([]);
      return;
    }

    let cancelled = false;
    setLoadingReviews(true);
    setError("");

    fetchSubmissionReviews(submission._id)
      .then((data) => {
        if (cancelled) return;
        setReviews(data);
        const initialEdits = {};
        for (const rev of data) {
          initialEdits[rev._id] = rev.finalFeedback ?? rev.draftFeedback;
        }
        setDraftEdits(initialEdits);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Failed to load reviews.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingReviews(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [submission?._id]);

  if (!submission) {
    return (
      <section className="card">
        <h2>Review Workspace</h2>
        <p className="empty-state">
          Select a submission from the Submissions tab to generate and approve reviews.
        </p>
      </section>
    );
  }

  async function handleGenerateDraft() {
    setError("");
    setGenerating(true);
    try {
      const created = await generateDraftReview(submission._id);
      setReviews((prev) => [created, ...prev]);
      setDraftEdits((prev) => ({
        ...prev,
        [created._id]: created.draftFeedback,
      }));
    } catch (err) {
      setError(err.message || "Failed to generate draft review.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleApprove(reviewId) {
    const editedText = (draftEdits[reviewId] || "").trim();
    if (!editedText) {
      setError("Final feedback cannot be blank before approval.");
      return;
    }

    setError("");
    setApprovingId(reviewId);
    try {
      const updated = await approveReview(reviewId, editedText);
      setReviews((prev) =>
        prev.map((r) => (r._id === reviewId ? updated : r))
      );
      onSubmissionStatusUpdated?.(submission._id, "reviewed");
    } catch (err) {
      setError(err.message || "Failed to approve review.");
    } finally {
      setApprovingId("");
    }
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="row-between">
          <div>
            <h2>{submission.projectName}</h2>
            <p className="muted">
              Rubric: <strong>{submission.rubricId?.title || "Linked Rubric"}</strong>
            </p>
          </div>
          <div className="row-gap">
            <span
              className={`badge ${
                submission.status === "reviewed" ? "approved" : "pending"
              }`}
            >
              Submission: {submission.status}
            </span>
            <button
              type="button"
              className="btn primary"
              onClick={handleGenerateDraft}
              disabled={generating}
            >
              {generating
                ? "Generating Draft..."
                : reviews.length > 0
                ? "Generate Another Draft (Compare)"
                : "Generate Draft Review"}
            </button>
          </div>
        </div>

        <div className="grid-two subsection">
          <div>
            <h3>Student Summary</h3>
            <pre className="plain-text-box">{submission.summary}</pre>
          </div>
          <div>
            <h3>Code Excerpt</h3>
            <pre className="plain-text-box">
              {submission.codeExcerpt || "[No code excerpt supplied]"}
            </pre>
          </div>
        </div>

        {error && <div className="alert error">{error}</div>}
      </section>

      <section className="card">
        <h2>Drafts &amp; Approved Reviews ({reviews.length})</h2>
        <p className="muted">
          AI-generated drafts are never auto-approved. Edit the feedback and click Approve to release.
        </p>

        {loadingReviews ? (
          <p className="muted">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="empty-state">
            No review drafts yet. Click "Generate Draft Review" above.
          </p>
        ) : (
          <div className="stack">
            {reviews.map((rev, index) => {
              const isApproved = rev.status === "approved";
              const isApproving = approvingId === rev._id;
              return (
                <article key={rev._id} className="subcard">
                  <div className="row-between">
                    <div className="row-gap">
                      <strong>Review #{reviews.length - index}</strong>
                      <span
                        className={`badge ${
                          isApproved ? "approved" : "draft"
                        }`}
                      >
                        {rev.status}
                      </span>
                    </div>
                    <span className="muted">
                      {new Date(rev.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="subsection">
                    <h4>AI Draft Feedback (Read-Only)</h4>
                    <pre className="plain-text-box">{rev.draftFeedback}</pre>
                  </div>

                  <div className="subsection">
                    {isApproved ? (
                      <>
                        <h4>Instructor-Approved Final Feedback</h4>
                        <pre className="plain-text-box approved-box">
                          {rev.finalFeedback}
                        </pre>
                      </>
                    ) : (
                      <div className="stack">
                        <label className="field">
                          <span>Edit Final Feedback Before Approval</span>
                          <textarea
                            rows={6}
                            value={draftEdits[rev._id] ?? rev.draftFeedback}
                            onChange={(e) =>
                              setDraftEdits((prev) => ({
                                ...prev,
                                [rev._id]: e.target.value,
                              }))
                            }
                            disabled={isApproving}
                          />
                        </label>
                        <div>
                          <button
                            type="button"
                            className="btn primary"
                            onClick={() => handleApprove(rev._id)}
                            disabled={isApproving}
                          >
                            {isApproving
                              ? "Approving..."
                              : "Approve & Release Feedback"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
