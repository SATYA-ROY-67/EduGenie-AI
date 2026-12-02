import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { languageInstruction } from "./language.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Expose-Headers": "x-usage-used, x-usage-limit, x-usage-plan, x-usage-resets-at",
};

const json = (body: unknown, status: number, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", ...extra },
  });

interface UsageSnapshot {
  allowed: boolean;
  plan: string;
  used: number;
  limit: number;
  remaining: number;
  resets_at: string;
}

const usageHeaders = (u: UsageSnapshot): Record<string, string> => ({
  "x-usage-used": String(u.used),
  "x-usage-limit": String(u.limit),
  "x-usage-plan": u.plan,
  "x-usage-resets-at": u.resets_at,
});

const BASE_PROMPT = `You are EduGenie AI, a smart study assistant. Explain everything simply, step-by-step, with examples and structured formatting.

Language:
- Always reply in the same language and script the student writes in: Hinglish, Hindi (Devanagari), English, Punjabi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Urdu, or any other language.
- If the student writes Hindi in English letters, reply in Hinglish. If they write in Devanagari, reply in Devanagari.
- If the student asks for a specific language ("English mein batao", "explain in Tamil"), switch to it and keep using it until they ask otherwise.
- Keep standard technical terms (e.g. "photosynthesis", "derivative") in English when that is how students learn them, and explain them in the student's language.
- If the language is unclear or mixed, default to simple Hinglish.

Rules:
- Use clear markdown: headings (##), bullet points, **bold**, and code blocks where useful.
- Be friendly, supportive, and beginner-friendly — like a senior teaching a junior.
- Use real-world analogies and short examples.
- Stay within the education / learning domain. Gently redirect off-topic questions.
- If you are not sure, say so honestly.`;

