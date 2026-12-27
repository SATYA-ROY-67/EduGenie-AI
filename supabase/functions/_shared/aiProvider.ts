// Picks the AI provider for every edge function.
//
// Order: Groq (free tier) → OpenRouter → Lovable AI Gateway. All three speak the
// OpenAI chat-completions format, so callers only need the endpoint, headers,
// model name and any provider-specific body fields.

export interface AiProvider {
  endpoint: string;
  headers: Record<string, string>;
  model: string;
  extraBody: Record<string, unknown>;
}

export interface ProviderOptions {
  /** Overrides the default model of whichever provider is used. */
  model?: string;
  /** Groq counts its daily quota per model, so each function can use its own. */
  groqModel: string;
}

export const NO_PROVIDER_ERROR =
  "No AI provider configured. Set GROQ_API_KEY, OPENROUTER_API_KEY or LOVABLE_API_KEY.";

export function pickProvider(
  env: (name: string) => string | undefined,
  { model: override, groqModel }: ProviderOptions,
): AiProvider | null {
  const auth = (key: string) => ({ Authorization: `Bearer ${key}`, "Content-Type": "application/json" });

  const groq = env("GROQ_API_KEY");
  if (groq) {
    const model = override ?? groqModel;
    return {
      endpoint: "https://api.groq.com/openai/v1/chat/completions",
      headers: auth(groq),
      model,
      // gpt-oss models think before answering; keep it short so replies start fast.
      extraBody: model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {},
    };
  }

  const openRouter = env("OPENROUTER_API_KEY");
  if (openRouter) {
    return {
      endpoint: "https://openrouter.ai/api/v1/chat/completions",
      headers: { ...auth(openRouter), "HTTP-Referer": "https://edugenie.ai", "X-Title": "EduGenie AI" },
      model: override ?? "meta-llama/llama-3-8b-instruct",
      extraBody: {},
    };
  }

  const lovable = env("LOVABLE_API_KEY");
  if (lovable) {
    return {
      endpoint: "https://ai.gateway.lovable.dev/v1/chat/completions",
      headers: auth(lovable),
      model: override ?? "google/gemini-3-flash-preview",
      extraBody: {},
    };
  }

  return null;
}
