import { motion } from "framer-motion";
import { Brain, FileText, HelpCircle, Sparkles, GraduationCap, Lightbulb, Rocket, ArrowUpRight } from "lucide-react";
import GenieOrb from "@/components/fx/GenieOrb";
import TiltCard from "@/components/fx/TiltCard";
import type { ChatMode } from "@/lib/modes";

interface WelcomeScreenProps {
  onSuggestionClick: (text: string, mode: ChatMode) => void;
}

const suggestions: {
  icon: typeof Brain;
  text: string;
  label: string;
  color: string;
  mode: ChatMode;
}[] = [
  { icon: Brain, text: "Explain Newton's laws in simple Hinglish with examples", label: "Explain a concept", color: "from-primary to-primary/70", mode: "chat" },
  { icon: FileText, text: "Make structured notes on Photosynthesis", label: "Generate notes", color: "from-accent to-accent/70", mode: "notes" },
  { icon: HelpCircle, text: "Quiz me on Indian History (5 MCQs)", label: "Take a quiz", color: "from-primary to-accent", mode: "quiz" },
  { icon: Lightbulb, text: "Study plan for JEE Maths in 30 days", label: "Plan my studies", color: "from-accent to-primary", mode: "plan" },
];

const features = [
  { icon: Sparkles, label: "Hinglish Explanations" },
  { icon: GraduationCap, label: "Smart Quizzes" },
  { icon: Rocket, label: "Personalized Plans" },
];

const WelcomeScreen = ({ onSuggestionClick }: WelcomeScreenProps) => {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 relative overflow-hidden">

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="text-center relative z-10"
      >
        <motion.div
          className="mx-auto mb-4 flex justify-center"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 180, damping: 16, delay: 0.05 }}
        >
          <GenieOrb />
        </motion.div>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          <span className="shine-text">EduGenie AI</span>
        </h1>
        <p className="mt-3 text-base text-muted-foreground max-w-lg mx-auto leading-relaxed">
          Your personal AI study companion. Get Hinglish explanations, structured notes, instant quizzes, and smart study plans — all in one place.
        </p>

        {/* Feature badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-5 flex items-center justify-center gap-3 flex-wrap"
        >
          {features.map((f, i) => (
            <span key={i} className="depth-card flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-secondary-foreground">
              <f.icon className="h-3 w-3 text-primary" />
              {f.label}
            </span>
          ))}
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="mt-10 grid w-full max-w-2xl grid-cols-1 sm:grid-cols-2 gap-3 relative z-10"
      >
        {suggestions.map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
          >
            <TiltCard
              onClick={() => onSuggestionClick(s.text, s.mode)}
              className="group edge-glow depth-card h-full rounded-2xl p-4 text-left transition-shadow hover:shadow-glow"
            >
              <span className="flex items-start gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${s.color} shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_6px_14px_-6px_hsl(var(--primary)/0.6)]`}>
                  <s.icon className="h-4 w-4 text-primary-foreground" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">{s.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100" />
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground leading-relaxed">{s.text}</span>
                </span>
              </span>
            </TiltCard>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
};

export default WelcomeScreen;
