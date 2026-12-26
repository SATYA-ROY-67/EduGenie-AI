import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Menu, Trash2, ArrowDown } from "lucide-react";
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
import StudyToolsNav from "@/components/study/StudyToolsNav";
import { useNavigate } from "react-router-dom";
import ThemeToggle from "@/components/chat/ThemeToggle";
import Icon3D from "@/components/fx/Icon3D";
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
  const { atBottom, scrollToBottom } = useStickToBottom(
    scrollRef,
    messages,
    history.activeId,
    messages.length > 0,
  );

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
            retry: baseOverride !== undefined,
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
        footerSlot={
          <>
            <StudyToolsNav />
            <AccountFooter plan={usage?.plan} />
          </>
        }
      />
      <LimitReachedDialog open={limitDialogOpen} onOpenChange={setLimitDialogOpen} usage={usage} />

      <div className="relative flex h-full min-w-0 flex-1 flex-col">
        {/* Header: modes sit in the bar on wide screens and get their own row below that. */}
        <header className="relative z-20 flex items-center justify-between gap-3 px-3 pt-3 sm:px-5">
          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="key key-sm flex h-10 w-10 items-center justify-center rounded-xl"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Icon3D name="face" className="h-10 w-10" />
            <p className="hidden font-display text-xl font-bold sm:block">EduGenie AI</p>
          </div>
          <p className="hidden min-w-0 truncate text-sm text-muted-foreground lg:block xl:hidden">{modeMeta.description}</p>
          <div className="hidden min-w-0 xl:block">
            <ModeSelector value={mode} onChange={handleModeChange} />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {messages.length > 0 && (
              <button
                onClick={handleClearActive}
                className="key key-sm flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold"
                title="Clear messages in this chat"
                aria-label="Clear messages in this chat"
              >
                <Trash2 className="h-4 w-4" />
                <span className="hidden sm:inline xl:hidden 2xl:inline">Clear</span>
              </button>
            )}
            <ThemeToggle />
            <UsageBadge usage={usage} onClick={limitReached ? () => setLimitDialogOpen(true) : undefined} />
            <ModelConfigPanel config={config} onChange={setConfig} />
          </div>
        </header>

        <div className="relative z-10 mx-auto w-full max-w-4xl px-3 pt-2 sm:px-5 xl:hidden">
          <ModeSelector value={mode} onChange={handleModeChange} />
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="edu-scroll relative z-10 mt-2 flex-1 overflow-y-auto overflow-x-hidden">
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
              className="slab absolute -top-12 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}
          {limitReached && (
            <div className="mx-auto w-full max-w-3xl px-4 pt-3">
              <button
                onClick={() => setLimitDialogOpen(true)}
                className="w-full rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2 text-center text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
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
