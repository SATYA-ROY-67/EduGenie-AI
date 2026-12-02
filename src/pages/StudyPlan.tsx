import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarCheck, CalendarDays, Check, Clock, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import StudyLayout from "@/components/study/StudyLayout";
import SubjectPicker from "@/components/study/SubjectPicker";
import LimitReachedDialog from "@/components/usage/LimitReachedDialog";
import { Progress } from "@/components/ui/progress";
import { useUsage } from "@/hooks/useUsage";
import {
  StudyToolsError,
  deletePlan,
  generatePlan,
  listPlans,
  saveCompletedTasks,
  type Level,
  type StudyPlan as Plan,
} from "@/lib/studyTools";

const LEVELS: { id: Level; label: string }[] = [
  { id: "beginner", label: "Shuru se" },
  { id: "average", label: "Thoda aata hai" },
  { id: "strong", label: "Revision" },
];

const taskKey = (day: number, task: number) => `${day}-${task}`;

/** Date for plan day N (day 1 = the day the plan was made). */
const dayDate = (plan: Plan, day: number) => {
  const d = new Date(plan.created_at);
  d.setDate(d.getDate() + day - 1);
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
};

const StudyPlan = () => {
  const navigate = useNavigate();
  const { usage, setUsage, refresh: refreshUsage } = useUsage();
  const [limitOpen, setLimitOpen] = useState(false);

  const [plans, setPlans] = useState<Plan[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [subject, setSubject] = useState<string>("Data Structures & Algorithms");
  const [examDate, setExamDate] = useState("");
  const [hours, setHours] = useState(2);
  const [level, setLevel] = useState<Level>("beginner");
  const [goal, setGoal] = useState("");
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await listPlans();
      setPlans(list);
      setActiveId((id) => id ?? list[0]?.id ?? null);
      if (list.length === 0) setShowForm(true);
    } catch (e) {
      console.error(e);
      toast.error("Plans load nahi hue. Refresh karke dekho.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const active = useMemo(() => plans.find((p) => p.id === activeId) ?? null, [plans, activeId]);

  const handleGenerate = async () => {
    if (!subject.trim()) {
      toast.error("Pehle subject choose karo.");
      return;
    }
    setGenerating(true);
    try {
      const { plan } = await generatePlan({
        subject: subject.trim(),
        examDate: examDate || undefined,
        hoursPerDay: hours,
        level,
        goal: goal.trim() || undefined,
      });
      setPlans((p) => [plan, ...p]);
      setActiveId(plan.id);
      setShowForm(false);
      toast.success("Plan ready! Roz ke tasks tick karte jao ✅");
    } catch (e) {
      if (e instanceof StudyToolsError) {
        if (e.code === "daily_limit_reached") {
          if (e.usage) setUsage(e.usage);
          setLimitOpen(true);
        } else if (e.status === 401) {
          toast.error("Please log in again.");
          navigate("/auth");
        } else toast.error(e.message);
      } else toast.error("Network error. Connection check karo.");
    } finally {
      setGenerating(false);
      refreshUsage();
    }
  };

  const toggleTask = async (plan: Plan, key: string) => {
    const prev = plan.completed_tasks ?? [];
    const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
    setPlans((ps) => ps.map((p) => (p.id === plan.id ? { ...p, completed_tasks: next } : p)));
    try {
      await saveCompletedTasks(plan.id, next);
    } catch {
      setPlans((ps) => ps.map((p) => (p.id === plan.id ? { ...p, completed_tasks: prev } : p)));
      toast.error("Save nahi hua. Dobara try karo.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Ye study plan delete karein?")) return;
    try {
      await deletePlan(id);
      const rest = plans.filter((p) => p.id !== id);
      setPlans(rest);
      setActiveId(rest[0]?.id ?? null);
      if (rest.length === 0) setShowForm(true);
    } catch {
      toast.error("Delete nahi hua.");
    }
  };

  const minDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  return (
    <StudyLayout usage={usage} onUsageClick={() => setLimitOpen(true)}>
      <LimitReachedDialog open={limitOpen} onOpenChange={setLimitOpen} usage={usage} />

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              Study <span className="gradient-text">Plan</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Exam date batao, EduGenie din-wise plan bana dega.</p>
          </div>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80"
            >
              <Plus className="h-3.5 w-3.5" /> New plan
            </button>
          )}
        </div>

        {showForm && (
          <section className="space-y-4 rounded-2xl border bg-popover/80 p-4 shadow-sm backdrop-blur-xl sm:p-5">
            <h2 className="font-display text-sm font-bold text-foreground">Kis subject ka plan chahiye?</h2>
            <SubjectPicker value={subject} onChange={setSubject} />

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" /> Exam date (optional)
                </span>
                <input
                  type="date"
                  min={minDate}
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary/40"
                />
                <span className="block text-[10px] text-muted-foreground">Khaali chhodo toh 7 din ka plan banega (max 30 din).</span>
              </label>
              <label className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" /> Roz kitne ghante? <b className="text-foreground">{hours}h</b>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={8}
                  step={0.5}
                  value={hours}
                  onChange={(e) => setHours(Number(e.target.value))}
                  className="w-full accent-[hsl(var(--primary))]"
                />
              </label>
            </div>

            <div className="flex rounded-xl bg-secondary p-1">
              {LEVELS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLevel(l.id)}
                  className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                    level === l.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <textarea
              maxLength={300}
              rows={2}
              placeholder="Weak topics ya goal (optional), e.g. Trees aur Graphs weak hain, MTE mein 20+ chahiye"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full resize-none rounded-xl border bg-background px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/40"
            />

            <div className="flex gap-2">
              {plans.length > 0 && (
                <button
                  onClick={() => setShowForm(false)}
                  className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium text-secondary-foreground hover:bg-secondary/80"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl gradient-primary px-3 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Plan ban raha hai…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Generate my plan
                  </>
                )}
              </button>
            </div>
            <p className="text-center text-[11px] text-muted-foreground">Naya plan banane mein 1 daily message lagta hai.</p>
          </section>
        )}

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {plans.length > 1 && (
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {plans.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setActiveId(p.id)}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      p.id === activeId
                        ? "border-primary bg-primary/10 text-primary"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            )}
            {active && <PlanView plan={active} onToggle={toggleTask} onDelete={handleDelete} />}
          </>
        )}
      </motion.div>
    </StudyLayout>
  );
};

