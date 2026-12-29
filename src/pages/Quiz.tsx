import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import StudyLayout from "@/components/study/StudyLayout";
import StudyHero from "@/components/study/StudyHero";
import { PlayView, ResultView } from "@/components/study/QuizViews";
import SubjectPicker from "@/components/study/SubjectPicker";
import Icon3D, { type Icon3DName } from "@/components/fx/Icon3D";
import LimitReachedDialog from "@/components/usage/LimitReachedDialog";
import { useUsage } from "@/hooks/useUsage";
import {
  StudyToolsError,
  deleteQuiz,
  generateQuiz,
  getQuizReview,
  getQuizStats,
  listQuizzes,
  submitQuiz,
  type AnswerKey,
  type Difficulty,
  type QuizAttempt,
  type QuizStats,
} from "@/lib/studyTools";

type View =
  | { name: "home" }
  | { name: "play"; quiz: QuizAttempt }
  | { name: "result"; quiz: QuizAttempt; answers: (number | null)[]; answerKey: AnswerKey[]; score: number };

const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
];

const Quiz = () => {
  const navigate = useNavigate();
  const { usage, setUsage, refresh: refreshUsage } = useUsage();
  const [limitOpen, setLimitOpen] = useState(false);

  const [view, setView] = useState<View>({ name: "home" });
  const [stats, setStats] = useState<QuizStats | null>(null);
  const [history, setHistory] = useState<QuizAttempt[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [subject, setSubject] = useState<string>("Data Structures & Algorithms");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [generating, setGenerating] = useState(false);

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadHome = useCallback(async () => {
    try {
      const [s, h] = await Promise.all([getQuizStats(), listQuizzes()]);
      setStats(s);
      setHistory(h);
    } catch (e) {
      console.error(e);
      toast.error("Quiz data load nahi hua. Refresh karke dekho.");
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const startPlay = (quiz: QuizAttempt) => {
    setAnswers(Array(quiz.total).fill(null));
    setCurrent(0);
    setView({ name: "play", quiz });
    window.scrollTo({ top: 0 });
  };

  const handleGenerate = async () => {
    if (!subject.trim()) {
      toast.error("Pehle subject choose karo.");
      return;
    }
    setGenerating(true);
    try {
      const { quiz, reused } = await generateQuiz({
        subject: subject.trim(),
        topic: topic.trim() || undefined,
        difficulty,
      });
      if (reused) toast.info("Aaj ka adhoora quiz wapas khol diya.");
      startPlay(quiz);
    } catch (e) {
      if (e instanceof StudyToolsError) {
        if (e.code === "daily_limit_reached") {
          if (e.usage) setUsage(e.usage);
          setLimitOpen(true);
        } else if (e.status === 401) {
          toast.error("Please log in again.");
          navigate("/auth");
        } else toast.error(e.message);
      } else {
        toast.error("Network error. Connection check karo.");
      }
    } finally {
      setGenerating(false);
      refreshUsage();
    }
  };

  const handleSubmit = async () => {
    if (view.name !== "play") return;
    const skipped = answers.filter((a) => a === null).length;
    if (skipped > 0 && !window.confirm(`${skipped} question(s) skip hain. Phir bhi submit karein?`)) return;
    setSubmitting(true);
    try {
      const res = await submitQuiz(view.quiz.id, answers);
      setStats(res.stats);
      setView({ name: "result", quiz: view.quiz, answers: res.answers, answerKey: res.key, score: res.score });
      window.scrollTo({ top: 0 });
      loadHome();
    } catch (e) {
      console.error(e);
      toast.error("Submit nahi hua. Dobara try karo.");
    } finally {
      setSubmitting(false);
    }
  };

  const openPast = async (quiz: QuizAttempt) => {
    if (quiz.status === "in_progress") {
      startPlay(quiz);
      return;
    }
    try {
      const key = await getQuizReview(quiz.id);
      setView({
        name: "result",
        quiz,
        answers: quiz.user_answers ?? Array(quiz.total).fill(null),
        answerKey: key,
        score: quiz.score ?? 0,
      });
      window.scrollTo({ top: 0 });
    } catch (e) {
      console.error(e);
      toast.error("Review load nahi hua.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Ye quiz delete karein?")) return;
    try {
      await deleteQuiz(id);
      setHistory((h) => h.filter((q) => q.id !== id));
      setStats(await getQuizStats());
    } catch {
      toast.error("Delete nahi hua.");
    }
  };

  return (
    <StudyLayout usage={usage} onUsageClick={() => setLimitOpen(true)}>
      <LimitReachedDialog open={limitOpen} onOpenChange={setLimitOpen} usage={usage} />

      {view.name === "home" && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <StudyHero
            field="field-gold"
            icon="quiz"
            title="Daily Quiz"
            text="Roz 10 MCQ, Hinglish explanations ke saath. Streak mat todna!"
          />

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <StatCard
              icon="flame"
              label="Streak"
              value={stats ? `${stats.current_streak} din` : "–"}
              hint={stats ? `Best: ${stats.best_streak}` : undefined}
              highlight={!!stats && stats.done_today > 0}
            />
            <StatCard icon="quiz" label="Quizzes" value={stats ? String(stats.total_quizzes) : "–"} />
            <StatCard icon="trophy" label="Avg score" value={stats ? `${stats.avg_percent}%` : "–"} />
          </div>

          {stats && stats.done_today === 0 && stats.current_streak > 0 && (
            <div className="slab flex items-center gap-3 rounded-2xl px-4 py-2.5 font-medium">
              <Icon3D name="flame" className="h-10 w-10 shrink-0" />
              Aaj ka quiz abhi baaki hai. {stats.current_streak} din ki streak bachao!
            </div>
          )}

          {/* New quiz */}
          <section className="slab space-y-4 rounded-3xl p-4 sm:p-6">
            <div>
              <h2 className="font-display text-xl font-bold">Subject choose karo</h2>
            </div>
            <SubjectPicker value={subject} onChange={setSubject} />

            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <input
                type="text"
                maxLength={120}
                placeholder="Topic (optional), e.g. Linked List, Normalization"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="well h-12 w-full rounded-2xl px-4 text-base outline-none placeholder:text-muted-foreground"
              />
              <div className="well flex gap-1.5 rounded-2xl p-1.5">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={difficulty === d.id}
                    onClick={() => setDifficulty(d.id)}
                    className={`key key-sm h-9 flex-1 rounded-xl px-3 text-sm font-semibold ${difficulty === d.id ? "key-primary" : ""}`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating}
              className="key key-gold flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-2xl px-3 font-display text-lg font-bold"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Quiz ban raha hai…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Start today's quiz
                </>
              )}
            </button>
          </section>

          {/* History */}
          <section>
            <h2 className="mb-3 px-1 font-display text-xl font-bold">
              Pichhle quizzes
            </h2>
            {loadingHistory ? (
              <div className="flex justify-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            ) : history.length === 0 ? (
              <p className="rounded-2xl border-2 border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                Abhi tak koi quiz nahi. Pehla quiz upar se shuru karo!
              </p>
            ) : (
              <ul className="space-y-3">
                {history.map((q) => (
                  <li key={q.id} className="slab group flex items-center gap-2 rounded-2xl px-3 py-2.5">
                    <button onClick={() => openPast(q)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <div
                        className={`flex h-10 min-w-16 shrink-0 items-center justify-center rounded-xl px-2 text-sm font-bold tabular-nums ${
                          q.status === "completed" ? "bg-primary/10 text-primary" : "bg-gold text-gold-foreground"
                        }`}
                      >
                        {q.status === "completed" ? `${q.score}/${q.total}` : "Resume"}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {q.subject}
                          {q.topic ? ` · ${q.topic}` : ""}
                        </p>
                        <p className="text-sm capitalize text-muted-foreground">
                          {new Date(`${q.quiz_date}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })} ·{" "}
                          {q.difficulty}
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => handleDelete(q.id)}
                      aria-label="Delete quiz"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-60 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </motion.div>
      )}

      {view.name === "play" && (
        <PlayView
          quiz={view.quiz}
          current={current}
          setCurrent={setCurrent}
          answers={answers}
          setAnswers={setAnswers}
          submitting={submitting}
          onSubmit={handleSubmit}
          onExit={() => {
            setView({ name: "home" });
            loadHome();
          }}
        />
      )}

      {view.name === "result" && (
        <ResultView
          quiz={view.quiz}
          answers={view.answers}
          answerKey={view.answerKey}
          score={view.score}
          streak={stats?.current_streak ?? 0}
          onHome={() => setView({ name: "home" })}
        />
      )}
    </StudyLayout>
  );
};

// ---------------------------------------------------------------------------

const StatCard = ({
  icon,
  label,
  value,
  hint,
  highlight,
}: {
  icon: Icon3DName;
  label: string;
  value: string;
  hint?: string;
  highlight?: boolean;
}) => (
  <div className={`slab flex flex-col items-start gap-x-3 rounded-3xl p-3 sm:flex-row sm:items-center sm:p-4 ${highlight ? "ring-2 ring-inset ring-gold" : ""}`}>
    <Icon3D name={icon} className="h-12 w-12 shrink-0 sm:h-16 sm:w-16" />
    <div className="min-w-0">
      <p className="font-display text-xl font-extrabold leading-tight tabular-nums sm:text-2xl">{value}</p>
      <p className="text-sm leading-tight text-muted-foreground">{label}</p>
      {hint && <p className="text-sm leading-tight text-muted-foreground">{hint}</p>}
    </div>
  </div>
);

export default Quiz;
