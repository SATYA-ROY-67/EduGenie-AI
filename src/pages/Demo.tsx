import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ChatInput from "@/components/ChatInput";
import ChatMessage, { type Message } from "@/components/ChatMessage";
import Icon3D from "@/components/fx/Icon3D";
import { PlayView, ResultView } from "@/components/study/QuizViews";
import { streamDemo } from "@/lib/chatApi";
import { DEMO_ANSWER_KEY, DEMO_QUESTIONS, DEMO_QUIZ, scoreDemoQuiz } from "@/lib/demo";

type Tab = "chat" | "quiz";

const NOTES = {
  saved: "Live AI is busy right now, so this is a saved sample answer.",
  visitor_limit: "You have used today's free demo questions. Create a free account to keep asking.",
  bad_question: "That question is too long for the demo. Please keep it under 400 characters.",
  unavailable: "Live AI is not available right now. Try one of the sample questions above.",
};

const DemoChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const questionRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => abortRef.current?.abort(), []);
  // Bring the new question to the top once, so the answer is read from its start.
  useEffect(() => {
    if (busy) questionRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [busy]);

  const ask = async (question: string) => {
    if (busy) return;
    const history: Message[] = [...messages, { role: "user", content: question }];
    const show = (content: string) => setMessages([...history, { role: "assistant", content }]);
    const controller = new AbortController();
    abortRef.current = controller;
    setNote(null);
    setBusy(true);
    show("");

    let answer = "";
    let reason: string | undefined;
    try {
      await streamDemo({
        messages: history,
        signal: controller.signal,
        onDelta: (chunk) => {
          answer += chunk;
          show(answer);
        },
        onError: (_status, body) => {
          reason = body?.error;
        },
      });
    } catch (e) {
      if (!controller.signal.aborted) console.warn("Demo answer failed:", e);
    }
    if (abortRef.current !== controller) return;
    setBusy(false);
    if (answer) return;
    if (controller.signal.aborted) {
      setMessages(messages);
      return;
    }

    const sample = DEMO_QUESTIONS.find((q) => q.question === question);
    if (sample) {
      show(sample.savedAnswer);
      setNote(reason === "visitor_limit" ? `${NOTES.visitor_limit} This is a saved sample answer.` : NOTES.saved);
    } else {
      // Drop the question that got no answer, so the next one starts clean.
      setMessages(messages);
      setNote(NOTES[reason as keyof typeof NOTES] ?? NOTES.unavailable);
    }
  };

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {DEMO_QUESTIONS.map((q) => (
          <button
            key={q.question}
            onClick={() => ask(q.question)}
            disabled={busy}
            className="key flex flex-col rounded-2xl px-4 py-3 text-left"
          >
            <span className="block font-display font-bold leading-tight">{q.label}</span>
            <span className="mt-1 block text-sm leading-snug text-muted-foreground">{q.question}</span>
          </button>
        ))}
      </div>

      {/* Extra height while answering leaves room to bring the question to the top. */}
      <div className={`-mx-4 mt-3 ${busy ? "min-h-[80vh]" : ""}`}>
        {messages.map((m, i) => (
          <div key={i} ref={i === messages.length - 2 ? questionRef : undefined} className="scroll-mt-16">
            <ChatMessage
              message={m}
              busy={busy}
              isStreaming={busy && i === messages.length - 1 && m.role === "assistant"}
            />
          </div>
        ))}
      </div>
      {note && (
        <p role="status" className="mt-2 rounded-2xl bg-secondary px-4 py-3 text-sm font-medium text-secondary-foreground">
          {note}{" "}
          <Link to="/auth" className="font-semibold text-primary underline underline-offset-4">
            Create free account
          </Link>
        </p>
      )}

      <div className="-mx-3 sm:-mx-5">
        <ChatInput
          onSend={ask}
          disabled={busy}
          isStreaming={busy}
          onStop={() => abortRef.current?.abort()}
          placeholder="Or ask your own question, in any language…"
        />
      </div>
    </div>
  );
};

const newAnswers = (): (number | null)[] => Array(DEMO_QUIZ.total).fill(null);

const DemoQuiz = ({ onExit }: { onExit: () => void }) => {
  const [answers, setAnswers] = useState(newAnswers);
  const [current, setCurrent] = useState(0);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <ResultView
        quiz={DEMO_QUIZ}
        answers={answers}
        answerKey={DEMO_ANSWER_KEY}
        score={scoreDemoQuiz(answers)}
        streak={0}
        homeLabel="Try again"
        onHome={() => {
          setAnswers(newAnswers());
          setCurrent(0);
          setDone(false);
        }}
      />
    );
  }
  return (
    <PlayView
      quiz={DEMO_QUIZ}
      current={current}
      setCurrent={setCurrent}
      answers={answers}
      setAnswers={setAnswers}
      submitting={false}
      onSubmit={() => {
        setDone(true);
        window.scrollTo({ top: 0 });
      }}
      onExit={onExit}
      exitLabel="Back to questions"
    />
  );
};

const TABS: { id: Tab; label: string }[] = [
  { id: "chat", label: "Ask the genie" },
  { id: "quiz", label: "Take a quiz" },
];

/** Public page: try EduGenie without an account. */
const Demo = () => {
  const [tab, setTab] = useState<Tab>("chat");

  return (
    <div className="min-h-screen w-full bg-background" lang="en">
      <header className="on-deep sticky top-0 z-20 flex items-center justify-between gap-3 bg-[hsl(187_84%_15%)] px-3 pb-2 pt-2.5 sm:px-5">
        <Link to="/auth" className="flex items-center gap-2 font-display text-lg font-bold">
          <Icon3D name="face" className="h-9 w-9" /> EduGenie AI
        </Link>
        <Link to="/auth" className="key key-sm key-gold flex h-10 items-center rounded-xl px-4 text-sm font-bold">
          Create free account
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-5">
        <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">Try EduGenie, no login</h1>
        <p className="mt-2 max-w-[60ch] text-base text-muted-foreground sm:text-lg">
          EduGenie answers in the language the student writes in. Pick a sample question or type your own.
        </p>

        <div role="group" aria-label="Demo" className="well mb-6 mt-5 inline-flex gap-1.5 rounded-2xl p-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`key key-sm h-10 rounded-xl px-4 text-sm font-semibold ${tab === t.id ? "key-primary" : ""}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Hidden, not removed, so the chat is still there after a look at the quiz. */}
        <div hidden={tab !== "chat"}>
          <DemoChat />
        </div>
        {tab === "quiz" && <DemoQuiz onExit={() => setTab("chat")} />}
      </main>
    </div>
  );
};

export default Demo;
