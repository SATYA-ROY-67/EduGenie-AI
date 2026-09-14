import { motion } from "framer-motion";
import { MODES, type ChatMode } from "@/lib/modes";

interface ModeSelectorProps {
  value: ChatMode;
  onChange: (mode: ChatMode) => void;
  compact?: boolean;
}

const ModeSelector = ({ value, onChange, compact }: ModeSelectorProps) => {
  return (
    <div
      className={`flex w-full flex-wrap items-center gap-1.5 rounded-2xl border bg-popover/60 p-1.5 backdrop-blur ${
        compact ? "" : "shadow-sm"
      }`}
      role="tablist"
      aria-label="Assistant mode"
    >
      {MODES.map((m) => {
        const active = m.id === value;
        const Icon = m.icon;
        return (
          <button
            key={m.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(m.id)}
            className={`relative flex flex-1 min-w-[88px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
              active
                ? "text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {active && (
              <motion.span
                layoutId="mode-pill"
                className="absolute inset-0 rounded-xl gradient-primary shadow-sm"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <Icon className="h-3.5 w-3.5" />
              {m.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default ModeSelector;