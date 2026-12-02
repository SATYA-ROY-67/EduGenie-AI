import { MessageSquare, FileText, HelpCircle, CalendarClock, PenLine, type LucideIcon } from "lucide-react";

export type ChatMode = "chat" | "notes" | "quiz" | "plan" | "coach";

export interface ModeMeta {
  id: ChatMode;
  label: string;
  short: string;
  description: string;
  icon: LucideIcon;
  placeholder: string;
}

export const MODES: ModeMeta[] = [
  {
    id: "chat",
    label: "Chat",
    short: "💬",
    description: "Concept explanation in your language (Hinglish by default)",
    icon: MessageSquare,
    placeholder: "Ask EduGenie to explain any concept…",
  },
  {
    id: "notes",
    label: "Notes",
    short: "📝",
    description: "Structured study notes with headings",
    icon: FileText,
    placeholder: "Topic to generate structured notes for…",
  },
  {
    id: "quiz",
    label: "Quiz",
    short: "❓",
    description: "5 MCQs with answers",
    icon: HelpCircle,
    placeholder: "Topic to quiz you on…",
  },
  {
    id: "plan",
    label: "Study Plan",
    short: "📅",
    description: "Timeline-based personalized plan",
    icon: CalendarClock,
    placeholder: "Goal + deadline (e.g. Calculus exam in 2 weeks)…",
  },
  {
    id: "coach",
    label: "Writing Coach",
    short: "✍️",
    description: "Write in your own words: line-by-line guide, citations, originality self-check",
    icon: PenLine,
    placeholder: "Paste the source text or your draft, and tell me what you need…",
  },
];

export const getMode = (id: ChatMode): ModeMeta =>
  MODES.find((m) => m.id === id) ?? MODES[0];