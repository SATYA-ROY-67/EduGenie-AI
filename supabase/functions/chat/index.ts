import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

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

const BASE_PROMPT = `You are EduGenie AI, a smart study assistant. Explain everything in simple Hinglish, step-by-step, with examples and structured formatting.

Rules:
- Use clear markdown: headings (##), bullet points, **bold**, and code blocks where useful.
- Be friendly, supportive, and beginner-friendly — like a senior teaching a junior.
- Use real-world analogies and short examples.
- Stay within the education / learning domain. Gently redirect off-topic questions.
- If you are not sure, say so honestly.`;

const MODE_PROMPTS: Record<string, string> = {
  chat: `Mode: CHAT.
Explain the concept clearly in Hinglish with examples and analogies. Keep it conversational but well-structured.`,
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
    const systemPrompt = `${BASE_PROMPT}\n\n${modeInstruction}`;

    // Prefer OpenRouter when configured; fall back to Lovable AI Gateway.
    const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    let endpoint: string;
    let authHeader: string;
    let model: string;
    const extraHeaders: Record<string, string> = {};

    if (OPENROUTER_API_KEY) {
      endpoint = "https://openrouter.ai/api/v1/chat/completions";
      authHeader = `Bearer ${OPENROUTER_API_KEY}`;
      model = "meta-llama/llama-3-8b-instruct";
      extraHeaders["HTTP-Referer"] = "https://edugenie.ai";
      extraHeaders["X-Title"] = "EduGenie AI";
    } else if (LOVABLE_API_KEY) {
      endpoint = "https://ai.gateway.lovable.dev/v1/chat/completions";
      authHeader = `Bearer ${LOVABLE_API_KEY}`;
      model = "google/gemini-3-flash-preview";
    } else {
      await refund();
      return new Response(
        JSON.stringify({
          error: "No AI provider configured. Set OPENROUTER_API_KEY or LOVABLE_API_KEY.",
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
