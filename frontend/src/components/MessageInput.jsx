import { useRef } from "react";
import { ArrowUp } from "lucide-react";

const MessageInput = ({ value, onChange, onSend, disabled }) => {
  const textareaRef = useRef(null);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !disabled) onSend();
    }
  };

  const handleChange = (e) => {
    onChange(e.target.value);
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    }
  };

  return (
    <div className="composer-wrap">
      <div className="composer">
        <textarea
          ref={textareaRef}
          rows={1}
          placeholder="Describe what you want to build... e.g. 'Build a REST API for a blog with auth'"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
        />
        <button
          className="send-btn"
          onClick={onSend}
          disabled={disabled || !value.trim()}
          aria-label="Send message"
        >
          <ArrowUp size={18} />
        </button>
      </div>
      <div className="composer-hint">
        AI Code Studio can make mistakes. Review generated code before deploying.
      </div>
    </div>
  );
};

export default MessageInput;
