import { useNavigate } from "react-router-dom";
import { Plus, MessageSquare, Trash2, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const Sidebar = ({ conversations, activeId, onNewChat, onSelect, onDelete, open }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <div className="logo-mark">AI</div>
          <span className="brand-name">AI Code Studio</span>
        </div>
        <button className="new-chat-btn" onClick={onNewChat}>
          <Plus size={16} />
          New chat
        </button>
      </div>

      <div className="sidebar-section-label">Recent chats</div>

      <div className="conversation-list">
        {conversations.length === 0 && (
          <div style={{ padding: "8px 10px", fontSize: 13, color: "var(--text-faint)" }}>
            No conversations yet
          </div>
        )}

        {conversations.map((c) => (
          <div
            key={c._id}
            className={`conversation-item ${activeId === c._id ? "active" : ""}`}
            onClick={() => onSelect(c._id)}
          >
            <MessageSquare size={14} />
            <span className="title">{c.title || "New chat"}</span>
            <button
              className="delete-btn"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(c._id);
              }}
              aria-label="Delete conversation"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <div className="user-avatar">{initials}</div>
        <div className="user-info">
          <div className="name">{user?.name}</div>
          <div className="plan">{user?.plan || "free"} plan</div>
        </div>
        <button className="logout-btn" onClick={handleLogout} aria-label="Log out">
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
