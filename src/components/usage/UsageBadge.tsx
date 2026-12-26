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
      className={`key key-sm flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-sm font-semibold ${
        out
          ? "text-destructive"
          : low
            ? "text-accent"
            : ""
      }`}
    >
      <Zap className="h-4 w-4 fill-gold text-gold-foreground dark:text-gold" />
      <span className="tabular-nums">
        {usage.used}/{usage.limit}
      </span>
      <span className="hidden sm:inline">today</span>
    </button>
  );
};

export default UsageBadge;
