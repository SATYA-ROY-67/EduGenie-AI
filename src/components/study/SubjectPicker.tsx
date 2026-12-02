import { SUBJECTS } from "@/lib/studyTools";

interface SubjectPickerProps {
  value: string;
  onChange: (subject: string) => void;
}

/** Chips for common subjects plus a box to type any other subject. */
const SubjectPicker = ({ value, onChange }: SubjectPickerProps) => {
  const isPreset = (SUBJECTS as readonly string[]).includes(value);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {SUBJECTS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              value === s
                ? "border-primary bg-primary/10 text-primary"
                : "bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
            }`}
          >
            {s}
          </button>
        ))}
      </div>
      <input
        type="text"
        maxLength={80}
        placeholder="Ya apna subject likho (e.g. Java, Microprocessor, Marketing)…"
        value={isPreset ? "" : value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/40"
      />
    </div>
  );
};

export default SubjectPicker;
