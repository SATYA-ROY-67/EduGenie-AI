import { memo, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Copy, Check, RotateCcw, Pencil, X, CornerDownLeft } from "lucide-react";
import MarkdownMessage from "@/components/chat/MarkdownMessage";
import Icon3D from "@/components/fx/Icon3D";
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
    className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
      className="group/msg px-4 py-4 sm:px-5"
    >
      <div className={`mx-auto flex max-w-3xl gap-3 sm:gap-4 ${isUser ? "justify-end" : ""}`}>
        {!isUser && (
          <Icon3D
            name="face"
            className={`h-10 w-10 shrink-0 sm:h-12 sm:w-12 ${isStreaming ? "bob-fast" : ""}`}
          />
        )}

        <div className={`min-w-0 ${isUser ? `max-w-[88%] sm:max-w-[80%] ${editing ? "flex-1" : ""}` : "flex-1 pt-1"}`}>
          <span className="sr-only">{isUser ? "You said:" : "EduGenie said:"}</span>

          {isUser && editing ? (
            <div className="slab rounded-3xl p-3">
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
                className="w-full resize-none bg-transparent px-2 py-1 text-base outline-none"
              />
              <div className="mt-1 flex justify-end gap-1.5">
                <button
                  onClick={() => {
                    setEditing(false);
                    setDraft(message.content);
                  }}
                  className="key key-sm flex h-9 items-center gap-1 rounded-xl px-3 text-sm font-medium"
                >
                  <X className="h-3 w-3" /> Cancel
                </button>
                <button
                  onClick={submitEdit}
                  disabled={!draft.trim()}
                  className="key key-sm key-gold flex h-9 items-center gap-1 rounded-xl px-3 text-sm font-semibold"
                >
                  <CornerDownLeft className="h-3 w-3" /> Send again
                </button>
              </div>
            </div>
          ) : isUser ? (
            <p className="field field-peacock whitespace-pre-wrap break-words rounded-3xl rounded-br-lg px-5 pb-3.5 pt-2.5 text-base leading-relaxed text-white">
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
                        className="h-2 w-2 rounded-full bg-primary"
                      />
                    ))}
                  </div>
                  <span className="text-base text-muted-foreground">Soch raha hoon…</span>
                </div>
              )}
              {message.stopped && !isStreaming && (
                <p className="mt-2 text-sm italic text-muted-foreground">
                  Answer beech mein rok diya gaya.
                </p>
              )}
            </>
          )}

          {showActions && (
            <div
              className={`mt-2 flex items-center gap-0.5 transition-opacity ${
                isUser
                  ? "justify-end opacity-100 sm:opacity-0 sm:group-hover/msg:opacity-100 sm:focus-within:opacity-100"
                  : "-ml-2.5 opacity-100"
              }`}
            >
              <ActionButton onClick={onCopy} label={copied ? "Copied" : "Copy"}>
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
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
