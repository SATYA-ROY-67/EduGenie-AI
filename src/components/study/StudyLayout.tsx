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
  `flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-sm font-semibold transition-colors sm:px-4 ${
    isActive ? "bg-gold text-gold-foreground" : "text-muted-foreground hover:text-foreground"
  }`;

/** Shared shell for the Daily Quiz and Study Plan pages (same look as chat). */
const StudyLayout = ({ children, usage, onUsageClick }: StudyLayoutProps) => (
  <div className="relative flex min-h-screen w-full flex-col bg-background">
    <header className="sticky top-0 z-20 flex items-center justify-between on-deep gap-2 bg-[hsl(187_84%_15%)] px-3 pb-2 pt-2.5 sm:px-5">
      <Link
        to="/"
        className="key key-sm flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold"
        aria-label="Back to chat"
      >
        <ArrowLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Chat</span>
      </Link>

      <nav className="well flex items-center gap-1.5 rounded-2xl p-1.5">
        <NavLink to="/quiz" className={tabClass}>
          <Target className="hidden h-4 w-4 sm:block" />
          Daily Quiz
        </NavLink>
        <NavLink to="/plan" className={tabClass}>
          <CalendarCheck className="hidden h-4 w-4 sm:block" />
          Study Plan
        </NavLink>
      </nav>

      <UsageBadge usage={usage} onClick={onUsageClick} />
    </header>

    <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-5">{children}</main>
  </div>
);

export default StudyLayout;
