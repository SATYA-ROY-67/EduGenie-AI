import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowLeft, CalendarCheck, Target } from "lucide-react";
import UsageBadge from "@/components/usage/UsageBadge";
import type { Usage } from "@/hooks/useUsage";

interface StudyLayoutProps {
  children: ReactNode;
  usage: Usage | null;
  onUsageClick?: () => void;
}

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
    isActive ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
  }`;

/** Shared shell for the Daily Quiz and Study Plan pages (same look as chat). */
const StudyLayout = ({ children, usage, onUsageClick }: StudyLayoutProps) => (
  <div className="relative flex min-h-screen w-full flex-col bg-background">
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute -top-32 left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-primary/[0.04] blur-3xl" />
      <div className="absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-accent/[0.04] blur-3xl" />
    </div>

    <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b bg-background/70 px-3 py-3 backdrop-blur-xl sm:px-5">
      <Link
        to="/"
        className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Chat</span>
      </Link>

      <nav className="flex items-center gap-1 rounded-xl bg-secondary p-1">
        <NavLink to="/quiz" className={tabClass}>
          <Target className="h-3.5 w-3.5" />
          Daily Quiz
        </NavLink>
        <NavLink to="/plan" className={tabClass}>
          <CalendarCheck className="h-3.5 w-3.5" />
          Study Plan
        </NavLink>
      </nav>

      <UsageBadge usage={usage} onClick={onUsageClick} />
    </header>

    <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-5">{children}</main>
  </div>
);

export default StudyLayout;
