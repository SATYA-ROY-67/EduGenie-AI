// EduGenie AI: Daily Quiz + AI Study Plan generator.
//
// POST { action: "generate_quiz", subject, topic?, difficulty? }
// POST { action: "generate_plan", subject, examDate?, hoursPerDay?, level?, goal? }
//
// Free at launch: generations don't use daily chat messages, only a fair-use
// cap (STUDY_TOOLS_DAILY_CAP, default 15 per day each for quizzes and plans).
// Set STUDY_TOOLS_USE_CREDITS=true later to charge 1 message credit each.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const QUIZ_SIZE = 10;
const MAX_PLAN_DAYS = 30;

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Escape % and _ so ilike() does an exact, case-insensitive match. */
const likeExact = (v: string) => v.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Today's date in India time, as YYYY-MM-DD. */
const todayIST = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// AI provider (same keys as the chat function)
// ---------------------------------------------------------------------------
async function callAI(system: string, user: string): Promise<string> {
  // Provider order: Groq (free tier) → OpenRouter → Lovable AI Gateway.
  const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
  const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY");
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  // Quizzes need clean JSON; a stronger model can be set without a code change.
  const STUDY_TOOLS_MODEL = Deno.env.get("STUDY_TOOLS_MODEL");

  let endpoint: string;
  let auth: string;
  let model: string;
  const extra: Record<string, string> = {};
  const extraBody: Record<string, unknown> = {};

  if (GROQ_API_KEY) {
    endpoint = "https://api.groq.com/openai/v1/chat/completions";
    auth = `Bearer ${GROQ_API_KEY}`;
    // A different model from chat, so quizzes don't eat the chat model's daily quota.
    model = STUDY_TOOLS_MODEL ?? "openai/gpt-oss-20b";
    if (model.startsWith("openai/gpt-oss")) extraBody.reasoning_effort = "low";
  } else if (OPENROUTER_API_KEY) {
    endpoint = "https://openrouter.ai/api/v1/chat/completions";
    auth = `Bearer ${OPENROUTER_API_KEY}`;
    model = STUDY_TOOLS_MODEL ?? "meta-llama/llama-3-8b-instruct";
    extra["HTTP-Referer"] = "https://edugenie.ai";
    extra["X-Title"] = "EduGenie AI";
  } else if (LOVABLE_API_KEY) {
    endpoint = "https://ai.gateway.lovable.dev/v1/chat/completions";
    auth = `Bearer ${LOVABLE_API_KEY}`;
    model = STUDY_TOOLS_MODEL ?? "google/gemini-3-flash-preview";
  } else {
    throw new Error("No AI provider configured. Set GROQ_API_KEY, OPENROUTER_API_KEY or LOVABLE_API_KEY.");
  }

  const resp = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: auth, "Content-Type": "application/json", ...extra },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.4,
      max_tokens: 4000,
      ...extraBody,
    }),
  });
  if (!resp.ok) {
    const t = await resp.text();
    throw new Error(`AI error ${resp.status}: ${t.slice(0, 300)}`);
  }
  const data = await resp.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new Error("Empty AI response");
  return content;
}

/** Pull the first JSON object out of a model reply (handles ```json fences). */
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON in AI response");
  return JSON.parse(body.slice(start, end + 1));
}

// ---------------------------------------------------------------------------
// Quiz
// ---------------------------------------------------------------------------
interface QuizQuestion {
  q: string;
  options: string[];
  correct: number;
  explanation: string;
}

function validateQuiz(raw: unknown): QuizQuestion[] {
  const list = (raw as { questions?: unknown })?.questions;
  if (!Array.isArray(list)) throw new Error("questions missing");
  const out: QuizQuestion[] = [];
  for (const item of list) {
    const r = item as Record<string, unknown>;
    const q = clean(r.q ?? r.question, 600);
    const options = Array.isArray(r.options) ? r.options.map((o) => clean(o, 200)) : [];
    let correct = r.correct ?? r.answer;
    if (typeof correct === "string") {
      const letter = correct.trim().toUpperCase().charAt(0);
      correct = "ABCD".includes(letter) ? "ABCD".indexOf(letter) : Number(correct);
    }
    const explanation = clean(r.explanation, 800);
    if (
      q &&
      options.length === 4 &&
      options.every(Boolean) &&
      typeof correct === "number" &&
      Number.isInteger(correct) &&
      correct >= 0 &&
      correct <= 3
    ) {
      // Strip "A) " style prefixes the model sometimes adds.
      const opts = options.map((o) => o.replace(/^[A-D][).:\-]\s+/i, ""));
      out.push({ q, options: opts, correct, explanation: explanation || "Sahi option upar highlight hai." });
    }
  }
  if (out.length < Math.min(5, QUIZ_SIZE)) throw new Error(`Only ${out.length} valid questions`);
  return out.slice(0, QUIZ_SIZE);
}

