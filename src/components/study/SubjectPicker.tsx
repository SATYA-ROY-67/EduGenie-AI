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
      <div className="flex flex-wrap gap-x-2 gap-y-1.5">
        {SUBJECTS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            aria-pressed={value === s}
            className={`key key-sm rounded-xl px-3.5 py-1.5 text-sm font-medium ring-1 ring-inset ${
              value === s ? "key-primary ring-transparent" : "ring-border"
            }`}
          >
            {s}
          </button>
        ))}
      </div>
      <input
        type="text"
        aria-label="Subject"
        maxLength={80}
        placeholder="Ya apna subject likho (e.g. Java, Microprocessor, Marketing)…"
        value={isPreset ? "" : value}
        onChange={(e) => onChange(e.target.value)}
        className="well h-12 w-full rounded-2xl px-4 text-base outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
};

export default SubjectPicker;
