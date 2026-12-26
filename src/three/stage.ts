import * as THREE from "three";
import { makeGenie, makeLamp } from "./genie";
import { lightScene } from "./lighting";
import * as props from "./props";

export type GenieMood = "idle" | "thinking";

export interface Stage {
  setMood: (mood: GenieMood) => void;
  dispose: () => void;
}

interface StageOptions {
  /** Study objects floating around the genie. */
  floaters: boolean;
  onReady: () => void;
  onLost: () => void;
}

/** The live, interactive genie. Loaded on demand, so three.js never blocks the first paint. */
export const createStage = (canvas: HTMLCanvasElement, { floaters, onReady, onLost }: StageOptions): Stage => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const disposeLights = lightScene(scene, renderer);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);

  const world = new THREE.Group();
  const lamp = makeLamp();
  const genie = makeGenie();
  world.add(lamp, genie.root);
  scene.add(world);

  // Resting places on a ring around the genie: [make, x, y, z, scale].
  const spots: [() => THREE.Object3D, number, number, number, number][] = floaters
    ? [
        [props.books, 2.75, 3.9, -0.9, 0.5],
        [props.quiz, -2.85, 3.95, -1.1, 0.46],
        [props.chat, 2.55, 2.15, 0.2, 0.36],
        [props.plan, -2.95, 0.75, 0.1, 0.36],
      ]
    : [];
  const floating = spots.map(([make, x, y, z, s], i) => {
    const o = make();
    o.scale.setScalar(s);
    o.position.set(x, y, z);
    o.rotation.y = x > 0 ? -0.45 : 0.45;
    world.add(o);
    return { o, y, phase: i * 1.7, ry: o.rotation.y };
  });

  // The visible area to keep in frame, in world units.
  const frame = floaters ? { w: 7.6, h: 6.1, x: -0.05, y: 2.62 } : { w: 4.5, h: 5.7, x: -0.2, y: 2.6 };
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = Math.max(frame.h, frame.w / camera.aspect);
    camera.position.set(frame.x, frame.y + 0.35, 0.8 + fit / 2 / Math.tan(THREE.MathUtils.degToRad(12)));
    camera.lookAt(frame.x, frame.y, 0);
    camera.updateProjectionMatrix();
  };
  const resizer = new ResizeObserver(resize);
  resizer.observe(canvas);
  resize();

  // The genie looks at the pointer; the whole scene leans a little for parallax.
  const look = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    look.x = THREE.MathUtils.clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1);
    look.y = THREE.MathUtils.clamp((e.clientY - (r.top + r.height * 0.35)) / (window.innerHeight / 2), -1, 1);
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  let hopAt = -10;
  const onTap = () => {
    hopAt = time;
  };
  canvas.addEventListener("click", onTap);

  let mood: GenieMood = "idle";
  let time = 0;
  let last = 0;
  let raf = 0;
  let visible = true;
  let ready = false;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    time += dt;
    const k = 1 - Math.exp(-dt * 5);
    eased.x += (look.x - eased.x) * k;
    eased.y += (look.y - eased.y) * k;

    world.rotation.y = 0.12 + eased.x * 0.16;
    world.rotation.x = eased.y * 0.04;

    // Sway around the lamp's spout, so the smoke tail stays attached.
    const busy = mood === "thinking";
    const sway = Math.sin(time * (busy ? 2.4 : 1.2)) * (busy ? 0.035 : 0.022);
    genie.root.position.set(-1.98, 1.26, 0);
    genie.root.rotation.z = sway;
    const hop = Math.max(0, 1 - (time - hopAt) / 0.9);
    const stretch = 1 + Math.sin(time * 1.5) * 0.012 + Math.sin(hop * Math.PI * 3) * 0.05 * hop;
    genie.root.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));

    genie.head.rotation.y = eased.x * 0.5 + (busy ? Math.sin(time * 1.6) * 0.18 : 0) + hop * Math.sin(hop * 6) * 0.5;
    genie.head.rotation.x = eased.y * 0.25 - (busy ? 0.12 : 0);
    genie.head.rotation.z = Math.sin(time * 0.9) * 0.03 + (busy ? 0.1 : 0);
    genie.armL.rotation.z = Math.sin(time * (busy ? 7 : 1.7)) * (busy ? 0.1 : 0.06) - hop * 0.35;
    genie.armR.rotation.z = Math.sin(time * 1.4 + 1) * 0.05 + hop * 0.2;
    genie.tassel.rotation.z = Math.sin(time * 2.1) * 0.14 - eased.x * 0.25;
    const blink = time % 3.6 < 0.13 ? 0.08 : 1;
    genie.eyes.forEach((e) => (e.scale.y = blink));

    floating.forEach(({ o, y, phase, ry }) => {
      o.position.y = y + Math.sin(time * 0.9 + phase) * 0.14;
      o.rotation.y = ry + Math.sin(time * 0.6 + phase) * 0.22 + eased.x * 0.3;
      o.rotation.z = Math.sin(time * 0.7 + phase) * 0.06;
    });

    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady();
    }
  };

  // The root pivots at the spout, so shift its children back by the same amount.
  genie.root.children.forEach((c) => {
    c.position.x += 1.98;
    c.position.y -= 1.26;
  });

  const play = () => {
    cancelAnimationFrame(raf);
    if (visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  watcher.observe(canvas);
  document.addEventListener("visibilitychange", play);
  const onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    onLost();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  return {
    setMood: (m) => {
      mood = m;
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      resizer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", play);
      canvas.removeEventListener("click", onTap);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
      });
      disposeLights();
      renderer.dispose();
    },
  };
};
