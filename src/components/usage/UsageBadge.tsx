import { Zap } from "lucide-react";
import type { Usage } from "@/hooks/useUsage";

interface UsageBadgeProps {
  usage: Usage | null;
  onClick?: () => void;
}

/** Compact "12/20 today" pill for the header. */
const UsageBadge = ({ usage, onClick }: UsageBadgeProps) => {
  if (!usage) return null;
  const low = usage.remaining <= Math.max(3, Math.ceil(usage.limit * 0.15));
  const out = usage.remaining <= 0;

  return (
    <button
      onClick={onClick}
      title={`${usage.remaining} of ${usage.limit} messages left today`}
      className={`flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors ${
        out
          ? "bg-destructive/10 text-destructive hover:bg-destructive/15"
          : low
            ? "bg-accent/10 text-accent hover:bg-accent/15"
            : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
      }`}
    >
      <Zap className="h-3 w-3" />
      <span className="tabular-nums">
        {usage.used}/{usage.limit}
      </span>
      <span className="hidden sm:inline">today</span>
    </button>
  );
};

export default UsageBadge;
