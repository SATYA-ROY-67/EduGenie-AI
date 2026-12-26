import { useEffect, useRef } from "react";
import Icon3D from "@/components/fx/Icon3D";
import { MODES, type ChatMode } from "@/lib/modes";

interface ModeSelectorProps {
  value: ChatMode;
  onChange: (mode: ChatMode) => void;
}

/** One key per mode in a tray. The current mode stays pressed down. Scrolls sideways on phones. */
const ModeSelector = ({ value, onChange }: ModeSelectorProps) => {
  const trayRef = useRef<HTMLDivElement>(null);

  // Keep the current mode in view when the tray is wider than the screen.
  useEffect(() => {
    const tray = trayRef.current;
    const tab = tray?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (tray && tab) tray.scrollLeft = tab.offsetLeft - (tray.clientWidth - tab.offsetWidth) / 2;
  }, [value]);

  return (
    <div
      ref={trayRef}
      className="well relative flex w-full gap-1.5 overflow-x-auto rounded-[1.25rem] p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="tablist"
      aria-label="Assistant mode"
    >
      {MODES.map((m) => {
        const active = m.id === value;
        return (
          <button
            key={m.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(m.id)}
            title={m.description}
            className={`key key-sm flex h-10 shrink-0 grow items-center justify-center gap-1.5 whitespace-nowrap rounded-[0.9rem] pl-2 pr-3 text-sm font-semibold ${
              active ? "key-gold" : ""
            }`}
          >
            <Icon3D name={m.id} className="h-7 w-7" />
            {m.label}
          </button>
        );
      })}
    </div>
  );
};

export default ModeSelector;
