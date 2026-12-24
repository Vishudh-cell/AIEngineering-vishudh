import { useEffect, useState } from "react";
import { fetchProfileReviews } from "../api/client.js";

export default function HistoryPage({ selectedProfile, refreshToken }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selectedProfile?._id) {
      setReviews([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    fetchProfileReviews(selectedProfile._id)
      .then((data) => {
        if (!cancelled) {
          setReviews(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Failed to load feedback history.");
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
  }, [selectedProfile?._id, refreshToken]);

  if (!selectedProfile) {
    return (
      <section className="card">
        <h2>Feedback History</h2>
        <p className="empty-state">
          Select a profile in the Profiles tab to view its saved answer reviews.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="history-header">
        <div>
          <h2>Feedback History</h2>
          <p className="muted">
            Saved reviews for <strong>{selectedProfile.role}</strong> ({selectedProfile.experienceLevel})
          </p>
        </div>
        <span className="badge">{reviews.length} review(s)</span>
      </div>

      {error && <div className="alert error">{error}</div>}

      {loading ? (
        <p className="muted">Loading feedback history...</p>
      ) : reviews.length === 0 ? (
        <p className="empty-state">
          No saved reviews for this profile yet. Submit an answer in the Practice tab.
        </p>
      ) : (
        <div className="review-list">
          {reviews.map((review) => (
            <article key={review._id} className="review-card">
              <div className="review-meta">
                <span className="badge">{review.rubric || "conceptual"}</span>
                <span className="muted">
                  {new Date(review.createdAt).toLocaleString()}
                </span>
              </div>
              <h4>Question</h4>
              <p className="review-text">{review.question}</p>
              <h4>Your Answer</h4>
              <pre className="plain-text-box subtle">{review.answer}</pre>
              <h4>Evaluator Feedback</h4>
              <pre className="plain-text-box">{review.feedback}</pre>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
