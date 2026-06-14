import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Menu, X } from "lucide-react";
import api from "../api/client.js";
import Sidebar from "../components/Sidebar.jsx";
import ChatMessage from "../components/ChatMessage.jsx";
import MessageInput from "../components/MessageInput.jsx";

const SUGGESTIONS = [
  {
    label: "Full-stack SaaS starter",
    text: "Build a full-stack SaaS starter with React frontend, Express backend, JWT auth, and MongoDB.",
  },
  {
    label: "REST API with auth",
    text: "Create a production-ready REST API for a blog with user authentication, posts, and comments.",
  },
  {
    label: "E-commerce product page",
    text: "Build a responsive e-commerce product listing page in React with a shopping cart.",
  },
  {
    label: "Debug my code",
    text: "Explain how to set up a debugging workflow for a Node.js + Express application.",
  },
];

const Chat = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [currentTitle, setCurrentTitle] = useState("");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const scrollRef = useRef(null);

  // ======================
  // LOAD CONVERSATIONS
  // ======================
  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get("/chat/conversations");

      if (data?.success) {
        setConversations(data.conversations || []);
      }
    } catch (err) {
      console.error("Failed to load conversations", err);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // ======================
  // LOAD SINGLE CHAT
  // ======================
  useEffect(() => {
    const loadConversation = async () => {
      if (!conversationId) {
        setMessages([]);
        setCurrentTitle("");
        return;
      }

      try {
        const { data } = await api.get(`/chat/conversations/${conversationId}`);

        if (data?.success) {
          setMessages(data.conversation?.messages || []);
          setCurrentTitle(data.conversation?.title || "");
        } else {
          navigate("/chat");
        }
      } catch (err) {
        console.error("Failed to load conversation", err);
        navigate("/chat");
      }
    };

    loadConversation();
  }, [conversationId, navigate]);

  // ======================
  // AUTO SCROLL
  // ======================
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  // ======================
  // ACTIONS
  // ======================
  const handleNewChat = () => {
    setSidebarOpen(false);
    navigate("/chat");
  };

  const handleSelect = (id) => {
    setSidebarOpen(false);
    navigate(`/chat/${id}`);
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/chat/conversations/${id}`);

      setConversations((prev) => prev.filter((c) => c._id !== id));

      if (id === conversationId) {
        navigate("/chat");
      }
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  // ======================
  // SEND MESSAGE
  // ======================
  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;

    setError("");
    setInput("");
    setSending(true);

    // user message
    setMessages((prev) => [...prev, { role: "user", content: text }]);

    try {
      const { data } = await api.post("/chat/message", {
        conversationId: conversationId || undefined,
        message: text,
      });

      // ❗ safety check
      if (!data?.success) {
        throw new Error(data?.message || "AI error");
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply || "No response" },
      ]);

      if (data.title) {
        setCurrentTitle(data.title);
      }

      if (!conversationId && data.conversationId) {
        navigate(`/chat/${data.conversationId}`, { replace: true });
      }

      await loadConversations();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Something went wrong. Please try again."
      );

      // rollback user message
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setSending(false);
    }
  };

  // ======================
  // UI
  // ======================
  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        conversations={conversations}
        activeId={conversationId}
        onNewChat={handleNewChat}
        onSelect={handleSelect}
        onDelete={handleDelete}
        open={sidebarOpen}
      />

      <div className="chat-main">
        <div className="chat-topbar">
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen((o) => !o)}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <span className="conversation-title">
            {currentTitle || "New chat"}
          </span>

          <span className="model-badge">AI MODE</span>
        </div>

        <div className="chat-scroll" ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="logo-mark">AI</div>
              <h2>What are we building today?</h2>

              <div className="suggestion-grid">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s.label}
                    className="suggestion-card"
                    onClick={() => setInput(s.text)}
                  >
                    <span className="label">{s.label}</span>
                    {s.text}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="chat-messages">
              {messages.map((m, idx) => (
                <ChatMessage
                  key={idx}
                  role={m.role}
                  content={m.content}
                />
              ))}

              {sending && (
                <div className="message-row assistant">
                  <div className="message-avatar">AI</div>
                  <div className="typing-indicator">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {error && <div className="chat-error">{error}</div>}

        <MessageInput
          value={input}
          onChange={setInput}
          onSend={handleSend}
          disabled={sending}
        />
      </div>
    </div>
  );
};

export default Chat;