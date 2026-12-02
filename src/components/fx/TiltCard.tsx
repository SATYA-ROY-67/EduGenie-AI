import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  /** Max tilt in degrees. */
  max?: number;
}

const hasFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

/**
 * A button that tilts towards the mouse in 3D, with a light spot that follows
 * the cursor. On touch screens and with reduced motion it is a plain button.
 */
const TiltCard = ({ children, className = "", onClick, max = 8 }: TiltCardProps) => {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const enabled = !reduce && hasFinePointer();

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 260, damping: 22 };
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const lightX = useTransform(px, (v) => `${v * 100}%`);
  const lightY = useTransform(py, (v) => `${v * 100}%`);
  const light = useTransform(
    [lightX, lightY],
    ([x, y]) => `radial-gradient(220px circle at ${x} ${y}, hsl(var(--primary) / 0.14), transparent 70%)`,
  );

  const onMove = (e: React.PointerEvent) => {
    if (!enabled || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const reset = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div style={{ perspective: 900 }}>
      <motion.button
        ref={ref}
        onClick={onClick}
        onPointerMove={onMove}
        onPointerLeave={reset}
        whileTap={{ scale: 0.98 }}
        style={enabled ? { rotateX, rotateY, transformStyle: "preserve-3d" } : undefined}
        className={`relative w-full ${className}`}
      >
        {enabled && (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
            style={{ backgroundImage: light }}
          />
        )}
        <span className="relative block" style={enabled ? { transform: "translateZ(24px)" } : undefined}>
          {children}
        </span>
      </motion.button>
    </div>
  );
};

export default TiltCard;
