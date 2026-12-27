import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import Icon3D from "@/components/fx/Icon3D";
import { Progress } from "@/components/ui/progress";
import type { AnswerKey, QuizAttempt } from "@/lib/studyTools";

const LETTERS = ["A", "B", "C", "D"];

const scoreLine = (pct: number) =>
  pct >= 90 ? "Topper vibes! 🔥" : pct >= 70 ? "Bahut badhiya! 👏" : pct >= 40 ? "Accha hai, thoda aur practice! 💪" : "Koi baat nahi, explanations padho aur kal phir try karo 🙂";

interface PlayViewProps {
  quiz: QuizAttempt;
  current: number;
  setCurrent: (i: number) => void;
  answers: (number | null)[];
  setAnswers: (a: (number | null)[]) => void;
  submitting: boolean;
  onSubmit: () => void;
  onExit: () => void;
  exitLabel?: string;
}

export const PlayView = ({ quiz, current, setCurrent, answers, setAnswers, submitting, onSubmit, onExit, exitLabel = "Baad mein karunga" }: PlayViewProps) => {
  const q = quiz.questions[current];
  const answered = answers.filter((a) => a !== null).length;
  const isLast = current === quiz.total - 1;

  const choose = (i: number) => {
    const next = [...answers];
    next[current] = i;
    setAnswers(next);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button onClick={onExit} className="text-sm font-medium text-muted-foreground hover:text-foreground">
          ← {exitLabel}
        </button>
        <p className="truncate text-sm text-muted-foreground">
          {quiz.subject}
          {quiz.topic ? ` · ${quiz.topic}` : ""} · <span className="capitalize">{quiz.difficulty}</span>
        </p>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-sm font-medium text-muted-foreground">
          <span>
            Question {current + 1} / {quiz.total}
          </span>
          <span>{answered} answered</span>
        </div>
        <Progress value={((current + 1) / quiz.total) * 100} className="h-3" />
      </div>

      <motion.div
        key={current}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
        className="slab rounded-3xl p-4 sm:p-7"
      >
        <h2 className="whitespace-pre-wrap font-display text-xl font-bold leading-snug sm:text-2xl">{q.q}</h2>
        <div className="mt-5 space-y-2.5">
          {q.options.map((opt, i) => {
            const selected = answers[current] === i;
            return (
              <button
                key={i}
                aria-pressed={selected}
                onClick={() => choose(i)}
                className={`key flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left text-base font-medium ring-1 ring-inset ${
                  selected ? "key-primary ring-transparent" : "ring-border"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                    selected ? "bg-gold text-gold-foreground" : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  {LETTERS[i]}
                </span>
                <span className="pt-0.5">{opt}</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Question dots */}
      <div className="flex flex-wrap justify-center gap-1.5">
        {quiz.questions.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            aria-label={`Question ${i + 1}`}
            className={`h-9 w-9 rounded-xl text-sm font-semibold transition-colors ${
              i === current
                ? "bg-gold text-gold-foreground"
                : answers[i] !== null
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground"
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setCurrent(Math.max(0, current - 1))}
          disabled={current === 0}
          className="key flex h-[3.25rem] items-center rounded-2xl px-5"
          aria-label="Previous question"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        {isLast ? (
          <button
            onClick={onSubmit}
            disabled={submitting}
            className="key key-gold flex h-[3.25rem] flex-1 items-center justify-center gap-2 rounded-2xl px-3 font-display text-lg font-bold"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Submit quiz
          </button>
        ) : (
          <button
            onClick={() => setCurrent(current + 1)}
            className="key key-gold flex h-[3.25rem] flex-1 items-center justify-center gap-2 rounded-2xl px-3 font-display text-lg font-bold"
          >
            Next <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

interface ResultViewProps {
  quiz: QuizAttempt;
  answers: (number | null)[];
  answerKey: AnswerKey[];
  score: number;
  streak: number;
  onHome: () => void;
  /** Text of the button under the results. */
  homeLabel?: string;
}

export const ResultView = ({ quiz, answers, answerKey, score, streak, onHome, homeLabel = "Ek aur quiz" }: ResultViewProps) => {
  const pct = Math.round((score / quiz.total) * 100);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="field field-gold mt-6 flex flex-col items-center gap-x-8 rounded-[2rem] p-6 pb-8 text-center sm:flex-row sm:px-10 sm:text-left">
        <Icon3D name={pct >= 40 ? "trophy" : "books"} className="bob pic-shadow -mt-10 h-44 w-44 shrink-0" />
        <div>
        <p className="font-display text-6xl font-extrabold leading-none tabular-nums">
          {score}/{quiz.total}
        </p>
        <p className="mt-1 text-lg font-medium text-muted-foreground">{scoreLine(pct)}</p>
        {streak > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/50 py-1 pl-1.5 pr-3.5 text-sm font-semibold">
            <Icon3D name="flame" className="h-7 w-7" /> {streak} din ki streak
          </p>
        )}
        </div>
      </div>

      <div className="space-y-3">
        {quiz.questions.map((q, i) => {
          const k = answerKey[i];
          const chosen = answers[i];
          const right = k && chosen === k.correct;
          return (
            <div key={i} className="slab rounded-3xl p-4 sm:p-5">
              <div className="flex items-start gap-2">
                {right ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                )}
                <p className="whitespace-pre-wrap text-base font-semibold">
                  {i + 1}. {q.q}
                </p>
              </div>
              <div className="mt-3 space-y-1.5 sm:pl-7">
                {q.options.map((opt, j) => {
                  const isCorrect = k?.correct === j;
                  const isChosen = chosen === j;
                  return (
                    <div
                      key={j}
                      className={`rounded-xl px-3 py-1.5 text-sm ${
                        isCorrect
                          ? "bg-success/15 font-semibold text-foreground"
                          : isChosen
                            ? "bg-destructive/10 text-foreground line-through decoration-destructive/50"
                            : "text-muted-foreground"
                      }`}
                    >
                      {LETTERS[j]}) {opt}
                      {isCorrect && " ✓"}
                    </div>
                  );
                })}
                {chosen === null && <p className="text-sm italic text-muted-foreground">Skip kiya tha</p>}
                {k?.explanation && (
                  <p className="mt-2 rounded-xl bg-secondary px-3 py-2 text-sm leading-relaxed text-secondary-foreground">
                    {k.explanation}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={onHome}
        className="key key-gold flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-2xl px-3 font-display text-lg font-bold"
      >
        <RotateCcw className="h-4 w-4" /> {homeLabel}
      </button>
    </motion.div>
  );
};
