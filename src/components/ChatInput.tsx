import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Square } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
  /** While an answer streams, the send button becomes a Stop button. */
  isStreaming?: boolean;
  onStop?: () => void;
}

const ChatInput = ({ onSend, disabled, placeholder, isStreaming, onStop }: ChatInputProps) => {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      // Empty: stay one row, so a long placeholder can't stretch the box.
      if (input) textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 160) + "px";
    }
  }, [input]);

  // "/" focuses the box from anywhere; Esc stops a streaming answer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        textareaRef.current?.focus();
      } else if (e.key === "Escape" && isStreaming && onStop) {
        onStop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isStreaming, onStop]);

  // Put the cursor back in the box when an answer finishes.
  useEffect(() => {
    if (!disabled && !isStreaming && window.matchMedia("(pointer: fine)").matches) {
      textareaRef.current?.focus({ preventScroll: true });
    }
  }, [disabled, isStreaming]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || disabled || isStreaming) return;
    onSend(trimmed);
    setInput("");
  };

  return (
    <div className="px-3 pb-3 pt-3 sm:px-5">
      <div className="mx-auto max-w-3xl">
        <div className="slab flex items-end gap-2 rounded-[1.6rem] p-2 pl-3 ring-inset transition-shadow focus-within:ring-[2.5px] focus-within:ring-ring">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={placeholder ?? "Ask EduGenie anything about your studies…"}
            rows={1}
            disabled={disabled && !isStreaming}
            className="min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground disabled:opacity-50"
          />
          {isStreaming && onStop ? (
            <button
              onClick={onStop}
              title="Stop (Esc)"
              aria-label="Stop generating"
              className="key key-sm key-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={disabled || !input.trim()}
              aria-label="Send message"
              className="key key-sm key-gold flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            >
              {disabled ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </button>
          )}
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          EduGenie AI can make mistakes. Always verify important information.
          <span className="hidden sm:inline"> · Press / to type, Shift+Enter for a new line</span>
        </p>
      </div>
    </div>
  );
};

export default ChatInput;
