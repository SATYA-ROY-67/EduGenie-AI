import { Settings2, Thermometer, BarChart3, X } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

export interface ModelConfig {
  temperature: number;
  topP: number;
}

interface ModelConfigPanelProps {
  config: ModelConfig;
  onChange: (config: ModelConfig) => void;
}

const presets = [
  { label: "Precise", temp: 0.1, topP: 0.8, desc: "Best for factual Q&A" },
  { label: "Balanced", temp: 0.4, topP: 0.9, desc: "Good for most tasks" },
  { label: "Creative", temp: 0.8, topP: 0.95, desc: "More varied answers" },
];

const ModelConfigPanel = ({ config, onChange }: ModelConfigPanelProps) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all ${
          open ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
        }`}
      >
        <Settings2 className="h-4 w-4" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 top-11 z-50 w-80 rounded-2xl border bg-popover p-5 shadow-xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-sm font-semibold text-foreground">
                  Model Configuration
                </h3>
                <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Presets */}
              <div className="flex gap-2 mb-5">
                {presets.map((p) => {
                  const active = Math.abs(config.temperature - p.temp) < 0.05 && Math.abs(config.topP - p.topP) < 0.05;
                  return (
                    <button
                      key={p.label}
                      onClick={() => onChange({ temperature: p.temp, topP: p.topP })}
                      className={`flex-1 rounded-xl px-2 py-2 text-center transition-all ${
                        active
                          ? "gradient-primary text-primary-foreground shadow-sm"
                          : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                      }`}
                    >
                      <span className="text-xs font-semibold">{p.label}</span>
                      <span className={`block text-[10px] mt-0.5 ${active ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                        {p.desc}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-5">
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <Thermometer className="h-3.5 w-3.5 text-primary" />
                      Temperature
                    </div>
                    <span className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-mono font-semibold text-secondary-foreground">
                      {config.temperature.toFixed(2)}
                    </span>
                  </div>
                  <Slider
                    value={[config.temperature]}
                    onValueChange={([v]) => onChange({ ...config, temperature: v })}
                    min={0}
                    max={1}
                    step={0.05}
                    className="w-full"
                  />
                  <p className="mt-1.5 text-[11px] text-muted-foreground leading-relaxed">
                    Controls randomness. Lower = more focused and deterministic. Higher = more creative.
                  </p>
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <BarChart3 className="h-3.5 w-3.5 text-accent" />
                      Top-p (Nucleus Sampling)
                    </div>
                    <span className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-mono font-semibold text-secondary-foreground">
                      {config.topP.toFixed(2)}
                    </span>
                  </div>
                  <Slider
                    value={[config.topP]}
                    onValueChange={([v]) => onChange({ ...config, topP: v })}
                    min={0}
                    max={1}
                    step={0.05}
                    className="w-full"
                  />
                  <p className="mt-1.5 text-[11px] text-muted-foreground leading-relaxed">
                    Controls diversity via nucleus sampling. Lower = safer responses. Higher = broader expression.
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ModelConfigPanel;
