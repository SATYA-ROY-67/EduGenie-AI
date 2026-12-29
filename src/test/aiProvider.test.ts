import { describe, expect, it } from "vitest";
import { pickProvider } from "../../supabase/functions/_shared/aiProvider";

const env = (vars: Record<string, string>) => (name: string) => vars[name];
const opts = { groqModel: "openai/gpt-oss-20b" };

describe("pickProvider", () => {
  it("prefers Groq, then OpenRouter, then Lovable", () => {
    const all = { GROQ_API_KEY: "g", OPENROUTER_API_KEY: "o", LOVABLE_API_KEY: "l" };
    expect(pickProvider(env(all), opts)?.endpoint).toContain("groq.com");
    expect(pickProvider(env({ ...all, GROQ_API_KEY: "" }), opts)?.endpoint).toContain("openrouter.ai");
    expect(pickProvider(env({ LOVABLE_API_KEY: "l" }), opts)?.endpoint).toContain("lovable.dev");
  });

  it("returns null when no key is set", () => {
    expect(pickProvider(env({}), opts)).toBeNull();
  });

  it("lets a model override win and only sends reasoning_effort to gpt-oss", () => {
    const key = env({ GROQ_API_KEY: "g" });
    expect(pickProvider(key, opts)?.extraBody).toEqual({ reasoning_effort: "low" });
    const custom = pickProvider(key, { ...opts, model: "llama-x" });
    expect(custom).toMatchObject({ model: "llama-x", extraBody: {} });
  });
});
