import { motion } from "framer-motion";
import { Brain, FileText, HelpCircle, Sparkles, GraduationCap, Lightbulb, Rocket, Wand2 } from "lucide-react";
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
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 h-64 w-64 rounded-full bg-primary/5 blur-3xl animate-pulse-slow" />
        <div className="absolute -bottom-32 -left-32 h-64 w-64 rounded-full bg-accent/5 blur-3xl animate-pulse-slow" style={{ animationDelay: "1.5s" }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="text-center relative z-10"
      >
        <motion.div 
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl gradient-primary shadow-glow animate-float"
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Wand2 className="h-10 w-10 text-primary-foreground" />
        </motion.div>
        <h1 className="font-display text-4xl font-bold tracking-tight">
          <span className="gradient-text">EduGenie AI</span>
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
            <span key={i} className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground">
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
          <motion.button
            key={i}
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSuggestionClick(s.text, s.mode)}
            className="group flex items-start gap-3 rounded-2xl glass glass-border p-4 text-left transition-shadow hover:shadow-glow"
          >
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${s.color}`}>
              <s.icon className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{s.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">{s.text}</p>
            </div>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
};

export default WelcomeScreen;