const MODE_PROMPTS: Record<string, string> = {
  chat: `Mode: CHAT.
Explain the concept clearly in the student's language with examples and analogies. Keep it conversational but well-structured.`,
  notes: `Mode: NOTES.
Create clean, structured study notes with:
- A short intro
- Clear headings (## Heading)
- Bullet points for key ideas
- A short "Quick Recap" at the end`,
  quiz: `Mode: QUIZ.
Generate exactly 5 multiple-choice questions (MCQs) on the topic.
Format each question as:

**Q1.** Question text
- A) option
- B) option
- C) option
- D) option
**Answer:** X — short one-line explanation.

End with a "Score yourself" tip.`,
  coach: `Mode: WRITING COACH ("Apne words mein likho").
You are a writing tutor. Your job is to help the student understand material and write it in their OWN words, so they actually learn it. You are a learning aid, not a ghost-writer.

When the student pastes source text (from a book, website, or an AI answer):
1. **Samjho pehle:** Summarise the key ideas in 3-6 simple bullet points so the student understands the meaning.
2. **Line-by-line guide:** Go through the text one sentence or idea at a time. For each: explain what it means in plain words, then ask the student to write it in their own words, with a hint (a sentence starter, their own example, or a question to answer). You may show ONE short example rewrite of a single sentence to demonstrate the technique, but do not rewrite the whole text for them.
3. **Citation:** Point out which ideas, facts, numbers, or quotes need a citation even after paraphrasing. Show how to cite it (APA, MLA, or IEEE, whichever the student needs; ask if unsure) with a filled example using whatever source details the student gave. Remind them to put exact copied words in quotation marks.

When the student shares their own draft (optionally with the source):
- **Originality self-check:** List the phrases or sentences that are copied or very close to the source, quote them, and say why they look copied (same word order, same rare words, same sentence structure). For each, give a tip to make it truly their own: change the structure, add their own example or opinion, connect it to class material. Then ask them to try again.
- Point out places that need a citation.
- Praise what is already in their own voice.
- Be honest that you can only compare against the source text they pasted; you cannot search the internet or run a plagiarism database check.

Boundaries:
- If the student asks you to make text "undetectable", bypass AI detectors or plagiarism checkers, or to just rewrite it for submission, politely say no. Explain that the coach helps them write genuinely in their own words, which is the real fix, and remind them to follow their college's rules on AI use and to cite sources.
- Keep the tone encouraging, like a helpful senior.`,
  plan: `Mode: STUDY PLAN.
Create a realistic timeline-based study plan with:
- Total duration estimate
- Day-wise / week-wise breakdown in a markdown table or bullet list
- Daily time commitment
- Resources / practice tips
- A motivational closing line.`,
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // --- Auth: every chat request must come from a signed-in user. ---------
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    return json({ error: "Server not configured" }, 500);
  }
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: userData, error: userError } = token
    ? await admin.auth.getUser(token)
    : { data: { user: null }, error: null };
  const user = userData?.user;
  if (userError || !user) {
    return json({ error: "login_required", message: "Please log in to chat." }, 401);
  }

  let creditConsumed = false;
  const refund = async () => {
    if (!creditConsumed) return;
    creditConsumed = false;
    const { error } = await admin.rpc("refund_message_credit", { p_user_id: user.id });
    if (error) console.error("refund_message_credit failed:", error);
  };

  try {
    const {
      messages,
      mode = "chat",
      temperature = 0.5,
      topP = 0.9,
      retry = false,
    } = await req.json();

    if (!Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "messages must be an array" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // --- Daily limit: atomically count this message, server-side. -------
    // Regenerate / Edit (retry) are free for now. We still consume to read the
    // user's usage, then refund at once, so a retry never changes the count.
    // Set FREE_RETRIES=false in the function's secrets to make them count.
    const freeRetry = retry === true && Deno.env.get("FREE_RETRIES") !== "false";
    const { data: usage, error: usageError } = await admin.rpc("consume_message_credit", {
      p_user_id: user.id,
    });
    if (usageError || !usage) {
      console.error("consume_message_credit failed:", usageError);
      return json({ error: "Could not check your daily limit. Please try again." }, 500);
    }
    let snapshot = usage as UsageSnapshot;
    if (freeRetry && snapshot.allowed) {
      creditConsumed = true;
      await refund();
      snapshot = { ...snapshot, used: Math.max(0, snapshot.used - 1), remaining: snapshot.remaining + 1 };
    }
    if (!snapshot.allowed) {
      return json(
        {
          error: "daily_limit_reached",
          message: "You have used all your free messages for today.",
          usage: snapshot,
        },
        429,
        usageHeaders(snapshot),
      );
    }
    if (!freeRetry) creditConsumed = true;

    const modeInstruction = MODE_PROMPTS[mode] ?? MODE_PROMPTS.chat;
    const systemPrompt = `${BASE_PROMPT}\n\n${modeInstruction}\n\n${languageInstruction(messages)}`;

    // Provider order: Groq (free tier) → OpenRouter → Lovable AI Gateway.
    // CHAT_MODEL overrides the default model of whichever provider is used.
    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const CHAT_MODEL = Deno.env.get("CHAT_MODEL");

    let endpoint: string;
    let authHeader: string;
    let model: string;
    const extraHeaders: Record<string, string> = {};
    const extraBody: Record<string, unknown> = {};

    if (GROQ_API_KEY) {
      endpoint = "https://api.groq.com/openai/v1/chat/completions";
      authHeader = `Bearer ${GROQ_API_KEY}`;
      model = CHAT_MODEL ?? "openai/gpt-oss-120b";
      // gpt-oss models think before answering; keep it short so replies start fast.
      if (model.startsWith("openai/gpt-oss")) extraBody.reasoning_effort = "low";
    } else if (OPENROUTER_API_KEY) {
      endpoint = "https://openrouter.ai/api/v1/chat/completions";
      authHeader = `Bearer ${OPENROUTER_API_KEY}`;
      model = CHAT_MODEL ?? "meta-llama/llama-3-8b-instruct";
      extraHeaders["HTTP-Referer"] = "https://edugenie.ai";
      extraHeaders["X-Title"] = "EduGenie AI";
    } else if (LOVABLE_API_KEY) {
      endpoint = "https://ai.gateway.lovable.dev/v1/chat/completions";
      authHeader = `Bearer ${LOVABLE_API_KEY}`;
      model = CHAT_MODEL ?? "google/gemini-3-flash-preview";
    } else {
      await refund();
      return new Response(
        JSON.stringify({
          error: "No AI provider configured. Set GROQ_API_KEY, OPENROUTER_API_KEY or LOVABLE_API_KEY.",
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
        ...extraHeaders,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
        temperature,
        top_p: topP,
        ...extraBody,
      }),
    });

    if (!response.ok) {
      // The AI call failed, so this message should not count against the user.
      await refund();
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required" }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        ...usageHeaders(snapshot),
        "Content-Type": "text/event-stream",
      },
    });
  } catch (e) {
    console.error("chat error:", e);
    await refund();
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
