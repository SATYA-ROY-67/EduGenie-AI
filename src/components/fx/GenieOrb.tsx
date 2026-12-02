import { Wand2 } from "lucide-react";

const SPARKS = [
  { left: "18%", top: "62%", delay: "0s" },
  { left: "78%", top: "55%", delay: "1.2s" },
  { left: "30%", top: "20%", delay: "2.1s" },
  { left: "68%", top: "18%", delay: "3s" },
  { left: "50%", top: "78%", delay: "3.7s" },
];

/** EduGenie's 3D mascot orb: a lit sphere with orbit rings and rising sparks. */
const GenieOrb = ({ className = "" }: { className?: string }) => (
  <div className={`orb-scene ${className}`} aria-hidden>
    <div className="orb-shadow" />
    <div className="orb-ring" />
    <div className="orb-ring orb-ring--b" />
    <div className="orb">
      <Wand2 className="h-9 w-9 text-white drop-shadow-[0_2px_6px_rgba(40,20,120,0.6)]" />
    </div>
    {SPARKS.map((s, i) => (
      <span key={i} className="orb-spark" style={{ left: s.left, top: s.top, animationDelay: s.delay }} />
    ))}
  </div>
);

export default GenieOrb;
