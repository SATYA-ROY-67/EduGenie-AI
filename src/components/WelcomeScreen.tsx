import { motion } from "framer-motion";
import GenieScene from "@/components/fx/GenieScene";
import Icon3D, { type Icon3DName } from "@/components/fx/Icon3D";
import TiltCard from "@/components/fx/TiltCard";
import type { ChatMode } from "@/lib/modes";

interface WelcomeScreenProps {
  onSuggestionClick: (text: string, mode: ChatMode) => void;
}

const suggestions: { icon: Icon3DName; text: string; label: string; mode: ChatMode }[] = [
  { icon: "books", text: "Explain Newton's laws in simple Hinglish with examples", label: "Explain a concept", mode: "chat" },
  { icon: "notes", text: "Make structured notes on Photosynthesis", label: "Generate notes", mode: "notes" },
  { icon: "quiz", text: "Quiz me on Indian History (5 MCQs)", label: "Take a quiz", mode: "quiz" },
  { icon: "plan", text: "Study plan for JEE Maths in 30 days", label: "Plan my studies", mode: "plan" },
];

const WelcomeScreen = ({ onSuggestionClick }: WelcomeScreenProps) => (
  <div className="mx-auto w-full max-w-4xl px-4 pb-6 pt-10 sm:px-6 sm:pt-14">
    {/* The genie is taller than its panel, so it stands out of the page. */}
    <section className="field field-peacock on-deep relative flex min-h-[220px] items-center rounded-[2rem] sm:min-h-[270px]">
      <div className="relative z-10 w-[56%] py-6 pl-5 sm:w-1/2 sm:pl-9">
        <h1 className="font-display text-[1.85rem] font-extrabold leading-[1.05] sm:text-5xl">Aaj kya samajhna hai?</h1>
        <p className="mt-2.5 max-w-[34ch] text-sm text-muted-foreground sm:text-lg sm:leading-snug">
          Koi bhi doubt poocho. Hinglish mein, example ke saath samjhaunga.
        </p>
      </div>
      <GenieScene className="absolute bottom-1 right-0 h-[118%] w-[50%] sm:bottom-2 sm:right-4 sm:h-[122%] sm:w-[46%]" />
    </section>

    <div className="mt-7 grid gap-x-4 gap-y-5 sm:grid-cols-2">
      {suggestions.map((s, i) => (
        <motion.div
          key={s.mode}
          initial={{ y: 14 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.4, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <TiltCard
            onClick={() => onSuggestionClick(s.text, s.mode)}
            className="key flex min-h-[92px] items-center rounded-3xl py-2.5 pl-2.5 pr-5 text-left"
          >
            <span className="flex items-center gap-3">
              <Icon3D name={s.icon} className="pic-shadow h-[72px] w-[72px] shrink-0" />
              <span className="min-w-0">
                <span className="block font-display text-lg font-bold leading-tight">{s.label}</span>
                <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{s.text}</span>
              </span>
            </span>
          </TiltCard>
        </motion.div>
      ))}
    </div>
  </div>
);

export default WelcomeScreen;
