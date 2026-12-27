import { useRef, useState, type ReactNode } from "react";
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
const TiltCard = ({ children, className = "", onClick, max = 7 }: TiltCardProps) => {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const enabled = !reduce && hasFinePointer();

  const [hovered, setHovered] = useState(false);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 260, damping: 22 };
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const lightX = useTransform(px, (v) => `${v * 100}%`);
  const lightY = useTransform(py, (v) => `${v * 100}%`);
  const light = useTransform(
    [lightX, lightY],
    ([x, y]) => `radial-gradient(220px circle at ${x} ${y}, hsl(var(--gold) / 0.2), transparent 70%)`,
  );

  const onMove = (e: React.PointerEvent) => {
    if (!enabled || !ref.current) return;
    setHovered(true);
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const reset = () => {
    setHovered(false);
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div style={{ perspective: 900 }} className="h-full">
      <motion.button
        ref={ref}
        onClick={onClick}
        onPointerMove={onMove}
        onPointerLeave={reset}
        style={hovered ? { rotateX, rotateY, transformStyle: "preserve-3d" } : undefined}
        className={`relative w-full ${className}`}
      >
        {hovered && (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
            style={{ backgroundImage: light }}
          />
        )}
        <span className="relative block" style={hovered ? { transform: "translateZ(24px)" } : undefined}>
          {children}
        </span>
      </motion.button>
    </div>
  );
};

export default TiltCard;
