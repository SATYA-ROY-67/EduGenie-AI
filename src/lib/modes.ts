import { MessageSquare, FileText, HelpCircle, CalendarClock, type LucideIcon } from "lucide-react";

export type ChatMode = "chat" | "notes" | "quiz" | "plan";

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
    description: "Concept explanation in simple Hinglish",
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
];

export const getMode = (id: ChatMode): ModeMeta =>
  MODES.find((m) => m.id === id) ?? MODES[0];