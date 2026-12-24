import { useEffect, useState } from "react";
import {
  deleteServerConversation,
  fetchConversationMessages,
  fetchConversations,
  sendTutorMessage,
} from "./api/tutorApi.js";

function createChatRecord() {
  return {
    id: crypto.randomUUID(),
    title: "New Chat",
    messages: [],
    loaded: true,
  };
}

function deriveTitleFromPrompt(prompt) {
  const trimmed = prompt.trim();
  return trimmed.length > 100 ? `${trimmed.slice(0, 97)}...` : trimmed;
}

export default function App() {
  const [chatState, setChatState] = useState(() => {
    const initialChat = createChatRecord();
    return {
      activeChatId: initialChat.id,
      order: [initialChat.id],
      chatsById: {
        [initialChat.id]: initialChat,
      },
    };
  });

  const [prompt, setPrompt] = useState("");
  const [pendingChatId, setPendingChatId] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState("");

  const isPending = pendingChatId !== null;
  const activeChat = chatState.chatsById[chatState.activeChatId];

  // Reopen persisted conversations from MongoDB on mount
  useEffect(() => {
    let cancelled = false;
    setLoadingHistory(true);

    fetchConversations()
      .then(async (list) => {
        if (cancelled || !Array.isArray(list) || list.length === 0) {
          return;
        }

        const firstId = list[0].id;
        let firstMessages = [];
        try {
          const detail = await fetchConversationMessages(firstId);
          firstMessages = (detail.messages || []).map((m) => ({
            id: crypto.randomUUID(),
            role: m.role,
            content: m.content,
          }));
        } catch {
          firstMessages = [];
        }

        if (cancelled) return;

        const nextOrder = [];
        const nextById = {};
        for (const item of list) {
          nextOrder.push(item.id);
          nextById[item.id] = {
            id: item.id,
            title: item.title || "Untitled Conversation",
            messages: item.id === firstId ? firstMessages : [],
            loaded: item.id === firstId,
          };
        }

        setChatState({
          activeChatId: firstId,
          order: nextOrder,
          chatsById: nextById,
        });
      })
      .catch(() => {
        // Keep initial empty UUID chat if backend is offline
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingHistory(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleNewChat() {
    if (isPending) return;
    setError("");
    const nextChat = createChatRecord();
    setChatState((prev) => ({
      activeChatId: nextChat.id,
      order: [nextChat.id, ...prev.order],
      chatsById: {
        ...prev.chatsById,
        [nextChat.id]: nextChat,
      },
    }));
    setPrompt("");
  }

  async function handleSelectChat(chatId) {
    if (isPending || chatId === chatState.activeChatId) return;
    setError("");

    const target = chatState.chatsById[chatId];
    setChatState((prev) => ({
      ...prev,
      activeChatId: chatId,
    }));

    if (target && !target.loaded) {
      try {
        const detail = await fetchConversationMessages(chatId);
        const hydratedMessages = (detail.messages || []).map((m) => ({
          id: crypto.randomUUID(),
          role: m.role,
          content: m.content,
        }));
        setChatState((prev) => {
          const current = prev.chatsById[chatId];
          if (!current) return prev;
          return {
            ...prev,
            chatsById: {
              ...prev.chatsById,
              [chatId]: {
                ...current,
                messages: hydratedMessages,
                loaded: true,
              },
            },
          };
        });
      } catch (err) {
        setError(err.message || "Failed to load conversation messages.");
      }
    }
  }

  async function handleDeleteChat(chatId) {
    if (isPending) return;
    setError("");

    try {
      await deleteServerConversation(chatId);
    } catch (err) {
      setError(err.message || "Failed to clear server conversation.");
      return;
    }

    setChatState((prev) => {
      const remainingOrder = prev.order.filter((id) => id !== chatId);
      const nextChatsById = { ...prev.chatsById };
      delete nextChatsById[chatId];

      if (remainingOrder.length === 0) {
        const replacement = createChatRecord();
        return {
          activeChatId: replacement.id,
          order: [replacement.id],
          chatsById: { [replacement.id]: replacement },
        };
      }

      const nextActiveId =
        prev.activeChatId === chatId ? remainingOrder[0] : prev.activeChatId;

      return {
        activeChatId: nextActiveId,
        order: remainingOrder,
        chatsById: nextChatsById,
      };
    });
  }

  async function handleSend(e) {
    e.preventDefault();
    if (isPending) return;

    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setError("Please enter a prompt before sending.");
      return;
    }

    const targetChatId = chatState.activeChatId;
    setError("");
    setPendingChatId(targetChatId);

    try {
      const data = await sendTutorMessage({
        conversationId: targetChatId,
        prompt: trimmedPrompt,
      });

      setChatState((prev) => {
        const target = prev.chatsById[targetChatId];
        if (!target) return prev;

        const nextTitle =
          target.messages.length === 0
            ? deriveTitleFromPrompt(trimmedPrompt)
            : target.title;

        return {
          ...prev,
          chatsById: {
            ...prev.chatsById,
            [targetChatId]: {
              ...target,
              title: nextTitle,
              loaded: true,
              messages: [
                ...target.messages,
                {
                  id: crypto.randomUUID(),
                  role: "user",
                  content: trimmedPrompt,
                },
                {
                  id: crypto.randomUUID(),
                  role: "assistant",
                  content: data.response,
                },
              ],
            },
          },
        };
      });

      setPrompt("");
    } catch (err) {
      setError(
        err.message || "Failed to reach the AI tutor. No message was added."
      );
    } finally {
      setPendingChatId(null);
    }
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>Coding Tutor</h1>
          <button
            type="button"
            className="btn primary"
            onClick={handleNewChat}
            disabled={isPending}
          >
            + New Chat
          </button>
        </div>

        <p className="sidebar-note">
          {loadingHistory
            ? "Loading saved conversations..."
            : "Conversations persist in MongoDB across server and browser restarts."}
        </p>

        <ul className="chat-list">
          {chatState.order.map((id) => {
            const chat = chatState.chatsById[id];
            const isActive = id === chatState.activeChatId;
            return (
              <li
                key={id}
                className={`chat-list-item ${isActive ? "active" : ""}`}
              >
                <button
                  type="button"
                  className="chat-select-btn"
                  onClick={() => handleSelectChat(id)}
                  disabled={isPending}
                  title={`ID: ${id}`}
                >
                  <span className="chat-title">{chat.title}</span>
                  <span className="chat-meta">
                    {chat.loaded ? `${chat.messages.length} msg(s)` : "Saved"} ·{" "}
                    {id.slice(0, 8)}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => handleDeleteChat(id)}
                  disabled={isPending}
                  title="Delete conversation history"
                  aria-label={`Delete ${chat.title}`}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <main className="chat-pane">
        <header className="chat-header">
          <div>
            <h2>{activeChat?.title || "New Chat"}</h2>
            <span className="uuid-badge">
              conversationId: <code>{activeChat?.id}</code>
            </span>
          </div>
          {isPending && <span className="status-pill">Thinking...</span>}
        </header>

        <section className="transcript" aria-live="polite">
          {!activeChat || activeChat.messages.length === 0 ? (
            <div className="empty-transcript">
              <p>
                Start a focused topic in this chat (e.g., React hooks, JavaScript
                closures, or interview prep). Switching or creating a New Chat
                keeps each conversation isolated.
              </p>
            </div>
          ) : (
            activeChat.messages.map((msg) => (
              <article
                key={msg.id}
                className={`bubble ${msg.role === "user" ? "user" : "assistant"}`}
              >
                <div className="bubble-role">
                  {msg.role === "user" ? "You" : "AI Tutor"}
                </div>
                <pre className="bubble-content">{msg.content}</pre>
              </article>
            ))
          )}
        </section>

        {error && (
          <div className="alert error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSend} className="composer">
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask a coding question or follow-up..."
            disabled={isPending}
          />
          <button type="submit" className="btn primary" disabled={isPending}>
            {isPending ? "Sending..." : "Send"}
          </button>
        </form>
      </main>
    </div>
  );
}
