import { useEffect, useRef, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const suggestions = [
  { icon: "⌘", title: "Learn something", text: "Explain React hooks simply" },
  { icon: "✧", title: "Build a project", text: "Give me creative MERN project ideas" },
  { icon: "⚡", title: "Fix my code", text: "Help me debug JavaScript" },
  { icon: "✎", title: "Improve writing", text: "Write a professional email" },
];

const exploreTools = [
  {
    icon: "✎",
    title: "Text Writer",
    description: "Write emails, articles and social media captions.",
    prompt: "Help me write professional content. Ask me what I want to write.",
  },
  {
    icon: "⌘",
    title: "Code Helper",
    description: "Understand and debug HTML, CSS, JavaScript and React.",
    prompt: "Act as my coding tutor. Help me understand and debug my code step by step.",
  },
  {
    icon: "文",
    title: "Translator",
    description: "Translate text between English and Urdu.",
    prompt: "Help me translate text between English and Urdu. Ask me to provide the text.",
  },
  {
    icon: "✧",
    title: "Idea Generator",
    description: "Generate creative project and content ideas.",
    prompt: "Help me generate creative and practical ideas. Ask me which topic I am interested in.",
  },
];

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("nova_token") || "");
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("nova_user") || "null");
    } catch {
      return null;
    }
  });

  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [activeView, setActiveView] = useState("assistant");

  const [conversations, setConversations] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Verify saved login session
  useEffect(() => {
    if (!token) return;

    const verifyUser = async () => {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await response.json();

        if (!response.ok) {
          logout();
          return;
        }

        setUser(data.user);
        localStorage.setItem("nova_user", JSON.stringify(data.user));
      } catch {
        setAuthError("Unable to connect to the server.");
      }
    };

    verifyUser();
  }, []);

  // Load logged-in user's chat history
  useEffect(() => {
    if (token && user) {
      loadConversations();
    }
  }, [token, user]);

  const loadConversations = async () => {
    if (!token) return;

    setHistoryLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        headers: authHeaders,
      });

      const data = await response.json();

      if (response.status === 401) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Could not load chat history.");
      }

      setConversations(data.conversations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Signup or login
  const handleAuth = async (event) => {
    event.preventDefault();
    setAuthError("");

    if (
      !authForm.email.trim() ||
      !authForm.password ||
      (authMode === "signup" && !authForm.name.trim())
    ) {
      setAuthError("Please fill in all required fields.");
      return;
    }

    setAuthLoading(true);

    try {
      const endpoint = authMode === "signup" ? "signup" : "login";

      const response = await fetch(`${API_URL}/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authForm),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      localStorage.setItem("nova_token", data.token);
      localStorage.setItem("nova_user", JSON.stringify(data.user));

      setToken(data.token);
      setUser(data.user);
      setAuthForm({ name: "", email: "", password: "" });
      setAuthError("");
    } catch (err) {
      setAuthError(err.message || "Something went wrong.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("nova_token");
    localStorage.removeItem("nova_user");

    setToken("");
    setUser(null);
    setMessages([]);
    setConversations([]);
    setConversationId(null);
    setInput("");
    setError("");
    setAuthError("");
    setAuthMode("login");
  };

  // Send message
  const sendMessage = async (event, customText) => {
    event?.preventDefault();

    const text = (customText ?? input).trim();

    if (!text || loading || !token) return;

    setMessages((current) => [...current, { role: "user", text }]);
    setInput("");
    setLoading(true);
    setError("");
    setActiveView("assistant");
    setSidebarOpen(false);

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ message: text, conversationId }),
      });

      const data = await response.json();

      if (response.status === 401) {
        logout();
        throw new Error("Your session expired. Please login again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", text: data.reply },
      ]);

      setConversationId(data.conversationId);
      loadConversations();
    } catch (err) {
      setError(err.message || "Could not connect to Nova AI.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  // New chat
  const newChat = () => {
    setMessages([]);
    setConversationId(null);
    setInput("");
    setError("");
    setActiveView("assistant");
    setSidebarOpen(false);
  };

  // Open a saved conversation
  const openConversation = async (id) => {
    try {
      setError("");

      const response = await fetch(`${API_URL}/api/chat/${id}`, {
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not open conversation.");
      }

      setMessages(data.conversation.messages || []);
      setConversationId(data.conversation._id);
      setActiveView("assistant");
      setSidebarOpen(false);
    } catch (err) {
      setError(err.message);
    }
  };

  // Rename conversation
  const renameConversation = async (chat) => {
    const title = window.prompt("Enter new chat title:", chat.title);

    if (!title?.trim()) return;

    try {
      const response = await fetch(`${API_URL}/api/chat/${chat._id}`, {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ title }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not rename chat.");
      }

      await loadConversations();
    } catch (err) {
      setError(err.message);
    }
  };

  // Delete conversation
  const deleteConversation = async (id) => {
    if (!window.confirm("Are you sure you want to delete this conversation?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/chat/${id}`, {
        method: "DELETE",
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete chat.");
      }

      setConversations((current) =>
        current.filter((chat) => chat._id !== id)
      );

      if (conversationId === id) {
        newChat();
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const openExplore = () => {
    setActiveView("explore");
    setError("");
    setSidebarOpen(false);
  };

  const openTool = (tool) => {
    setActiveView("assistant");
    setInput(tool.prompt);
    setError("");
    setSidebarOpen(false);
    inputRef.current?.focus();
  };

  const copyMessage = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      setError("Unable to copy message.");
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  // Authentication screen
  if (!token || !user) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="brand-icon">✦</div>
            <span>nova<span className="brand-light">.ai</span></span>
          </div>

          <p className="eyebrow">YOUR INTELLIGENT AI COMPANION</p>

          <h1>
            {authMode === "signup" ? "Create your account" : "Welcome back"}
          </h1>

          <p className="auth-description">
            {authMode === "signup"
              ? "Sign up to start your personal AI workspace."
              : "Login to continue using your Nova AI workspace."}
          </p>

          {authError && <p className="error">{authError}</p>}

          <form className="auth-form" onSubmit={handleAuth}>
            {authMode === "signup" && (
              <label>
                Full name
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={authForm.name}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, name: e.target.value })
                  }
                  autoComplete="name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                placeholder="Enter your email"
                value={authForm.email}
                onChange={(e) =>
                  setAuthForm({ ...authForm, email: e.target.value })
                }
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                placeholder="At least 8 characters"
                value={authForm.password}
                onChange={(e) =>
                  setAuthForm({ ...authForm, password: e.target.value })
                }
                autoComplete={
                  authMode === "signup" ? "new-password" : "current-password"
                }
              />
            </label>

            <button className="auth-submit" type="submit" disabled={authLoading}>
              {authLoading
                ? "Please wait..."
                : authMode === "signup"
                ? "Create account →"
                : "Login →"}
            </button>
          </form>

          <p className="auth-switch">
            {authMode === "signup"
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "signup" ? "login" : "signup");
                setAuthError("");
              }}
            >
              {authMode === "signup" ? "Login" : "Sign up"}
            </button>
          </p>

          <p className="auth-footer">✦ Powered by Gemini AI</p>
        </div>
      </main>
    );
  }

  return (
    <main className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">✦</div>
          <span>nova<span className="brand-light">.ai</span></span>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            ✕
          </button>
        </div>

        <button className="new-chat" onClick={newChat}>
          <span>＋</span> New conversation
        </button>

        <div className="sidebar-section">
          <p className="section-label">WORKSPACE</p>

          <button
            className={`sidebar-item ${activeView === "assistant" ? "active" : ""}`}
            onClick={() => {
              setActiveView("assistant");
              setSidebarOpen(false);
            }}
          >
            <span>◈</span> AI Assistant
          </button>

          <button
            className={`sidebar-item ${activeView === "explore" ? "active" : ""}`}
            onClick={openExplore}
          >
            <span>⌘</span> Explore AI
          </button>
        </div>

        <div className="sidebar-section sidebar-history">
          <p className="section-label">CHAT HISTORY</p>

          {historyLoading ? (
            <p className="empty-history">Loading chats...</p>
          ) : conversations.length > 0 ? (
            <div className="history-list">
              {conversations.map((chat) => (
                <div
                  className={`history-item ${
                    conversationId === chat._id ? "active" : ""
                  }`}
                  key={chat._id}
                >
                  <button
                    className="history-open"
                    onClick={() => openConversation(chat._id)}
                    title={chat.title}
                  >
                    <span>◌</span>
                    <span className="history-title">{chat.title}</span>
                  </button>

                  <div className="history-actions">
                    <button
                      onClick={() => renameConversation(chat)}
                      title="Rename"
                    >
                      ✎
                    </button>

                    <button
                      onClick={() => deleteConversation(chat._id)}
                      title="Delete"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-history">Your conversations will appear here.</p>
          )}
        </div>

        <div className="sidebar-card">
          <div className="sidebar-card-icon">✧</div>
          <strong>Meet your AI companion</strong>
          <p>Ask questions, learn new skills and turn ideas into reality.</p>
        </div>

        <div className="sidebar-footer">
          <div className="profile-avatar">
            {user.name?.charAt(0).toUpperCase()}
          </div>

          <div className="profile-info">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>

          <button
            type="button"
            className="sidebar-logout-button"
            onClick={logout}
            title="Logout"
            aria-label="Logout"
          >
            <span>↗</span> Logout
          </button>
        </div>
      </aside>

      <section className="chat-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
            >
              ☰
            </button>

            <div>
              <span className="topbar-title">
                {activeView === "explore" ? "Explore AI" : "AI Assistant"}
              </span>
              <span className="topbar-subtitle">
                Welcome, {user.name}
              </span>
            </div>
          </div>

          <div className="topbar-right">
            <span className="online-status">
              <span className="status-dot"></span>
              Online
            </span>
            <span className="model-label">✦ Gemini AI</span>
          </div>
        </header>

        <div className="conversation">
          {activeView === "explore" ? (
            <div className="explore-page">
              <p className="eyebrow">DISCOVER NOVA AI</p>
              <h1>Explore AI Tools</h1>
              <p className="welcome-copy">
                Choose a tool and let Nova AI help you with your task.
              </p>

              <div className="explore-grid">
                {exploreTools.map((tool) => (
                  <button
                    className="explore-card"
                    key={tool.title}
                    onClick={() => openTool(tool)}
                  >
                    <span className="explore-icon">{tool.icon}</span>
                    <strong>{tool.title}</strong>
                    <small>{tool.description}</small>
                    <span className="suggestion-arrow">↗</span>
                  </button>
                ))}
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon"><span>✦</span></div>
              <p className="eyebrow">YOUR INTELLIGENT AI COMPANION</p>

              <h1>
                Ideas start here.
                <br />
                <span>Let's explore together.</span>
              </h1>

              <p className="welcome-copy">
                Your personal space to think, create, learn and solve
                problems. What would you like to discover today?
              </p>

              <div className="suggestion-heading">
                <span>TRY ASKING</span>
                <span>✧ QUICK PROMPTS</span>
              </div>

              <div className="suggestions">
                {suggestions.map((item) => (
                  <button
                    key={item.title}
                    onClick={() => sendMessage(null, item.text)}
                  >
                    <span className="suggestion-icon">{item.icon}</span>
                    <span className="suggestion-content">
                      <strong>{item.title}</strong>
                      <small>{item.text}</small>
                    </span>
                    <span className="suggestion-arrow">↗</span>
                  </button>
                ))}
              </div>

              <div className="welcome-bottom">
                <span>✦</span> Powered by Gemini AI
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message, index) => (
                <article
                  className={`message ${message.role}`}
                  key={`${index}-${message.role}`}
                >
                  <div className={`avatar ${message.role}`}>
                    {message.role === "user" ? user.name?.charAt(0).toUpperCase() : "✦"}
                  </div>

                  <div className="message-content">
                    <div className="message-heading">
                      <strong>
                        {message.role === "user" ? "You" : "Nova AI"}
                      </strong>

                      {message.role === "assistant" && (
                        <span className="ai-badge">AI</span>
                      )}
                    </div>

                    <p>{message.text}</p>

                    {message.role === "assistant" && (
                      <button
                        className="copy-button"
                        onClick={() => copyMessage(message.text, index)}
                      >
                        {copiedIndex === index ? "✓ Copied" : "▢ Copy"}
                      </button>
                    )}
                  </div>
                </article>
              ))}

              {loading && (
                <div className="typing">
                  <div className="avatar assistant">✦</div>
                  <div>
                    <strong>Nova AI is thinking</strong>
                    <div className="typing-dots">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="composer-wrap">
          {error && <p className="error">⚠ {error}</p>}

          <form className="composer" onSubmit={sendMessage}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Nova AI..."
              rows={1}
              disabled={loading}
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              {loading ? "..." : "↑"}
            </button>
          </form>

          <p className="disclaimer">
            ✦ Nova AI can make mistakes. Verify important information.
          </p>
        </div>
      </section>
    </main>
  );
}
