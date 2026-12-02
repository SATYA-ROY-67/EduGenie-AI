import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Usage } from "@/hooks/useUsage";

// The generated Database types don't include the quiz/plan tables yet, so this
// module talks to them through an untyped client and its own interfaces.
const db = supabase as unknown as SupabaseClient;

export type Difficulty = "easy" | "medium" | "hard";
export type Level = "beginner" | "average" | "strong";

export interface QuizQuestion {
  q: string;
  options: string[];
}

export interface QuizAttempt {
  id: string;
  quiz_date: string;
  subject: string;
  topic: string | null;
  difficulty: Difficulty;
  questions: QuizQuestion[];
  total: number;
  status: "in_progress" | "completed";
  score?: number | null;
  user_answers?: (number | null)[] | null;
  created_at: string;
  completed_at?: string | null;
}

export interface AnswerKey {
  correct: number;
  explanation: string;
}

export interface QuizStats {
  current_streak: number;
  best_streak: number;
  total_quizzes: number;
  avg_percent: number;
  done_today: number;
}

export interface QuizResult {
  score: number;
  total: number;
  answers: (number | null)[];
  key: AnswerKey[];
  stats: QuizStats;
}

export interface PlanDay {
  day: number;
  title: string;
  tasks: string[];
  tip?: string;
}

export interface StudyPlan {
  id: string;
  title: string;
  subject: string;
  exam_date: string | null;
  hours_per_day: number;
  level: Level;
  goal: string | null;
  plan: { summary: string; days: PlanDay[] };
  completed_tasks: string[];
  created_at: string;
  updated_at: string;
}

/** Common LPU / B.Tech subjects. Students can also type their own. */
export const SUBJECTS = [
  "Data Structures & Algorithms",
  "OOP (C++ / Java)",
  "DBMS",
  "Operating Systems",
  "Computer Networks",
  "Python Programming",
  "Web Development",
  "Discrete Mathematics",
  "Engineering Mathematics",
  "Digital Electronics",
  "Physics",
  "Aptitude & Reasoning",
] as const;

export class StudyToolsError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public usage?: Usage,
  ) {
    super(message);
  }
}

async function callStudyTools<T>(body: Record<string, unknown>): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/study-tools`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify(body),
  });
  let data: Record<string, unknown> = {};
  try {
    data = await resp.json();
  } catch {
    /* not JSON */
  }
  if (!resp.ok) {
    throw new StudyToolsError(
      resp.status,
      String(data.error ?? "error"),
      String(data.message ?? data.error ?? "Something went wrong. Please try again."),
      data.usage as Usage | undefined,
    );
  }
  return data as T;
}

export const generateQuiz = (args: { subject: string; topic?: string; difficulty: Difficulty }) =>
  callStudyTools<{ quiz: QuizAttempt; reused: boolean }>({ action: "generate_quiz", ...args });

export const generatePlan = (args: {
  subject: string;
  examDate?: string;
  hoursPerDay: number;
  level: Level;
  goal?: string;
}) => callStudyTools<{ plan: StudyPlan }>({ action: "generate_plan", ...args });

export async function submitQuiz(attemptId: string, answers: (number | null)[]) {
  const { data, error } = await db.rpc("submit_quiz", { p_attempt_id: attemptId, p_answers: answers });
  if (error) throw error;
  return data as QuizResult;
}

export async function getQuizReview(attemptId: string) {
  const { data, error } = await db.rpc("get_quiz_review", { p_attempt_id: attemptId });
  if (error) throw error;
  return (data ?? []) as AnswerKey[];
}

export async function getQuizStats() {
  const { data, error } = await db.rpc("get_quiz_stats");
  if (error) throw error;
  return data as QuizStats;
}

export async function listQuizzes(limit = 20) {
  const { data, error } = await db
    .from("quiz_attempts")
    .select("id, quiz_date, subject, topic, difficulty, questions, total, status, score, user_answers, created_at, completed_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as QuizAttempt[];
}

export async function deleteQuiz(id: string) {
  const { error } = await db.from("quiz_attempts").delete().eq("id", id);
  if (error) throw error;
}

export async function listPlans() {
  const { data, error } = await db
    .from("study_plans")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data ?? []) as StudyPlan[];
}

export async function saveCompletedTasks(id: string, completed: string[]) {
  const { error } = await db
    .from("study_plans")
    .update({ completed_tasks: completed, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function deletePlan(id: string) {
  const { error } = await db.from("study_plans").delete().eq("id", id);
  if (error) throw error;
}
