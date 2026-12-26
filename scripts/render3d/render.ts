import * as THREE from "three";
import { lightScene } from "../../src/three/lighting";
import * as props from "../../src/three/props";
import { makeGenie, makeLamp } from "../../src/three/genie";

const hero = () => {
  const g = new THREE.Group();
  g.add(makeLamp(), makeGenie().root);
  return g;
};
// name -> [object, rotation x, rotation y]
const JOBS: Record<string, [() => THREE.Object3D, number, number]> = {
  chat: [props.chat, 0.12, -0.4],
  notes: [props.notes, 0.12, -0.42],
  quiz: [props.quiz, 0.1, -0.5],
  plan: [props.plan, 0.14, -0.42],
  coach: [props.coach, 0.1, -0.35],
  flame: [props.flame, 0.05, -0.4],
  trophy: [props.trophy, 0.18, -0.3],
  books: [props.books, 0.42, -0.5],
  face: [props.face, 0.04, -0.28],
  hero: [hero, 0.06, 0.12],
};

/** Renders one object, framed to fit, on a transparent background. */
(window as unknown as { renderIcon: unknown }).renderIcon = (name: string, w: number, h: number) => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h);
  const scene = new THREE.Scene();
  lightScene(scene, renderer, 2048);
  const [make, rx, ry] = JOBS[name];
  const obj = make();
  const pivot = new THREE.Group();
  pivot.add(obj);
  pivot.rotation.set(rx, ry, 0);
  scene.add(pivot);
  pivot.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(pivot, true);
  const c = b.getCenter(new THREE.Vector3());
  const size = b.getSize(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(24, w / h, 0.1, 100);
  const fit = Math.max(size.y, size.x / (w / h)) * 1.06;
  cam.position.set(c.x, c.y, c.z + size.z / 2 + fit / 2 / Math.tan((12 * Math.PI) / 180));
  cam.lookAt(c);
  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL("image/png");
  renderer.dispose();
  renderer.forceContextLoss();
  return url;
};
(window as unknown as { jobs: string[] }).jobs = Object.keys(JOBS);
