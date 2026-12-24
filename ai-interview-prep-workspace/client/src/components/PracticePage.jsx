import { useEffect, useState } from "react";
import {
  fetchProfilePracticeSets,
  generatePracticeSet,
  submitAnswerReview,
} from "../api/client.js";

export default function PracticePage({ selectedProfile, onReviewSaved }) {
  const [questionCount, setQuestionCount] = useState(5);
  const [practiceSets, setPracticeSets] = useState([]);
  const [loadingSets, setLoadingSets] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [rubric, setRubric] = useState("conceptual");
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState("");
  const [latestReview, setLatestReview] = useState(null);

  useEffect(() => {
    if (!selectedProfile?._id) {
      setPracticeSets([]);
      return;
    }

    let cancelled = false;
    setLoadingSets(true);
    setGenerateError("");
    fetchProfilePracticeSets(selectedProfile._id)
      .then((sets) => {
        if (!cancelled) {
          setPracticeSets(sets);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setGenerateError(err.message || "Failed to load practice sets.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingSets(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProfile?._id]);

  if (!selectedProfile) {
    return (
      <section className="card">
        <h2>Interview Practice</h2>
        <p className="empty-state">
          Select or create an interview profile in the Profiles tab first.
        </p>
      </section>
    );
  }

  async function handleGenerate(e) {
    e.preventDefault();
    setGenerateError("");
    const count = Number(questionCount);
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      setGenerateError("Question count must be an integer between 1 and 10.");
      return;
    }

    setGenerating(true);
    try {
      const created = await generatePracticeSet({
        profileId: selectedProfile._id,
        questionCount: count,
      });
      setPracticeSets((prev) => [created, ...prev]);
    } catch (err) {
      setGenerateError(err.message || "Failed to generate practice questions.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleEvaluate(e) {
    e.preventDefault();
    setEvalError("");
    if (!question.trim()) {
      setEvalError("Please enter the interview question to evaluate against.");
      return;
    }
    if (!answer.trim()) {
      setEvalError("Please enter your answer before requesting evaluation.");
      return;
    }

    setEvaluating(true);
    try {
      const saved = await submitAnswerReview({
        profileId: selectedProfile._id,
        question: question.trim(),
        answer: answer.trim(),
        rubric,
      });
      setLatestReview(saved);
      onReviewSaved?.(saved);
    } catch (err) {
      setEvalError(err.message || "Failed to evaluate answer.");
    } finally {
      setEvaluating(false);
    }
  }

  const latestSet = practiceSets[0] || null;

  return (
    <div className="grid-two">
      <section className="card">
        <h2>1. Generate Practice Questions</h2>
        <p className="muted">
          Tailored for <strong>{selectedProfile.role}</strong> ({selectedProfile.experienceLevel})
        </p>

        <form onSubmit={handleGenerate} className="inline-form">
          <label className="field compact">
            <span>Questions (1–10)</span>
            <input
              type="number"
              min={1}
              max={10}
              value={questionCount}
              onChange={(e) => setQuestionCount(e.target.value)}
              disabled={generating}
            />
          </label>
          <button type="submit" className="btn primary" disabled={generating}>
            {generating ? "Generating..." : "Generate Set"}
          </button>
        </form>

        {generateError && <div className="alert error">{generateError}</div>}

        <div className="subsection">
          <h3>Latest Question Set (Plain Text)</h3>
          {loadingSets ? (
            <p className="muted">Loading saved practice sets...</p>
          ) : latestSet ? (
            <pre className="plain-text-box">{latestSet.questionsText}</pre>
          ) : (
            <p className="empty-state">
              No question sets generated yet for this profile.
            </p>
          )}
        </div>
      </section>

      <section className="card">
        <h2>2. Answer &amp; AI Evaluation</h2>
        <p className="muted">
          Paste or type a question, choose an evaluation rubric, and submit your answer.
        </p>

        <form onSubmit={handleEvaluate} className="stack">
          <label className="field">
            <span>Rubric Mode</span>
            <select
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
              disabled={evaluating}
            >
              <option value="conceptual">
                Conceptual Interview (mental model, terminology, trade-offs)
              </option>
              <option value="coding">
                Coding Interview (correctness, complexity, edge cases, bugs)
              </option>
            </select>
          </label>

          <label className="field">
            <span>Question</span>
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Explain closures in JavaScript."
              disabled={evaluating}
            />
          </label>

          <label className="field">
            <span>Your Answer</span>
            <textarea
              rows={6}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your interview answer here..."
              disabled={evaluating}
            />
          </label>

          {evalError && <div className="alert error">{evalError}</div>}

          <button type="submit" className="btn primary" disabled={evaluating}>
            {evaluating ? "Evaluating Answer..." : "Evaluate & Save Feedback"}
          </button>
        </form>

        {latestReview && (
          <div className="subsection">
            <h3>Latest Feedback ({latestReview.rubric})</h3>
            <pre className="plain-text-box">{latestReview.feedback}</pre>
          </div>
        )}
      </section>
    </div>
  );
}
