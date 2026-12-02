import { useCallback, useEffect, useState } from "react";
import type { Message } from "@/components/ChatMessage";
import type { ChatMode } from "@/lib/modes";

export interface Conversation {
  id: string;
  title: string;
  mode: ChatMode;
  messages: Message[];
  updatedAt: number;
}

const STORAGE_KEY = "edugenie:conversations:v1";

const safeRead = (): Conversation[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const safeWrite = (data: Conversation[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* quota or privacy mode — ignore */
  }
};

const makeId = () =>
  `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const titleFromMessage = (text: string) => {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > 48 ? clean.slice(0, 45) + "…" : clean || "New chat";
};

export const useChatHistory = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Load once
  useEffect(() => {
    const initial = safeRead();
    setConversations(initial);
    if (initial.length > 0) setActiveId(initial[0].id);
  }, []);

  // Persist on change
  useEffect(() => {
    safeWrite(conversations);
  }, [conversations]);

  const active = conversations.find((c) => c.id === activeId) ?? null;

  const newChat = useCallback((mode: ChatMode = "chat") => {
    const conv: Conversation = {
      id: makeId(),
      title: "New chat",
      mode,
      messages: [],
      updatedAt: Date.now(),
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    return conv;
  }, []);

  // Update a conversation by id. Used so callers can write to a chat they just
  // created, before React has re-rendered with the new activeId.
  const updateById = useCallback(
    (id: string | null, updater: (c: Conversation) => Conversation) => {
      setConversations((prev) => {
        if (prev.length === 0 || !id) return prev;
        const idx = prev.findIndex((c) => c.id === id);
        if (idx === -1) return prev;
        const next = [...prev];
        next[idx] = { ...updater(next[idx]), updatedAt: Date.now() };
        // Move to top
        const [item] = next.splice(idx, 1);
        next.unshift(item);
        return next;
      });
    },
    [],
  );

  const updateActive = useCallback(
    (updater: (c: Conversation) => Conversation) => updateById(activeId, updater),
    [activeId, updateById],
  );

  const setMessagesFor = useCallback(
    (id: string, msgs: Message[]) => {
      updateById(id, (c) => {
        const firstUser = msgs.find((m) => m.role === "user");
        const title =
          c.title === "New chat" && firstUser ? titleFromMessage(firstUser.content) : c.title;
        return { ...c, messages: msgs, title };
      });
    },
    [updateById],
  );

  const setMessages = useCallback(
    (msgs: Message[]) => {
      if (activeId) setMessagesFor(activeId, msgs);
    },
    [activeId, setMessagesFor],
  );

  const setMode = useCallback(
    (mode: ChatMode) => {
      updateActive((c) => ({ ...c, mode }));
    },
    [updateActive],
  );

  const deleteChat = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (id === activeId) {
          setActiveId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeId],
  );

  const clearAll = useCallback(() => {
    setConversations([]);
    setActiveId(null);
  }, []);

  return {
    conversations,
    active,
    activeId,
    setActiveId,
    newChat,
    setMessages,
    setMessagesFor,
    setMode,
    deleteChat,
    clearAll,
  };
};