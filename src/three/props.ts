import * as THREE from "three";
import { C, ball, box, clay, extrude, group, lathe, mesh, metal, taper } from "./kit";
import { makeBook, makeGenieBust, makePencil } from "./genie";

const roundedRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};

export const chat = () => {
  const bubble = (w: number, h: number, color: string, tail: 1 | -1) => {
    const g = group(extrude(roundedRect(w, h, h * 0.36), 0.32, 0.12, clay(color)));
    const t = new THREE.Shape();
    t.moveTo(0, 0);
    t.lineTo(tail * 0.55, 0);
    t.quadraticCurveTo(tail * 0.2, -0.15, tail * -0.05, -0.5);
    t.closePath();
    const tm = extrude(t, 0.26, 0.08, clay(color));
    tm.position.set(-tail * w * 0.28, -h / 2 - 0.12, 0);
    g.add(tm);
    return g;
  };
  const back = bubble(1.9, 1.25, C.gold, -1);
  back.position.set(0.55, 0.55, -0.45);
  const front = bubble(2.2, 1.45, C.rani, 1);
  front.position.set(-0.3, -0.35, 0.35);
  [-0.5, 0, 0.5].forEach((x) => front.add(ball(0.16, clay(C.cream, 0.3), [x, 0, 0.3])));
  return group(back, front);
};

export const notes = () => {
  const g = group();
  const pad = box(1.9, 2.4, 0.34, 0.12, clay(C.peacock));
  const paper = box(1.68, 2.16, 0.2, 0.06, clay(C.cream, 0.8), [0.05, 0, 0.13]);
  g.add(pad, paper);
  [0.62, 0.26, -0.1, -0.46].forEach((y, i) =>
    g.add(box(i === 0 ? 0.8 : i === 3 ? 0.7 : 1.15, i === 0 ? 0.16 : 0.09, 0.05, 0.02, clay(i === 0 ? C.rani : "#9dbfc0", 0.7), [i === 0 ? -0.15 : i === 3 ? -0.2 : 0.02, y, 0.25])),
  );
  for (let i = 0; i < 5; i++) {
    const r = mesh(new THREE.TorusGeometry(0.15, 0.045, 12, 32), metal(), [-0.9, 0.9 - i * 0.45, 0.1]);
    r.rotation.x = Math.PI / 2;
    g.add(r);
  }
  const p = makePencil(1.5, 0.13);
  p.position.set(0.85, -0.25, 0.55);
  p.rotation.set(0.15, 0, -0.5);
  g.add(p);
  return g;
};

export const quiz = () => {
  const g = group();
  // Dartboard with an arrow in the centre.
  const rings: [number, string][] = [[1.3, C.rani], [0.98, C.cream], [0.66, C.rani], [0.34, C.gold]];
  rings.forEach(([r, c], i) => {
    const d = lathe([[0, 0.22], [r - 0.08, 0.22], [r - 0.02, 0.19], [r, 0.12], [r, -0.16], [r - 0.06, -0.22], [0, -0.22]], clay(c, 0.5), false);
    d.rotation.x = Math.PI / 2;
    d.position.z = i * 0.075;
    g.add(d);
  });
  const dart = group(
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 20), metal("#dbe9ea"), [0, 0.75, 0]),
    mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.55, 24), clay(C.peacock), [0, 0.75, 0]),
  );
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(0.36, 0.2); s.lineTo(0.36, 0.62); s.lineTo(0, 0.44); s.closePath();
    const f = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.02, bevelThickness: 0.02 }), clay(C.gold));
    f.castShadow = true;
    f.position.y = 1.12;
    f.rotation.y = (i * Math.PI * 2) / 3 + 0.4;
    dart.add(f);
  }
  dart.position.z = 0.4;
  dart.rotation.set(1.05, 0, -0.75);
  g.add(dart);
  return g;
};

export const plan = () => {
  const g = group();
  g.add(box(2.4, 2.3, 0.42, 0.16, clay(C.cream, 0.6)));
  g.add(box(2.42, 0.66, 0.46, 0.14, clay(C.peacock), [0, 0.84, 0.01]));
  [-0.65, 0.65].forEach((x) => {
    const r = mesh(new THREE.TorusGeometry(0.2, 0.06, 14, 36), metal(), [x, 1.2, 0.02]);
    r.rotation.y = Math.PI / 2;
    g.add(r);
  });
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 4; col++) {
      const i = row * 4 + col;
      g.add(box(0.38, 0.34, 0.12, 0.05, clay(i < 5 ? C.gold : i === 5 ? C.rani : "#d9e6e3", 0.5), [-0.81 + col * 0.54, 0.22 - row * 0.46, 0.22]));
    }
  const tick = new THREE.Shape();
  tick.moveTo(-0.55, 0.02); tick.lineTo(-0.32, 0.26); tick.lineTo(-0.1, 0.03); tick.lineTo(0.42, 0.58); tick.lineTo(0.64, 0.34); tick.lineTo(-0.1, -0.42); tick.closePath();
  const badge = group(
    (() => {
      const c = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.24, 48), clay(C.rani));
      c.rotation.x = Math.PI / 2;
      return c;
    })(),
  );
  const t = extrude(tick, 0.1, 0.04, clay(C.cream, 0.4));
  t.scale.setScalar(0.62);
  t.position.z = 0.17;
  badge.add(t);
  badge.position.set(1.02, -0.92, 0.42);
  g.add(badge);
  return g;
};

