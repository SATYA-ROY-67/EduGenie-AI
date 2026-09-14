import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { User, Sparkles, Wand2 } from "lucide-react";

export type Message = {
  role: "user" | "assistant";
  content: string;
};

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
}

const ChatMessage = ({ message, isStreaming }: ChatMessageProps) => {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={`px-4 py-6 ${isUser ? "" : "bg-card/50"}`}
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
          <div className="prose prose-sm max-w-none text-foreground prose-headings:font-display prose-headings:text-foreground prose-headings:font-semibold prose-strong:text-foreground prose-code:rounded-lg prose-code:bg-secondary prose-code:px-1.5 prose-code:py-0.5 prose-code:text-sm prose-code:text-secondary-foreground prose-pre:bg-secondary prose-pre:rounded-xl prose-li:marker:text-primary prose-a:text-primary">
            <ReactMarkdown>{message.content}</ReactMarkdown>
            {isStreaming && !message.content && (
              <div className="flex items-center gap-1.5 py-1">
                <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="h-2 w-2 rounded-full bg-primary/60" />
                <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.15 }} className="h-2 w-2 rounded-full bg-primary/60" />
                <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.3 }} className="h-2 w-2 rounded-full bg-primary/60" />
              </div>
            )}
            {isStreaming && message.content && (
              <motion.span
                animate={{ opacity: [1, 0] }}
                transition={{ repeat: Infinity, duration: 0.7 }}
                className="inline-block h-5 w-1 bg-primary ml-0.5 align-middle rounded-full"
              />
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ChatMessage;