const PlanView = ({
  plan,
  onToggle,
  onDelete,
}: {
  plan: Plan;
  onToggle: (plan: Plan, key: string) => void;
  onDelete: (id: string) => void;
}) => {
  const days = plan.plan?.days ?? [];
  const totalTasks = days.reduce((n, d) => n + d.tasks.length, 0);
  const done = (plan.completed_tasks ?? []).length;
  const pct = totalTasks ? Math.round((done / totalTasks) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-popover/80 p-4 shadow-sm backdrop-blur-xl sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-foreground">{plan.title}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {days.length} din · {plan.hours_per_day}h/day
              {plan.exam_date &&
                ` · Exam ${new Date(`${plan.exam_date}T00:00:00`).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                })}`}
            </p>
          </div>
          <button
            onClick={() => onDelete(plan.id)}
            aria-label="Delete plan"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        {plan.plan?.summary && <p className="mt-3 text-sm leading-relaxed text-foreground/90">{plan.plan.summary}</p>}
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between text-[11px] font-medium text-muted-foreground">
            <span>Progress</span>
            <span className="tabular-nums">
              {done}/{totalTasks} tasks · {pct}%
            </span>
          </div>
          <Progress value={pct} className="h-1.5" />
        </div>
      </div>

      <ol className="space-y-2.5">
        {days.map((d) => {
          const keys = d.tasks.map((_, i) => taskKey(d.day, i));
          const dayDone = keys.every((k) => plan.completed_tasks?.includes(k));
          return (
            <li
              key={d.day}
              className={`rounded-2xl border p-4 backdrop-blur-xl transition-colors ${
                dayDone ? "border-accent/30 bg-accent/5" : "bg-popover/80"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-7 shrink-0 items-center justify-center rounded-lg px-2 text-[11px] font-bold ${
                    dayDone ? "bg-accent text-accent-foreground" : "gradient-primary text-primary-foreground"
                  }`}
                >
                  {dayDone ? <CalendarCheck className="h-3.5 w-3.5" /> : `Day ${d.day}`}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{d.title}</p>
                  <p className="text-[10px] text-muted-foreground">{dayDate(plan, d.day)}</p>
                </div>
              </div>
              <ul className="mt-3 space-y-1.5">
                {d.tasks.map((t, i) => {
                  const k = taskKey(d.day, i);
                  const checked = plan.completed_tasks?.includes(k);
                  return (
                    <li key={k}>
                      <button
                        onClick={() => onToggle(plan, k)}
                        className="flex w-full items-start gap-2.5 rounded-lg px-1 py-1 text-left text-sm transition-colors hover:bg-secondary/60"
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            checked ? "border-accent bg-accent text-accent-foreground" : "border-muted-foreground/40"
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span className={checked ? "text-muted-foreground line-through" : "text-foreground"}>{t}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {d.tip && <p className="mt-2 rounded-lg bg-secondary px-2.5 py-1.5 text-xs text-secondary-foreground">💡 {d.tip}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default StudyPlan;