const QUIZ_SYSTEM = `You are EduGenie AI, a quiz maker for Indian college students (B.Tech / BCA / BBA etc., e.g. LPU).
Write exam-style multiple choice questions. Questions and options may be in English (technical terms stay English).
Explanations must be in simple Hinglish (Hindi in Roman script mixed with English), 1-3 short sentences, explaining WHY the answer is right.
Every question has exactly 4 options and exactly one correct option. Avoid "all of the above" / "none of the above".
Reply with ONLY valid JSON, no markdown, in this exact shape:
{"questions":[{"q":"question text","options":["option 1","option 2","option 3","option 4"],"correct":0,"explanation":"Hinglish explanation"}]}
"correct" is the 0-based index of the right option.`;

// ---------------------------------------------------------------------------
// Study plan
// ---------------------------------------------------------------------------
interface PlanDay {
  day: number;
  title: string;
  tasks: string[];
  tip?: string;
}

function validatePlan(raw: unknown, maxDays: number): { summary: string; days: PlanDay[] } {
  const r = raw as { summary?: unknown; days?: unknown };
  if (!Array.isArray(r?.days)) throw new Error("days missing");
  const days: PlanDay[] = [];
  for (const d of r.days) {
    const x = d as Record<string, unknown>;
    const title = clean(x.title ?? x.focus, 120);
    const tasks = Array.isArray(x.tasks) ? x.tasks.map((t) => clean(t, 240)).filter(Boolean).slice(0, 6) : [];
    if (!title || tasks.length === 0) continue;
    days.push({ day: days.length + 1, title, tasks, tip: clean(x.tip, 240) || undefined });
    if (days.length >= maxDays) break;
  }
  if (days.length === 0) throw new Error("No valid days");
  return { summary: clean(r.summary, 600), days };
}

const PLAN_SYSTEM = `You are EduGenie AI, a friendly study coach for Indian college students (e.g. LPU).
Make a realistic day-by-day study plan. Write in simple Hinglish (Hindi in Roman script mixed with English); keep technical terms in English.
Each day has a short title, 2-5 concrete tasks (what to study / practise, with rough time), and an optional one-line tip.
Include revision days and a final mock test / PYQ practice day before the exam.
Reply with ONLY valid JSON, no markdown, in this exact shape:
{"summary":"2-3 line overview","days":[{"day":1,"title":"...","tasks":["...","..."],"tip":"..."}]}`;

