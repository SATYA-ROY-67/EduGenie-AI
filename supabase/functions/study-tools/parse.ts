// Turns a model's reply into a quiz or study plan we can trust.
// Models add code fences, skip fields or number answers as letters, so every
// field is checked here before it is saved. Pure functions, tested in Vitest.

export const QUIZ_SIZE = 10;

export const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Pull the first JSON object out of a model reply (handles ```json fences). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON in AI response");
  return JSON.parse(body.slice(start, end + 1));
}

export interface QuizQuestion {
  q: string;
  options: string[];
  correct: number;
  explanation: string;
}

export function validateQuiz(raw: unknown): QuizQuestion[] {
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
      correct = letter && "ABCD".includes(letter) ? "ABCD".indexOf(letter) : letter ? Number(correct) : NaN;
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
      const opts = options.map((o) => o.replace(/^[A-D][).:-]\s+/i, ""));
      out.push({ q, options: opts, correct, explanation: explanation || "Sahi option upar highlight hai." });
    }
  }
  if (out.length < Math.min(5, QUIZ_SIZE)) throw new Error(`Only ${out.length} valid questions`);
  return out.slice(0, QUIZ_SIZE);
}

export interface PlanDay {
  day: number;
  title: string;
  tasks: string[];
  tip?: string;
}

export function validatePlan(raw: unknown, maxDays: number): { summary: string; days: PlanDay[] } {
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
