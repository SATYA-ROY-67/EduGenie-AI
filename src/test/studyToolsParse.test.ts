import { describe, expect, it } from "vitest";
import { extractJson, validatePlan, validateQuiz } from "../../supabase/functions/study-tools/parse";

const question = (over: Record<string, unknown> = {}) => ({
  q: "2 + 2?",
  options: ["3", "4", "5", "6"],
  correct: 1,
  explanation: "Do aur do chaar.",
  ...over,
});
const quiz = (first: Record<string, unknown>) => ({ questions: [question(first), ...Array(5).fill(question())] });

describe("extractJson", () => {
  it("reads JSON inside a code fence or surrounded by chat", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Sure! {"a":1} Hope it helps')).toEqual({ a: 1 });
  });
  it("throws when there is no JSON", () => {
    expect(() => extractJson("sorry, no")).toThrow();
  });
});

describe("validateQuiz", () => {
  it("accepts answers given as a letter or a number in a string", () => {
    expect(validateQuiz(quiz({ correct: "C" }))[0].correct).toBe(2);
    expect(validateQuiz(quiz({ correct: "3" }))[0].correct).toBe(3);
  });
  it("removes A) B) prefixes from options", () => {
    const [q] = validateQuiz(quiz({ options: ["A) x", "B. y", "C: z", "D- w"] }));
    expect(q.options).toEqual(["x", "y", "z", "w"]);
  });
  it.each([{ correct: 7 }, { correct: "" }, { options: ["a", "b"] }, { q: " " }])("drops a bad question: %o", (bad) => {
    expect(validateQuiz(quiz(bad))).toHaveLength(5);
  });
  it("refuses a quiz with too few usable questions", () => {
    expect(() => validateQuiz({ questions: [question()] })).toThrow();
  });
});

describe("validatePlan", () => {
  it("skips empty days, renumbers the rest and stops at the limit", () => {
    const day = (title: string, tasks: string[]) => ({ day: 99, title, tasks });
    const plan = validatePlan({ summary: "s", days: [day("A", ["x"]), day("B", []), day("C", ["y"]), day("D", ["z"])] }, 2);
    expect(plan.days.map((d) => [d.day, d.title])).toEqual([[1, "A"], [2, "C"]]);
  });
});
