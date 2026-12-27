import { useEffect, useRef, useState } from "react";
import type { GenieMood, Stage } from "@/three/stage";

interface GenieSceneProps {
  /** Must include a position (relative or absolute) and a size. */
  className: string;
  /** Show study objects floating around the genie. */
  floaters?: boolean;
  mood?: GenieMood;
}

/** Live 3D only where it will run well. Everyone else gets the pre-rendered picture. */
const canRunLive = () => {
  if (typeof window === "undefined" || !window.WebGLRenderingContext) return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return !nav.connection?.saveData && (nav.deviceMemory ?? 8) > 2;
};

/** EduGenie's mascot in real 3D. It looks at the pointer and hops when tapped. */
const GenieScene = ({ className, floaters = false, mood = "idle" }: GenieSceneProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canRunLive()) return;
    let cancelled = false;
    import("@/three/stage")
      .then(({ createStage }) => {
        if (cancelled) return;
        stageRef.current = createStage(canvas, {
          floaters,
          onReady: () => setLive(true),
          onLost: () => setLive(false),
        });
      })
      .catch((e) => console.warn("3D scene unavailable, showing the picture instead.", e));
    return () => {
      cancelled = true;
      stageRef.current?.dispose();
      stageRef.current = null;
    };
  }, [floaters]);

  useEffect(() => stageRef.current?.setMood(mood), [mood, live]);

  return (
    <div className={className} role="img" aria-label="EduGenie, a friendly genie in a graduation cap">
      <img
        src="/3d/hero.webp"
        alt=""
        width={1000}
        height={1250}
        className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${live ? "opacity-0" : ""}`}
      />
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${live ? "" : "opacity-0"}`}
      />
    </div>
  );
};

export default GenieScene;
