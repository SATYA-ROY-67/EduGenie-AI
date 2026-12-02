import { describe, it, expect } from "vitest";
import { detectLanguage, languageInstruction } from "../../supabase/functions/chat/language";

const id = (t: string) => detectLanguage(t)?.id ?? null;

describe("detectLanguage", () => {
  it("detects Hinglish in Roman letters", () => {
    expect(id("bhai photosynthesis kya hai samjhao")).toBe("hinglish");
    expect(id("mujhe Newton ke laws simple mein batao")).toBe("hinglish");
  });

  it("detects English", () => {
    expect(id("What is photosynthesis? Please explain with an example.")).toBe("english");
  });

  it("detects Indian scripts", () => {
    expect(id("प्रकाश संश्लेषण क्या है?")).toBe("hindi");
    expect(id("ਪ੍ਰਕਾਸ਼ ਸੰਸ਼ਲੇਸ਼ਣ ਕੀ ਹੈ?")).toBe("punjabi");
    expect(id("ஒளிச்சேர்க்கை என்றால் என்ன?")).toBe("tamil");
    expect(id("কিরণ সংশ্লেষণ কী?")).toBe("bengali");
  });

  it("keeps the native script when English terms are mixed in", () => {
    expect(id("Photosynthesis என்றால் என்ன? விளக்கவும்")).toBe("tamil");
  });

  it("returns null for empty input", () => {
    expect(detectLanguage("")).toBeNull();
  });
});

describe("languageInstruction", () => {
  it("uses the latest user message", () => {
    const line = languageInstruction([
      { role: "user", content: "What is gravity?" },
      { role: "assistant", content: "..." },
      { role: "user", content: "गुरुत्वाकर्षण क्या है?" },
    ]);
    expect(line).toContain("Devanagari");
  });

  it("falls back to Hinglish guidance when unclear", () => {
    expect(languageInstruction([])).toContain("Hinglish");
  });
});
