import type { Message } from "@/components/ChatMessage";
import type { ChatMode } from "@/lib/modes";
import { supabase } from "@/integrations/supabase/client";

export interface ChatPayload {
  messages: Message[];
  mode: ChatMode;
  temperature: number;
  topP: number;
  /** Regenerate / Edit: free for now, does not use a daily message. */
  retry?: boolean;
}

export interface ChatErrorBody {
  error?: string;
  message?: string;
  usage?: {
    plan: string;
    used: number;
    limit: number;
    remaining: number;
    resets_at: string;
  };
}

export interface StreamArgs {
  payload: ChatPayload;
  onDelta: (chunk: string) => void;
  /** body is the parsed JSON error from the server, when there is one. */
  onError?: (status: number, body?: ChatErrorBody) => void;
  signal?: AbortSignal;
}

/**
 * Stream a chat completion from the EduGenie backend.
 * Parses SSE line-by-line so tokens render the moment they arrive.
 */
export async function streamChat({ payload, onDelta, onError, signal }: StreamArgs) {
  const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

  // Send the signed-in user's token so the server can apply their daily limit.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;

  const resp = await fetch(CHAT_URL, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  if (!resp.ok || !resp.body) {
    let body: ChatErrorBody | undefined;
    try {
      body = await resp.json();
    } catch {
      /* not JSON */
    }
    onError?.(resp.status, body);
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let done = false;

  while (!done) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });

    let idx: number;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;

      const jsonStr = line.slice(6).trim();
      if (jsonStr === "[DONE]") {
        done = true;
        break;
      }
      try {
        const parsed = JSON.parse(jsonStr);
        const content: string | undefined = parsed.choices?.[0]?.delta?.content;
        if (content) onDelta(content);
      } catch {
        // Partial JSON — put back and wait for more.
        buffer = line + "\n" + buffer;
        break;
      }
    }
  }

  // Flush any trailing buffered line
  if (buffer.trim()) {
    for (let raw of buffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (!raw.startsWith("data: ")) continue;
      const jsonStr = raw.slice(6).trim();
      if (jsonStr === "[DONE]") continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const content: string | undefined = parsed.choices?.[0]?.delta?.content;
        if (content) onDelta(content);
      } catch {
        /* ignore */
      }
    }
  }
}