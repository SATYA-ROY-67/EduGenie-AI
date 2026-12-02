import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Menu, Trash2, Wand2, ArrowDown } from "lucide-react";
import ChatMessage, { type Message } from "@/components/ChatMessage";
import ChatInput from "@/components/ChatInput";
import ModelConfigPanel, { type ModelConfig } from "@/components/ModelConfigPanel";
import WelcomeScreen from "@/components/WelcomeScreen";
import ModeSelector from "@/components/ModeSelector";
import ChatHistorySidebar from "@/components/ChatHistorySidebar";
import { toast } from "sonner";
import { useChatHistory } from "@/hooks/useChatHistory";
import { getMode, type ChatMode } from "@/lib/modes";
import { streamChat } from "@/lib/chatApi";
import { useUsage, formatResetTime } from "@/hooks/useUsage";
import UsageBadge from "@/components/usage/UsageBadge";
import LimitReachedDialog from "@/components/usage/LimitReachedDialog";
import AccountFooter from "@/components/auth/AccountFooter";
import { useNavigate } from "react-router-dom";
import ThemeToggle from "@/components/chat/ThemeToggle";
import { useStickToBottom } from "@/hooks/useStickToBottom";

const DEFAULT_CONFIG: ModelConfig = { temperature: 0.5, topP: 0.9 };

