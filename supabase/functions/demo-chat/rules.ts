// What a visitor without an account may send. Pure functions, tested in Vitest.

export const MAX_QUESTION_CHARS = 400;
const MAX_ANSWER_CHARS = 2500;
const MAX_MESSAGES = 5;

export interface DemoMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Keep only the last few well-formed messages. Returns null when there is no
 * usable question, or when the question is too long for the demo.
 */
export function cleanDemoMessages(raw: unknown): DemoMessage[] | null {
  if (!Array.isArray(raw)) return null;
  const messages: DemoMessage[] = [];
  for (const item of raw.slice(-MAX_MESSAGES)) {
    const { role, content } = (item ?? {}) as { role?: unknown; content?: unknown };
    // "system" is dropped on purpose, so a visitor can't replace our prompt.
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") continue;
    const text = content.trim();
    if (!text) continue;
    if (role === "user" && text.length > MAX_QUESTION_CHARS) return null;
    messages.push({ role, content: text.slice(0, MAX_ANSWER_CHARS) });
  }
  return messages.at(-1)?.role === "user" ? messages : null;
}

/**
 * A visitor id that changes every day and can't be turned back into an IP
 * address without the server's secret.
 */
export async function visitorId(ip: string, day: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`${day}|${ip}`));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
