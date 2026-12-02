import { Link } from "react-router-dom";
import { CalendarCheck, Target } from "lucide-react";

/** Sidebar shortcuts to the Daily Quiz and Study Plan pages. */
const StudyToolsNav = () => (
  <div className="mb-3 grid grid-cols-2 gap-2">
    <Link
      to="/quiz"
      className="flex items-center justify-center gap-1.5 rounded-xl border bg-background/60 px-2 py-2 text-xs font-semibold text-sidebar-foreground transition-colors hover:border-primary/40 hover:text-primary"
    >
      <Target className="h-3.5 w-3.5 text-primary" />
      Daily Quiz
    </Link>
    <Link
      to="/plan"
      className="flex items-center justify-center gap-1.5 rounded-xl border bg-background/60 px-2 py-2 text-xs font-semibold text-sidebar-foreground transition-colors hover:border-primary/40 hover:text-primary"
    >
      <CalendarCheck className="h-3.5 w-3.5 text-accent" />
      Study Plan
    </Link>
  </div>
);

export default StudyToolsNav;