// ---------------------------------------------------------------------------
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json({ error: "Server not configured" }, 500);

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: userData } = token ? await admin.auth.getUser(token) : { data: { user: null } };
  const user = userData?.user;
  if (!user) return json({ error: "login_required", message: "Please log in first." }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }
  const action = body.action;
  if (action !== "generate_quiz" && action !== "generate_plan") {
    return json({ error: "Unknown action" }, 400);
  }

  const subject = clean(body.subject, 80);
  if (!subject) return json({ error: "Subject is required" }, 400);

  // Free reuse: today's unfinished quiz for the same subject/topic/difficulty.
  const topic = clean(body.topic, 120) || null;
  const difficulty = ["easy", "medium", "hard"].includes(String(body.difficulty))
    ? String(body.difficulty)
    : "medium";

  if (action === "generate_quiz") {
    let q = admin
      .from("quiz_attempts")
      .select("id, quiz_date, subject, topic, difficulty, questions, total, status, created_at")
      .eq("user_id", user.id)
      .eq("quiz_date", todayIST())
      .eq("status", "in_progress")
      .ilike("subject", likeExact(subject))
      .eq("difficulty", difficulty)
      .order("created_at", { ascending: false })
      .limit(1);
    q = topic ? q.ilike("topic", likeExact(topic)) : q.is("topic", null);
    const { data: existing } = await q;
    if (existing && existing.length > 0) {
      return json({ quiz: existing[0], reused: true });
    }
  }

  // --- Cost control ------------------------------------------------------
  // Launch phase: quizzes and plans are FREE (they don't use daily messages).
  // A fair-use cap still stops one account from burning AI credits.
  // To make them paid later, set the secret STUDY_TOOLS_USE_CREDITS=true and
  // each generation will use 1 daily message credit (refunded on failure).
  const useCredits = Deno.env.get("STUDY_TOOLS_USE_CREDITS") === "true";
  const fairUseCap = Math.max(Number(Deno.env.get("STUDY_TOOLS_DAILY_CAP")) || 15, 1);

  const sinceIST = new Date(`${todayIST()}T00:00:00+05:30`).toISOString();
  const table = action === "generate_quiz" ? "quiz_attempts" : "study_plans";
  const { count: madeToday } = await admin
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", sinceIST);
  if ((madeToday ?? 0) >= fairUseCap) {
    return json(
      {
        error: "fair_use_limit",
        message: `Aaj ke liye ${fairUseCap} ${action === "generate_quiz" ? "quiz" : "plans"} ho gaye. Kal phir milte hain! 🙂`,
      },
      429,
    );
  }

  let usage: unknown = null;
  if (useCredits) {
    const { data, error: usageError } = await admin.rpc("consume_message_credit", {
      p_user_id: user.id,
    });
    if (usageError || !data) {
      console.error("consume_message_credit failed:", usageError);
      return json({ error: "Could not check your daily limit. Please try again." }, 500);
    }
    if (!(data as { allowed: boolean }).allowed) {
      return json(
        { error: "daily_limit_reached", message: "You have used all your free messages for today.", usage: data },
        429,
      );
    }
    usage = data;
  }
  const refund = async () => {
    if (!useCredits) return;
    const { error } = await admin.rpc("refund_message_credit", { p_user_id: user.id });
    if (error) console.error("refund_message_credit failed:", error);
  };

  try {
    if (action === "generate_quiz") {
      // Recent questions on this subject, so tomorrow's quiz doesn't repeat today's.
      const { data: recent } = await admin
        .from("quiz_attempts")
        .select("questions")
        .eq("user_id", user.id)
        .ilike("subject", likeExact(subject))
        .order("created_at", { ascending: false })
        .limit(3);
      const avoid = (recent ?? [])
        .flatMap((r) => (Array.isArray(r.questions) ? r.questions : []))
        .map((x: { q?: string }) => x?.q)
        .filter(Boolean)
        .slice(0, 30);

      const prompt = [
        `Subject: ${subject}`,
        topic ? `Topic: ${topic}` : "Topic: mix of important topics from the syllabus",
        `Difficulty: ${difficulty}`,
        `Make exactly ${QUIZ_SIZE} questions.`,
        avoid.length ? `Do NOT repeat these earlier questions:\n- ${avoid.join("\n- ")}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      let questions: QuizQuestion[] | null = null;
      let lastErr: unknown;
      for (let attempt = 0; attempt < 2 && !questions; attempt++) {
        try {
          questions = validateQuiz(extractJson(await callAI(QUIZ_SYSTEM, prompt)));
        } catch (e) {
          lastErr = e;
          console.warn("quiz generation attempt failed:", e);
        }
      }
      if (!questions) throw lastErr ?? new Error("Quiz generation failed");

      const { data: attempt, error: insertError } = await admin
        .from("quiz_attempts")
        .insert({
          user_id: user.id,
          subject,
          topic,
          difficulty,
          questions: questions.map(({ q, options }) => ({ q, options })),
          total: questions.length,
        })
        .select("id, quiz_date, subject, topic, difficulty, questions, total, status, created_at")
        .single();
      if (insertError || !attempt) throw insertError ?? new Error("Insert failed");

      const { error: keyError } = await admin.from("quiz_answer_keys").insert({
        attempt_id: attempt.id,
        answers: questions.map(({ correct, explanation }) => ({ correct, explanation })),
      });
      if (keyError) {
        await admin.from("quiz_attempts").delete().eq("id", attempt.id);
        throw keyError;
      }

      return json({ quiz: attempt, reused: false, usage });
    }

    // --- generate_plan ----------------------------------------------------
    const examDate = typeof body.examDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.examDate)
      ? body.examDate
      : null;
    const hours = Math.min(Math.max(Number(body.hoursPerDay) || 2, 0.5), 16);
    const level = ["beginner", "average", "strong"].includes(String(body.level)) ? String(body.level) : "beginner";
    const goal = clean(body.goal, 300) || null;

    let days = 7;
    if (examDate) {
      const diff = Math.round((Date.parse(examDate) - Date.parse(todayIST())) / 86400000);
      days = Math.min(Math.max(diff, 1), MAX_PLAN_DAYS);
    }

    const prompt = [
      `Subject: ${subject}`,
      examDate ? `Exam date: ${examDate} (today is ${todayIST()})` : "No fixed exam date.",
      `Plan length: exactly ${days} days.`,
      `Study time available: ${hours} hours per day.`,
      `Student level: ${level}.`,
      goal ? `Student's goal / weak topics: ${goal}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    let plan: { summary: string; days: PlanDay[] } | null = null;
    let lastErr: unknown;
    for (let attempt = 0; attempt < 2 && !plan; attempt++) {
      try {
        plan = validatePlan(extractJson(await callAI(PLAN_SYSTEM, prompt)), days);
      } catch (e) {
        lastErr = e;
        console.warn("plan generation attempt failed:", e);
      }
    }
    if (!plan) throw lastErr ?? new Error("Plan generation failed");

    const { data: saved, error: planError } = await admin
      .from("study_plans")
      .insert({
        user_id: user.id,
        title: `${subject} plan`.slice(0, 120),
        subject,
        exam_date: examDate,
        hours_per_day: hours,
        level,
        goal,
        plan,
      })
      .select("*")
      .single();
    if (planError || !saved) throw planError ?? new Error("Insert failed");

    return json({ plan: saved, usage });
  } catch (e) {
    console.error("study-tools error:", e);
    await refund();
    return json({ error: "generation_failed", message: "AI se banane mein dikkat aayi. Dobara try karo." }, 502);
  }
});