export const coach = () => {
  const g = group();
  const page = box(1.9, 2.3, 0.16, 0.07, clay(C.cream, 0.8));
  page.rotation.z = 0.08;
  [0.7, 0.4, 0.1].forEach((y, i) => page.add(box(i === 2 ? 0.8 : 1.35, 0.1, 0.05, 0.02, clay("#9dbfc0", 0.7), [i === 2 ? -0.27 : 0, y, 0.09])));
  page.add(taper([[-0.6, -0.5, 0.1], [-0.35, -0.3, 0.1], [-0.15, -0.6, 0.1], [0.1, -0.35, 0.1], [0.35, -0.55, 0.1]], () => 0.045, clay(C.rani), 50, 12));
  g.add(page);
  // Fountain pen
  const nib = new THREE.Shape();
  nib.moveTo(-0.17, 0.35); nib.quadraticCurveTo(-0.2, 0, 0, -0.42); nib.quadraticCurveTo(0.2, 0, 0.17, 0.35); nib.closePath();
  const n = extrude(nib, 0.05, 0.025, metal());
  n.position.y = -0.98;
  const pen = group(
    lathe([[0, -0.75], [0.17, -0.75], [0.2, -0.4], [0.24, 0.1], [0.24, 0.9], [0.18, 1.12], [0, 1.16]], clay(C.peacock)),
    n,
    mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.12, 40), metal(), [0, 0.12, 0]),
  );
  pen.position.set(0.75, 0.2, 0.55);
  pen.rotation.set(0.2, 0, -0.55);
  g.add(pen);
  return g;
};

export const flame = () => {
  const f = (s: number, color: string) => {
    const sh = new THREE.Shape();
    sh.moveTo(0.1, 1.35);
    sh.bezierCurveTo(0.2, 0.7, 1.0, 0.45, 0.95, -0.35);
    sh.bezierCurveTo(0.92, -1.0, 0.45, -1.25, 0, -1.25);
    sh.bezierCurveTo(-0.5, -1.25, -0.95, -0.95, -0.95, -0.35);
    sh.bezierCurveTo(-0.95, 0.05, -0.72, 0.3, -0.58, 0.55);
    sh.bezierCurveTo(-0.45, 0.35, -0.38, 0.25, -0.22, 0.2);
    sh.bezierCurveTo(-0.3, 0.7, -0.15, 1.1, 0.1, 1.35);
    const m = extrude(sh, 0.3, 0.2, clay(color, 0.3));
    m.scale.setScalar(s);
    return m;
  };
  const inner = f(0.56, C.gold);
  inner.position.set(0.02, -0.5, 0.34);
  const core = f(0.27, C.cream);
  core.position.set(0.03, -0.78, 0.56);
  return group(f(1, C.rani), inner, core);
};

export const trophy = () => {
  const g = group(
    lathe([[0, -0.1], [0.12, -0.1], [0.14, 0.15], [0.5, 0.4], [0.78, 0.9], [0.84, 1.5], [0.9, 1.56], [0.84, 1.62], [0.72, 1.56], [0.62, 1.2], [0, 1.1]], metal()),
    lathe([[0, -0.55], [0.5, -0.55], [0.5, -0.45], [0.2, -0.3], [0.12, -0.05], [0, 0]], metal(C.goldDeep)),
    box(1.2, 0.45, 1.2, 0.09, clay(C.peacockDeep), [0, -0.78, 0]),
  );
  [-1, 1].forEach((s) =>
    g.add(taper([[s * 0.78, 1.32, 0], [s * 1.2, 1.32, 0], [s * 1.22, 0.85, 0], [s * 0.66, 0.55, 0]], () => 0.075, metal(), 40, 16)),
  );
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.14 : 0.31;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  star.closePath();
  const st = extrude(star, 0.08, 0.04, clay(C.rani));
  st.position.set(0, 0.98, 0.79);
  st.rotation.x = 0.12;
  g.add(st);
  g.position.y = -0.3;
  return group(g);
};

export const books = () => {
  const make = (c: string, y: number, r: number, w: number) => {
    const b = makeBook(c, w, 1.5, 0.42);
    b.rotation.set(-Math.PI / 2, 0, r);
    b.position.y = y;
    return b;
  };
  return group(make(C.rani, -0.55, 0.15, 2.1), make(C.gold, -0.04, -0.12, 1.95), make(C.peacock, 0.47, 0.22, 1.8));
};

export const face = () => {
  const h = makeGenieBust();
  h.position.y = -0.2;
  return group(h);
};
