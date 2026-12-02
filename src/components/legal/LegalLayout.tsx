import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Wand2 } from "lucide-react";

/** Simple readable page shell for Privacy, Terms and Delete-account pages. */
export const LegalLayout = ({ title, updated, children }: { title: string; updated: string; children: ReactNode }) => (
  <div className="relative min-h-screen w-full overflow-x-hidden bg-background">
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-32 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-primary/[0.06] blur-3xl" />
    </div>
    <div className="relative z-10 mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to EduGenie
      </Link>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary shadow-glow">
          <Wand2 className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">{title}</h1>
          <p className="text-xs text-muted-foreground">Last updated: {updated}</p>
        </div>
      </div>
      <article className="space-y-6 rounded-2xl border bg-popover/80 p-5 text-sm leading-relaxed text-foreground/90 shadow-sm backdrop-blur-xl sm:p-7">
        {children}
      </article>
      <LegalLinks className="mt-6 justify-center" />
    </div>
  </div>
);

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2">
    <h2 className="font-display text-base font-bold text-foreground">{title}</h2>
    {children}
  </section>
);

export const Bullets = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc space-y-1 pl-5 marker:text-primary">
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

export const LegalLinks = ({ className = "" }: { className?: string }) => (
  <nav className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground ${className}`}>
    <Link to="/privacy" className="hover:text-foreground hover:underline">Privacy Policy</Link>
    <Link to="/terms" className="hover:text-foreground hover:underline">Terms of Use</Link>
    <Link to="/delete-account" className="hover:text-foreground hover:underline">Delete account</Link>
  </nav>
);