const Index = () => {
  const history = useChatHistory();
  const [isLoading, setIsLoading] = useState(false);
  const [config, setConfig] = useState<ModelConfig>(DEFAULT_CONFIG);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { usage, setUsage, refresh: refreshUsage, limitReached } = useUsage();
  const [limitDialogOpen, setLimitDialogOpen] = useState(false);
  const navigate = useNavigate();
  const abortRef = useRef<AbortController | null>(null);

  const messages: Message[] = useMemo(() => history.active?.messages ?? [], [history.active]);
  const mode: ChatMode = history.active?.mode ?? "chat";
  const modeMeta = useMemo(() => getMode(mode), [mode]);

  // Follow the answer while it streams, unless the student scrolls up to read.
  const { atBottom, scrollToBottom } = useStickToBottom(scrollRef, messages, history.activeId);

  // Stop any answer still streaming when leaving the page.
  useEffect(() => () => abortRef.current?.abort(), []);

  const sendMessage = useCallback(
    /**
     * baseOverride: the conversation to answer from. Used by Edit and Regenerate,
     * which drop the later messages and ask again from an earlier point.
     */
    async (input: string, overrideMode?: ChatMode, baseOverride?: Message[]) => {
      // Quick client-side check for a friendly UI. The server enforces the real limit.
      if (limitReached) {
        setLimitDialogOpen(true);
        return;
      }
      const useMode: ChatMode = overrideMode ?? mode;
      // Create conversation if none active. Keep its id so every write below
      // targets this chat, even before React re-renders with the new activeId.
      let chatId: string;
      if (!history.active) {
        chatId = history.newChat(useMode).id;
      } else {
        chatId = history.active.id;
        if (overrideMode && overrideMode !== mode) {
          history.setMode(overrideMode);
        }
      }
      const setMessages = (msgs: Message[]) => history.setMessagesFor(chatId, msgs);

      const baseMessages: Message[] = baseOverride ?? history.active?.messages ?? [];
      const userMsg: Message = { role: "user", content: input };
      const optimistic = [...baseMessages, userMsg, { role: "assistant" as const, content: "" }];
      setMessages(optimistic);
      setIsLoading(true);
      scrollToBottom();

      const controller = new AbortController();
      abortRef.current = controller;

      // Tokens arrive many times a second. Paint at most once per frame so long
      // answers stay smooth on low-end phones.
      let assistantContent = "";
      let frame: number | null = null;
      const paint = (extra?: Partial<Message>) => {
        if (frame !== null) {
          cancelAnimationFrame(frame);
          frame = null;
        }
        setMessages([
          ...baseMessages,
          userMsg,
          { role: "assistant", content: assistantContent, ...extra },
        ]);
      };
      try {
        await streamChat({
          signal: controller.signal,
          payload: {
            messages: [...baseMessages, userMsg],
            mode: useMode,
            temperature: config.temperature,
            topP: config.topP,
          },
          onDelta: (chunk) => {
            assistantContent += chunk;
            if (frame === null) frame = requestAnimationFrame(() => paint());
          },
          onError: (status, body) => {
            if (status === 429 && body?.error === "daily_limit_reached") {
              if (body.usage) setUsage(body.usage);
              setLimitDialogOpen(true);
            } else if (status === 401) {
              toast.error("Please log in again to continue.");
              navigate("/auth");
            } else if (status === 429) toast.error("Rate limit exceeded. Please wait a moment.");
            else if (status === 402) toast.error("AI credits exhausted. Add funds to continue.");
            else toast.error("Something went wrong. Please try again.");
            // Roll back assistant placeholder if nothing streamed
            if (!assistantContent) {
              setMessages([...baseMessages, userMsg]);
            }
          },
        });
        if (assistantContent) paint();
      } catch (e) {
        if (controller.signal.aborted) {
          // Student pressed Stop: keep what arrived so far.
          if (assistantContent) paint({ stopped: true });
          else setMessages([...baseMessages, userMsg]);
        } else {
          console.error(e);
          if (assistantContent) paint();
          else {
            toast.error("Network error. Please check your connection.");
            setMessages([...baseMessages, userMsg]);
          }
        }
      } finally {
        if (frame !== null) cancelAnimationFrame(frame);
        if (abortRef.current === controller) abortRef.current = null;
        setIsLoading(false);
        refreshUsage();
      }
    },
    [config, history, mode, limitReached, setUsage, refreshUsage, navigate, scrollToBottom],
  );

  const stopStreaming = useCallback(() => abortRef.current?.abort(), []);

  /** Ask the last question again for a fresh answer. */
  const regenerate = useCallback(() => {
    const lastUser = messages.map((m) => m.role).lastIndexOf("user");
    if (lastUser === -1 || isLoading) return;
    sendMessage(messages[lastUser].content, undefined, messages.slice(0, lastUser));
  }, [messages, isLoading, sendMessage]);

  /** Change an earlier question and ask again from there. */
  const editAndResend = useCallback(
    (index: number, text: string) => {
      if (isLoading) return;
      sendMessage(text, undefined, messages.slice(0, index));
    },
    [messages, isLoading, sendMessage],
  );

  const handleNewChat = () => {
    abortRef.current?.abort();
    history.newChat(mode);
    setSidebarOpen(false);
  };

  const handleSelect = (id: string) => {
    if (id !== history.activeId) abortRef.current?.abort();
    history.setActiveId(id);
    setSidebarOpen(false);
  };

  const handleClearActive = () => {
    if (!history.active) return;
    history.setMessages([]);
  };

  const handleModeChange = (m: ChatMode) => {
    if (!history.active) {
      history.newChat(m);
    } else {
      history.setMode(m);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <ChatHistorySidebar
        conversations={history.conversations}
        activeId={history.activeId}
        onSelect={handleSelect}
        onNew={handleNewChat}
        onDelete={history.deleteChat}
        onRename={history.renameChat}
        onClearAll={history.clearAll}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        footerSlot={<AccountFooter plan={usage?.plan} />}
      />
      <LimitReachedDialog open={limitDialogOpen} onOpenChange={setLimitDialogOpen} usage={usage} />

      <div className="relative flex h-full min-w-0 flex-1 flex-col">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-32 left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-primary/[0.04] blur-3xl" />
          <div className="absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-accent/[0.04] blur-3xl" />
        </div>

        {/* Header */}
        <header className="relative z-10 flex items-center justify-between border-b bg-background/70 px-3 py-3 backdrop-blur-xl sm:px-5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl gradient-primary shadow-sm">
                <Wand2 className="h-4 w-4 text-primary-foreground" />
              </div>
              <h1 className="font-display text-sm font-bold leading-none text-foreground whitespace-nowrap">
                EduGenie AI
              </h1>
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              <span className="text-base" aria-hidden>
                {modeMeta.short}
              </span>
              <div>
                <h2 className="font-display text-sm font-bold leading-none text-foreground">
                  {modeMeta.label} mode
                </h2>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {modeMeta.description}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                onClick={handleClearActive}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-secondary px-3 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
                title="Clear messages in this chat"
              >
                <Trash2 className="h-3 w-3" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
            <ThemeToggle />
            <UsageBadge usage={usage} onClick={limitReached ? () => setLimitDialogOpen(true) : undefined} />
            <ModelConfigPanel config={config} onChange={setConfig} />
          </div>
        </header>

        {/* Mode selector */}
        <div className="relative z-10 mx-auto w-full max-w-3xl px-3 pt-3 sm:px-5">
          <ModeSelector value={mode} onChange={handleModeChange} />
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="edu-scroll relative z-10 flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <WelcomeScreen
              onSuggestionClick={(text, m) => {
                sendMessage(text, m);
              }}
            />
          ) : (
            <div>
              {messages.map((msg, i) => {
                const isLast = i === messages.length - 1;
                return (
                  <ChatMessage
                    key={i}
                    message={msg}
                    busy={isLoading}
                    isStreaming={isLoading && isLast && msg.role === "assistant"}
                    onRegenerate={isLast && msg.role === "assistant" ? regenerate : undefined}
                    onEdit={msg.role === "user" ? (text) => editAndResend(i, text) : undefined}
                  />
                );
              })}
              <div className="h-4" />
            </div>
          )}
        </div>

        {/* Input */}
        <div className="relative z-10">
          {!atBottom && messages.length > 0 && (
            <button
              onClick={() => scrollToBottom("smooth")}
              aria-label="Scroll to latest message"
              className="absolute -top-12 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border bg-popover text-muted-foreground shadow-lg transition-colors animate-in fade-in-0 zoom-in-95 hover:text-foreground"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}
          {limitReached && (
            <div className="mx-auto w-full max-w-3xl px-4 pt-3">
              <button
                onClick={() => setLimitDialogOpen(true)}
                className="w-full rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2 text-center text-xs text-destructive transition-colors hover:bg-destructive/10"
              >
                Aaj ke free messages khatam. They reset at {formatResetTime(usage?.resets_at)}.
              </button>
            </div>
          )}
          <ChatInput
            onSend={(text) => sendMessage(text)}
            disabled={isLoading}
            isStreaming={isLoading}
            onStop={stopStreaming}
            placeholder={modeMeta.placeholder}
          />
        </div>
      </div>
    </div>
  );
};

export default Index;
