import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Square } from "lucide-react";
import { motion } from "framer-motion";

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
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 160) + "px";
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
    <div className="border-t bg-background/80 backdrop-blur-xl px-4 py-4">
      <div className="mx-auto max-w-3xl">
        <motion.div
          animate={{
            boxShadow: focused
              ? "0 0 0 2px hsl(var(--primary) / 0.2), 0 8px 32px -8px hsl(var(--primary) / 0.15)"
              : "0 1px 3px 0 rgb(0 0 0 / 0.05)",
          }}
          transition={{ duration: 0.2 }}
          className={`flex items-end gap-2 rounded-2xl border bg-popover p-2 transition-colors ${
            focused ? "border-primary/30" : ""
          }`}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={placeholder ?? "Ask EduGenie anything about your studies…"}
            rows={1}
            disabled={disabled && !isStreaming}
            className="flex-1 resize-none bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50"
          />
          {isStreaming && onStop ? (
            <button
              onClick={onStop}
              title="Stop (Esc)"
              aria-label="Stop generating"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-foreground text-background transition-all hover:opacity-85"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={disabled || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl gradient-primary text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {disabled ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          )}
        </motion.div>
        <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
          EduGenie AI can make mistakes. Always verify important information.
          <span className="hidden sm:inline"> · Press / to type, Shift+Enter for a new line</span>
        </p>
      </div>
    </div>
  );
};

export default ChatInput;
