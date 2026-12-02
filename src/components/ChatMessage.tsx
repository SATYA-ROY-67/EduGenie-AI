import { memo, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { User, Sparkles, Wand2, Copy, Check, RotateCcw, Pencil, X, CornerDownLeft } from "lucide-react";
import MarkdownMessage from "@/components/chat/MarkdownMessage";
import { copyText } from "@/lib/clipboard";

export type Message = {
  role: "user" | "assistant";
  content: string;
  /** Set when the student pressed Stop before the answer finished. */
  stopped?: boolean;
};

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
  /** Shown on the latest answer: ask again for a fresh answer. */
  onRegenerate?: () => void;
  /** Shown on questions: change the question and ask again from there. */
  onEdit?: (newText: string) => void;
  /** Hide actions while another answer is streaming. */
  busy?: boolean;
}

const ActionButton = ({
  onClick,
  label,
  children,
}: {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    title={label}
    aria-label={label}
    className="flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    {children}
  </button>
);

const ChatMessage = ({ message, isStreaming, onRegenerate, onEdit, busy }: ChatMessageProps) => {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const editRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing && editRef.current) {
      const el = editRef.current;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      el.style.height = "auto";
      el.style.height = el.scrollHeight + "px";
    }
  }, [editing, draft]);

  const onCopy = async () => {
    if (await copyText(message.content)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const submitEdit = () => {
    const text = draft.trim();
    if (!text || !onEdit) return;
    setEditing(false);
    if (text !== message.content) onEdit(text);
  };

  const showActions = !isStreaming && !busy && message.content && !editing;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={`group/msg px-4 py-6 ${isUser ? "" : "bg-card/50"}`}
    >
      <div className="mx-auto max-w-3xl flex gap-4">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${
            isUser
              ? "gradient-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground"
          }`}
        >
          {isUser ? <User className="h-4 w-4" /> : <Wand2 className="h-4 w-4" />}
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <div className="mb-1.5 flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              {isUser ? "You" : "EduGenie AI"}
            </span>
            {!isUser && (
              <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                <Sparkles className="h-2.5 w-2.5" />
                AI
              </span>
            )}
          </div>

          {isUser && editing ? (
            <div className="rounded-xl border border-primary/30 bg-popover p-2 shadow-sm">
              <textarea
                ref={editRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submitEdit();
                  } else if (e.key === "Escape") {
                    setEditing(false);
                    setDraft(message.content);
                  }
                }}
                rows={1}
                className="w-full resize-none bg-transparent px-2 py-1 text-sm outline-none"
              />
              <div className="mt-1 flex justify-end gap-1.5">
                <button
                  onClick={() => {
                    setEditing(false);
                    setDraft(message.content);
                  }}
                  className="flex h-7 items-center gap-1 rounded-lg bg-secondary px-2.5 text-[11px] font-medium text-secondary-foreground hover:bg-secondary/80"
                >
                  <X className="h-3 w-3" /> Cancel
                </button>
                <button
                  onClick={submitEdit}
                  disabled={!draft.trim()}
                  className="flex h-7 items-center gap-1 rounded-lg gradient-primary px-2.5 text-[11px] font-semibold text-primary-foreground disabled:opacity-40"
                >
                  <CornerDownLeft className="h-3 w-3" /> Send again
                </button>
              </div>
            </div>
          ) : isUser ? (
            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground sm:text-[15px]">
              {message.content}
            </p>
          ) : (
            <>
              {message.content && (
                <MarkdownMessage content={message.content} streaming={isStreaming} />
              )}
              {isStreaming && !message.content && (
                <div className="flex items-center gap-2 py-1" aria-live="polite">
                  <div className="flex items-center gap-1.5">
                    {[0, 0.15, 0.3].map((delay) => (
                      <motion.div
                        key={delay}
                        animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                        transition={{ repeat: Infinity, duration: 0.8, delay }}
                        className="h-2 w-2 rounded-full bg-primary/60"
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">Soch raha hoon…</span>
                </div>
              )}
              {message.stopped && !isStreaming && (
                <p className="mt-2 text-[11px] italic text-muted-foreground">
                  Answer beech mein rok diya gaya.
                </p>
              )}
            </>
          )}

          {showActions && (
            <div
              className={`-ml-2 mt-2 flex items-center gap-0.5 transition-opacity ${
                isUser
                  ? "opacity-100 sm:opacity-0 sm:group-hover/msg:opacity-100 sm:focus-within:opacity-100"
                  : "opacity-100"
              }`}
            >
              <ActionButton onClick={onCopy} label={copied ? "Copied" : "Copy"}>
                {copied ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
              </ActionButton>
              {isUser && onEdit && (
                <ActionButton
                  onClick={() => {
                    setDraft(message.content);
                    setEditing(true);
                  }}
                  label="Edit"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Edit</span>
                </ActionButton>
              )}
              {!isUser && onRegenerate && (
                <ActionButton onClick={onRegenerate} label="Regenerate">
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Regenerate</span>
                </ActionButton>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default memo(ChatMessage);
