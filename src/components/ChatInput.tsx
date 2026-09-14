import { useState, useRef, useEffect } from "react";
import { Send, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

const ChatInput = ({ onSend, disabled, placeholder }: ChatInputProps) => {
  const [input, setInput] = useState("");
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 160) + "px";
    }
  }, [input]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setInput("");
  };

  return (
    <div className="border-t bg-background/80 backdrop-blur-xl px-4 py-4">
      <div className="mx-auto max-w-3xl">
        <motion.div
          animate={{
            boxShadow: focused
              ? "0 0 0 2px hsl(250 75% 58% / 0.2), 0 8px 32px -8px hsl(250 75% 58% / 0.15)"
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
            disabled={disabled}
            className="flex-1 resize-none bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50"
          />
          <button
            onClick={handleSubmit}
            disabled={disabled || !input.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl gradient-primary text-primary-foreground transition-all hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {disabled ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </motion.div>
        <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
          EduGenie AI can make mistakes. Always verify important information.
        </p>
      </div>
    </div>
  );
};

export default ChatInput;
