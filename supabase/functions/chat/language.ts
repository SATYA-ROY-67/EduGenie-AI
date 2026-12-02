// Lightweight language / script detection for the student's latest message.
//
// The model already sees the student's text, but smaller models (e.g. Llama 3 8B)
// often drift back to English or Hinglish. Passing an explicit hint in the system
// prompt keeps replies in the student's own language. No external calls, no deps,
// so this runs the same in Deno (edge function) and in Vitest.

export interface LanguageGuess {
  /** Short id, e.g. "hinglish", "hindi", "tamil", "english". */
  id: string;
  /** Human readable instruction target, used inside the system prompt. */
  label: string;
}

interface ScriptRule {
  re: RegExp;
  guess: LanguageGuess;
}

// Order matters only for mixed text; we pick the script with the most characters.
const SCRIPTS: ScriptRule[] = [
  { re: /[ऀ-ॿ]/g, guess: { id: "hindi", label: "Hindi written in Devanagari script (or Marathi/Nepali if the student is clearly using that)" } },
  { re: /[਀-੿]/g, guess: { id: "punjabi", label: "Punjabi written in Gurmukhi script" } },
  { re: /[ঀ-৿]/g, guess: { id: "bengali", label: "Bengali (or Assamese) in Bengali script" } },
  { re: /[઀-૿]/g, guess: { id: "gujarati", label: "Gujarati in Gujarati script" } },
  { re: /[଀-୿]/g, guess: { id: "odia", label: "Odia in Odia script" } },
  { re: /[஀-௿]/g, guess: { id: "tamil", label: "Tamil in Tamil script" } },
  { re: /[ఀ-౿]/g, guess: { id: "telugu", label: "Telugu in Telugu script" } },
  { re: /[ಀ-೿]/g, guess: { id: "kannada", label: "Kannada in Kannada script" } },
  { re: /[ഀ-ൿ]/g, guess: { id: "malayalam", label: "Malayalam in Malayalam script" } },
  { re: /[؀-ۿݐ-ݿ]/g, guess: { id: "urdu", label: "Urdu (or Arabic) in Perso-Arabic script, matching whichever the student used" } },
  { re: /[Ѐ-ӿ]/g, guess: { id: "cyrillic", label: "the student's language in Cyrillic script (e.g. Russian)" } },
  { re: /[぀-ヿ]/g, guess: { id: "japanese", label: "Japanese" } },
  { re: /[가-힯]/g, guess: { id: "korean", label: "Korean" } },
  { re: /[一-鿿]/g, guess: { id: "chinese", label: "Chinese" } },
];

// Common romanized Hindi/Urdu words. Two or more hits in Latin text => Hinglish.
const HINGLISH_WORDS = new Set([
  "hai", "hain", "ho", "hoon", "hu", "tha", "thi",
  "kya", "kyu", "kyun", "kaise", "kaisa", "kaun", "kab", "kahan", "kitna", "kitne",
  "mujhe", "mujhko", "mera", "meri", "mere", "tum", "tera", "teri", "aap", "apna", "apne",
  "nahi", "nhi", "nahin", "haan", "han", "acha", "accha", "achha", "theek", "thik",
  "samjhao", "samjha", "samjhna", "batao", "bata", "bataiye", "samajh", "smjh", "smjhao",
  "karo", "kro", "krna", "karna", "kar", "kr", "raha", "rahi", "rhe", "rha",
  "ka", "ki", "ke", "ko", "se", "mein", "me", "pe", "par", "aur", "ya", "bhi", "toh", "to",
  "yeh", "ye", "woh", "wo", "isme", "usme", "iska", "uska", "kuch", "sab", "bahut", "bohot",
  "chahiye", "sakta", "sakte", "padhna", "padhai", "yaar", "bhai", "matlab", "jaldi",
]);
// Words that are also very common English and would cause false positives.
const AMBIGUOUS = new Set(["to", "me", "par", "ho", "han", "hu", "ya", "kar", "se", "ki", "ka", "ke", "ko", "pe"]);

export const HINGLISH: LanguageGuess = {
  id: "hinglish",
  label: "Hinglish (Hindi written in Roman/English letters, mixed with English terms)",
};
export const ENGLISH: LanguageGuess = { id: "english", label: "English" };

export function detectLanguage(text: string): LanguageGuess | null {
  const sample = (text ?? "").slice(0, 2000);
  if (!sample.trim()) return null;

  let best: { count: number; guess: LanguageGuess } | null = null;
  for (const { re, guess } of SCRIPTS) {
    const count = sample.match(re)?.length ?? 0;
    if (count > 0 && (!best || count > best.count)) best = { count, guess };
  }
  const latinCount = sample.match(/[A-Za-z]/g)?.length ?? 0;
  // A non-Latin script wins if it is a meaningful part of the message
  // (students often paste English terms inside a Tamil/Hindi sentence).
  if (best && best.count * 3 >= latinCount) return best.guess;

  if (latinCount === 0) return null;

  const words = sample.toLowerCase().match(/[a-z]+/g) ?? [];
  let strong = 0;
  let weak = 0;
  for (const w of words) {
    if (!HINGLISH_WORDS.has(w)) continue;
    if (AMBIGUOUS.has(w)) weak++;
    else strong++;
  }
  if (strong >= 2 || (strong >= 1 && weak >= 2) || (words.length <= 4 && strong >= 1)) {
    return HINGLISH;
  }

  // Pure English-looking Latin text. Other Latin-script languages (Spanish,
  // French...) are handled by the general "match the student" rule in the prompt.
  const englishHits = words.filter((w) => ENGLISH_HINTS.has(w)).length;
  if (englishHits >= 2 || (words.length <= 3 && englishHits >= 1)) return ENGLISH;
  return null;
}

const ENGLISH_HINTS = new Set([
  "the", "is", "are", "what", "how", "why", "explain", "please", "can", "you", "me", "about",
  "and", "of", "in", "for", "with", "this", "that", "my", "give", "make", "notes", "write",
]);

/** Most recent user message text, or "" if none. */
export function lastUserText(messages: unknown): string {
  if (!Array.isArray(messages)) return "";
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i] as { role?: string; content?: unknown };
    if (m?.role === "user" && typeof m.content === "string") return m.content;
  }
  return "";
}

/** System prompt line telling the model which language to answer in. */
export function languageInstruction(messages: unknown): string {
  const guess = detectLanguage(lastUserText(messages));
  if (!guess) {
    return `Language for this reply: match the language and script of the student's latest message. If it is unclear, use Hinglish.`;
  }
  return `Language for this reply: the student's latest message looks like ${guess.label}. Reply and explain in that same language and script, unless the student has asked for a different language.`;
}
