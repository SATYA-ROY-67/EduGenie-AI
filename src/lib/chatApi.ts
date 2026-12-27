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

/** Text of one "data: {...}" line, or null when the line carries no text. */
function deltaOf(line: string): string | null {
  if (!line.startsWith("data:")) return null;
  const data = line.slice(5).trim();
  if (!data || data === "[DONE]") return null;
  try {
    return JSON.parse(data).choices?.[0]?.delta?.content || null;
  } catch {
    return null; // a broken event should not end the whole answer
  }
}

/**
 * Read an OpenAI-style Server-Sent Events body and report text as it arrives.
 * A network chunk can end anywhere, even inside a character or a JSON string,
 * so only complete lines are parsed and the rest waits for the next chunk.
 */
export async function readAnswerStream(body: ReadableStream<Uint8Array>, onDelta: (chunk: string) => void) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const flush = (lines: string[]) => {
    for (const line of lines) {
      const text = deltaOf(line);
      if (text) onDelta(text);
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = done ? "" : (lines.pop() ?? "");
    flush(lines);
    if (done) return;
  }
}

async function postForStream(
  fn: string,
  token: string,
  payload: unknown,
  { onDelta, onError, signal }: Omit<StreamArgs, "payload">,
) {
  const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${fn}`, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!resp.ok || !resp.body) {
    onError?.(resp.status, await resp.json().catch(() => undefined));
    return;
  }
  await readAnswerStream(resp.body, onDelta);
}

/** Stream an answer for the signed-in student. */
export async function streamChat({ payload, ...handlers }: StreamArgs) {
  // Send the signed-in user's token so the server can apply their daily limit.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  await postForStream(
    "chat",
    session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    payload,
    handlers,
  );
}

/** Stream an answer on the /demo page, where nobody is logged in. */
export async function streamDemo({ messages, ...handlers }: Omit<StreamArgs, "payload"> & { messages: Message[] }) {
  await postForStream(
    "demo-chat",
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { messages: messages.map(({ role, content }) => ({ role, content })) },
    handlers,
  );
}
