import { useEffect, useState } from "react";
import { fetchProfiles } from "./api/client.js";
import ProfilePage from "./components/ProfilePage.jsx";
import PracticePage from "./components/PracticePage.jsx";
import HistoryPage from "./components/HistoryPage.jsx";

const STORAGE_KEY = "ai_interview_selected_profile_id";

export default function App() {
  const [activeTab, setActiveTab] = useState("profiles");
  const [profiles, setProfiles] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState(
    () => localStorage.getItem(STORAGE_KEY) || ""
  );
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [historyRefreshToken, setHistoryRefreshToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadingProfiles(true);
    setLoadError("");

    fetchProfiles()
      .then((list) => {
        if (cancelled) return;
        setProfiles(list);

        if (list.length > 0) {
          const savedExists = list.some((p) => p._id === selectedProfileId);
          const nextId = savedExists ? selectedProfileId : list[0]._id;
          setSelectedProfileId(nextId);
          localStorage.setItem(STORAGE_KEY, nextId);
        } else {
          setSelectedProfileId("");
          localStorage.removeItem(STORAGE_KEY);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err.message || "Failed to connect to API.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingProfiles(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleSelectProfile(id) {
    setSelectedProfileId(id);
    localStorage.setItem(STORAGE_KEY, id);
  }

  function handleProfileCreated(created) {
    setProfiles((prev) => [created, ...prev]);
    handleSelectProfile(created._id);
  }

  function handleReviewSaved() {
    setHistoryRefreshToken((n) => n + 1);
  }

  const selectedProfile =
    profiles.find((p) => p._id === selectedProfileId) || null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>AI Interview Preparation Workspace</h1>
          <p className="muted">
            Stateless role-tailored question generation &amp; rubric-based answer evaluation
          </p>
        </div>

        {selectedProfile && (
          <div className="active-profile-pill">
            <span>Active:</span>
            <strong>{selectedProfile.role}</strong>
            <span className="badge">{selectedProfile.experienceLevel}</span>
          </div>
        )}
      </header>

      <nav className="tabs">
        <button
          type="button"
          className={`tab ${activeTab === "profiles" ? "active" : ""}`}
          onClick={() => setActiveTab("profiles")}
        >
          1. Profiles
        </button>
        <button
          type="button"
          className={`tab ${activeTab === "practice" ? "active" : ""}`}
          onClick={() => setActiveTab("practice")}
        >
          2. Practice &amp; Evaluate
        </button>
        <button
          type="button"
          className={`tab ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          3. Feedback History
        </button>
      </nav>

      {loadError && <div className="alert error">{loadError}</div>}

      <main>
        {activeTab === "profiles" && (
          <ProfilePage
            profiles={profiles}
            selectedProfileId={selectedProfileId}
            onSelectProfile={handleSelectProfile}
            onProfileCreated={handleProfileCreated}
            loadingProfiles={loadingProfiles}
          />
        )}
        {activeTab === "practice" && (
          <PracticePage
            selectedProfile={selectedProfile}
            onReviewSaved={handleReviewSaved}
          />
        )}
        {activeTab === "history" && (
          <HistoryPage
            selectedProfile={selectedProfile}
            refreshToken={historyRefreshToken}
          />
        )}
      </main>
    </div>
  );
}
