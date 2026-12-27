import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Loader2, Mail, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { signInWithGoogle } from "@/lib/googleLogin";
import GenieScene from "@/components/fx/GenieScene";
import Icon3D, { type Icon3DName } from "@/components/fx/Icon3D";
import { LegalLinks } from "@/components/legal/LegalLayout";
import { emailRedirectUrl, isNativeApp } from "@/lib/platform";

type AuthMode = "signin" | "signup";

const GoogleIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
  </svg>
);

const TOOLS: { icon: Icon3DName; title: string; text: string; field: string }[] = [
  { icon: "notes", title: "Notes jo samajh aaye", text: "Topic likho, headings aur examples ke saath saaf notes mil jayenge.", field: "field-peacock on-deep" },
  { icon: "quiz", title: "Roz 10 sawaal", text: "Daily quiz do, har answer ki wajah Hinglish mein padho aur streak banao.", field: "field-gold" },
  { icon: "plan", title: "Exam tak ka plan", text: "Exam date batao, din-wise plan ready. Bas roz ke tasks tick karte jao.", field: "field-rani" },
];

const Auth = () => {
  const { session, loading } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  if (!loading && session) return <Navigate to={from} replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      toast.error("Enter your email and a password of at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: emailRedirectUrl() },
        });
        if (error) throw error;
        // With email confirmation on, Supabase returns no session yet.
        if (!data.session) setCheckEmail(true);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    const { error } = await signInWithGoogle();
    if (error) toast.error(error.message);
    // On the website the page navigates away to Google; in the app an in-app browser opens.
    if (error || isNativeApp) setBusy(false);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background">
      <div className="field-peacock on-deep relative">
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-x-10 px-4 pb-14 pt-5 sm:px-8 lg:min-h-[min(100vh,860px)] lg:grid-cols-[minmax(0,1fr)_400px] lg:pb-10">
          <section className="min-w-0 self-stretch lg:flex lg:flex-col">
            <p className="flex items-center gap-2 font-display text-xl font-bold">
              <Icon3D name="face" className="h-10 w-10" />
              EduGenie AI
            </p>
            <h1 className="mt-5 max-w-[15ch] font-display text-[2.35rem] font-extrabold leading-[1.02] sm:text-5xl lg:mt-8 lg:text-6xl">
              Doubt batao, genie samjhayega
            </h1>
            <p className="mt-3 max-w-[44ch] text-base text-muted-foreground sm:text-lg">
              Concepts, notes, quiz aur exam plan. Sab kuch simple Hinglish mein, bilkul free.
            </p>
            <p lang="en" className="mt-1.5 max-w-[48ch] text-base text-muted-foreground">
              An AI study companion that explains any topic in the student's own language.
            </p>
            <Link
              to="/demo"
              className="key key-gold relative z-10 mt-5 inline-flex h-12 items-center gap-2 self-start rounded-2xl px-6 font-display text-lg font-bold"
            >
              <Sparkles className="h-5 w-5" /> Try demo, no login
            </Link>
            <GenieScene floaters className="relative -mx-4 h-[290px] sm:h-[380px] lg:mx-0 lg:-mt-6 lg:h-auto lg:min-h-[400px] lg:flex-1" />
          </section>

          <section className="relative z-10 mx-auto w-full max-w-[420px]" aria-label="Log in">
            <div className="page-colours slab rounded-[1.75rem] p-5 sm:p-7">
              {!checkEmail && (
                <div className="mb-5">
                  <h2 className="font-display text-2xl font-bold leading-tight">
                    {mode === "signin" ? "Welcome back!" : "Free account banao"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {mode === "signin" ? "Chalo padhai shuru karein." : "Roz free messages, koi card nahi chahiye."}
                  </p>
                </div>
              )}
          {checkEmail ? (
            <div className="py-4 text-center">
              <Icon3D name="chat" className="mx-auto mb-2 h-24 w-24" />
              <h2 className="font-display text-xl font-bold text-foreground">Check your email</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                We sent a confirmation link to <span className="font-medium text-foreground">{email}</span>.
                Open it to finish signing up.
              </p>
              <button
                onClick={() => {
                  setCheckEmail(false);
                  setMode("signin");
                }}
                className="mt-4 text-sm font-semibold text-primary hover:underline"
              >
                Back to login
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={busy}
                className="key flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl px-3 font-semibold ring-1 ring-inset ring-border"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              <div className="my-4 flex items-center gap-3 text-sm text-muted-foreground">
                <div className="h-px flex-1 bg-border" />
                ya email se
                <div className="h-px flex-1 bg-border" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <label className="well flex h-12 items-center gap-2.5 rounded-2xl px-4">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <input
                    type="email"
                    aria-label="Email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
                    required
                  />
                </label>
                <label className="well flex h-12 items-center gap-2.5 rounded-2xl px-4">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  <input
                    type="password"
                    aria-label="Password"
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    placeholder="Password (min 6 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
                    minLength={6}
                    required
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="key key-gold flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-2xl px-3 font-display text-lg font-bold"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === "signin" ? "Log in" : "Create free account"}
                </button>
              </form>

              <p className="mt-4 text-center text-sm text-muted-foreground">
                {mode === "signin" ? "New to EduGenie? " : "Already have an account? "}
                <button
                  type="button"
                  onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  {mode === "signin" ? "Create an account" : "Log in"}
                </button>
              </p>
            </>
          )}
            </div>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Continue karke aap hamari{" "}
              <Link to="/terms" className="underline hover:text-foreground">Terms</Link> aur{" "}
              <Link to="/privacy" className="underline hover:text-foreground">Privacy Policy</Link> se agree karte ho.
            </p>
          </section>
        </div>
      </div>

      <section className="mx-auto max-w-[1240px] px-4 py-14 sm:px-8 lg:py-20">
        <h2 className="max-w-[18ch] font-display text-3xl font-extrabold leading-tight sm:text-4xl">
          Padhai ke teen kaam, ek hi jagah
        </h2>
        <div className="mt-16 grid gap-x-6 gap-y-16 md:grid-cols-3">
          {TOOLS.map((t) => (
            <article key={t.icon} className={`field ${t.field} relative rounded-[1.75rem] px-6 pb-8 pt-28`}>
              <Icon3D name={t.icon} className="pic-shadow absolute -top-10 left-5 h-36 w-36" />
              <h3 className="font-display text-2xl font-bold leading-tight">{t.title}</h3>
              <p className="mt-1.5 text-base text-muted-foreground">{t.text}</p>
            </article>
          ))}
        </div>
        <LegalLinks className="mt-14 justify-center" />
      </section>
    </div>
  );
};

export default Auth;
