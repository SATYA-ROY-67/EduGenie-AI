import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

  try {
    const {
      messages,
      mode = "chat",
      temperature = 0.5,
      topP = 0.9,
    } = await req.json();

    if (!Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "messages must be an array" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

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
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
