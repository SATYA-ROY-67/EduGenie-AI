import { motion, AnimatePresence } from "framer-motion";
import type { ReactNode } from "react";
import { Plus, Trash2, MessageSquare, Sparkles, X } from "lucide-react";
import type { Conversation } from "@/hooks/useChatHistory";
import { getMode } from "@/lib/modes";

interface ChatHistorySidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  open: boolean;
  onClose: () => void;
  /** Optional content at the top of the footer (e.g. the signed-in account). */
  footerSlot?: ReactNode;
}

const ChatHistorySidebar = ({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onClearAll,
  open,
  onClose,
  footerSlot,
}: ChatHistorySidebarProps) => {
  const content = (
    <div className="flex h-full w-72 flex-col border-r bg-sidebar/80 backdrop-blur-xl">
      {/* Brand */}
      <div className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary shadow-glow">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-display text-sm font-bold leading-none text-sidebar-foreground">
              EduGenie AI
            </h1>
            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              Study Companion
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* New chat */}
      <div className="px-3">
        <button
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl gradient-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          New chat
        </button>
      </div>

      {/* History list */}
      <div className="mt-4 flex-1 overflow-y-auto px-2 pb-2">
        <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Recent
        </p>
        {conversations.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            No conversations yet.
            <br />
            Start one to see it here.
          </div>
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => {
              const isActive = c.id === activeId;
              const mode = getMode(c.mode);
              return (
                <li key={c.id}>
                  <div
                    className={`group flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "hover:bg-sidebar-accent/60"
                    }`}
                  >
                    <button
                      onClick={() => onSelect(c.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="text-sm" aria-hidden>
                        {mode.short}
                      </span>
                      <span className="truncate text-xs font-medium">
                        {c.title}
                      </span>
                    </button>
                    <button
                      onClick={() => onDelete(c.id)}
                      aria-label="Delete chat"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Footer */}
      <div className="border-t p-3">
        {footerSlot}
        <button
          onClick={onClearAll}
          disabled={conversations.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary px-3 py-2 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary/80 disabled:opacity-40"
        >
          <Trash2 className="h-3 w-3" />
          Clear all chats
        </button>
        <p className="mt-3 flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
          <MessageSquare className="h-2.5 w-2.5" />
          History saved locally on this device
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop static sidebar */}
      <aside className="hidden lg:block">{content}</aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm lg:hidden"
              onClick={onClose}
            />
            <motion.aside
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: "spring", stiffness: 400, damping: 40 }}
              className="fixed inset-y-0 left-0 z-50 lg:hidden"
            >
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default ChatHistorySidebar;