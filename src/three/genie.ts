import * as THREE from "three";
import { C, ball, box, clay, group, lathe, mesh, metal, taper } from "./kit";

/** Brass study lamp: foot, wide belly, neck, spout on the left and a loop handle on the right. */
export const makeLamp = () => {
  const brass = metal();
  const trim = metal(C.goldDeep);
  const g = group();

  const body = lathe(
    [
      [0, 0], [0.62, 0], [0.66, 0.05], [0.56, 0.12], [0.3, 0.2], [0.26, 0.28],
      [0.6, 0.38], [1.02, 0.6], [1.08, 0.8], [0.86, 1.0], [0.5, 1.12], [0.34, 1.18], [0, 1.2],
    ],
    brass,
  );
  body.scale.z = 0.86;
  const belt = mesh(new THREE.TorusGeometry(1.065, 0.045, 16, 80), trim, [0, 0.76, 0]);
  belt.rotation.x = Math.PI / 2;
  belt.scale.y = 0.86;
  g.add(body, belt);

  // Gems around the belly, in the two other brand colours.
  [-0.95, -0.32, 0.32, 0.95].forEach((a, i) => {
    const gem = ball(0.1, clay(i % 2 ? C.peacock : C.rani, 0.15), [Math.sin(a) * 1.05, 0.62, Math.cos(a) * 0.9]);
    gem.scale.setScalar(1);
    g.add(gem);
  });

  const lid = lathe([[0, 0], [0.36, 0], [0.38, 0.06], [0.26, 0.2], [0.08, 0.28], [0, 0.29]], trim);
  lid.position.y = 1.15;
  lid.scale.z = 0.9;
  g.add(lid, ball(0.1, brass, [0, 1.5, 0]));

  const spout = taper(
    [[-0.55, 0.78, 0], [-1.2, 0.72, 0], [-1.62, 0.92, 0], [-1.98, 1.24, 0]],
    (t) => 0.3 - 0.18 * Math.pow(t, 0.8) + 0.05 * Math.max(0, (t - 0.85) / 0.15),
    brass,
  );
  const lip = mesh(new THREE.TorusGeometry(0.155, 0.05, 14, 40), trim, [-1.98, 1.24, 0]);
  lip.lookAt(-2.35, 1.57, 0);
  g.add(spout, lip);

  const handle = taper(
    [[0.92, 0.95, 0], [1.4, 1.2, 0], [1.78, 0.98, 0], [1.68, 0.56, 0], [1.22, 0.44, 0], [0.9, 0.55, 0]],
    (t) => 0.085 + 0.03 * Math.sin(t * Math.PI),
    brass,
  );
  g.add(handle);
  return g;
};

export interface Genie {
  root: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Object3D[];
  armL: THREE.Group;
  armR: THREE.Group;
  tassel: THREE.Object3D;
}

const makeHead = () => {
  const skin = clay(C.rani);
  const ink = clay(C.ink, 0.12);
  const white = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const head = group();

  const face = ball(0.74, skin);
  face.scale.set(1.08, 0.96, 0.98);
  head.add(face);

  const eyes = [-1, 1].map((s) => {
    const e = ball(0.115, ink);
    e.scale.set(0.9, 1.25, 0.5);
    const shine = mesh(new THREE.SphereGeometry(0.036, 20, 14), white, [0.032, 0.06, 0.05]);
    shine.castShadow = false;
    const eye = group(e, shine);
    eye.position.set(s * 0.27, 0.05, 0.685);
    eye.rotation.y = s * 0.32;
    head.add(eye);

    const cheek = ball(0.11, clay("#ff8fae", 0.7), [s * 0.47, -0.17, 0.55]);
    cheek.scale.set(1.1, 0.7, 0.3);
    cheek.rotation.y = s * 0.7;
    cheek.castShadow = false;
    head.add(cheek);

    const ear = ball(0.17, skin, [s * 0.8, -0.02, 0]);
    ear.scale.set(0.6, 1, 0.8);
    const ring = mesh(new THREE.TorusGeometry(0.095, 0.03, 12, 32), metal(), [s * 0.88, -0.25, 0.02]);
    ring.rotation.y = 0.5 * s;
    head.add(ear, ring);

    const brow = taper(
      [[-0.1, 0, 0], [0, 0.045, 0.012], [0.1, 0, 0]],
      (t) => 0.024 * (0.5 + Math.sin(t * Math.PI) * 0.6),
      ink, 20, 10,
    );
    brow.position.set(s * 0.28, 0.29, 0.66);
    brow.rotation.y = s * 0.35;
    head.add(brow);
    return eye;
  });

  // Open, happy mouth with a small tongue.
  const mouthShape = new THREE.Shape();
  mouthShape.moveTo(-0.17, 0);
  mouthShape.quadraticCurveTo(0, -0.05, 0.17, 0);
  mouthShape.bezierCurveTo(0.17, -0.25, -0.17, -0.25, -0.17, 0);
  const mouth = mesh(new THREE.ExtrudeGeometry(mouthShape, { depth: 0.03, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 5, curveSegments: 24 }), clay("#7a0f33", 0.4), [0, -0.15, 0.685]);
  mouth.rotation.x = 0.17;
  mouth.castShadow = false;
  const tongue = ball(0.075, clay("#ff9bb4", 0.5), [0, -0.29, 0.695]);
  tongue.scale.set(1.15, 0.55, 0.45);
  tongue.castShadow = false;
  head.add(mouth, tongue);

  // Graduation cap instead of a turban: this genie studies.
  const cloth = clay(C.peacockDeep, 0.6);
  const cap = group();
  const band = mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.34, 48), cloth, [0, 0, 0]);
  const rim = mesh(new THREE.TorusGeometry(0.632, 0.035, 12, 64), metal(), [0, -0.15, 0]);
  rim.rotation.x = Math.PI / 2;
  const board = box(1.42, 0.09, 1.42, 0.04, cloth, [0, 0.21, 0]);
  board.rotation.y = Math.PI / 4;
  const button = ball(0.075, metal(), [0, 0.27, 0]);
  button.scale.y = 0.6;
  const tassel = group(
    taper([[0, 0, 0], [0, -0.2, 0], [0, -0.42, 0]], () => 0.02, metal(), 12, 10),
    ball(0.055, metal(), [0, -0.42, 0]),
    mesh(new THREE.ConeGeometry(0.085, 0.24, 20), metal(), [0, -0.55, 0]),
  );
  tassel.position.set(0.8, 0.24, 0.32);
  const cord = taper([[0, 0.28, 0], [0.4, 0.285, 0.16], [0.8, 0.25, 0.32]], () => 0.02, metal(), 16, 10);
  cap.add(band, rim, board, button, cord, tassel);
  cap.position.set(0, 0.62, -0.05);
  cap.rotation.set(-0.12, 0, 0.09);
  head.add(cap);
  return { head, eyes, tassel };
};

const makeArm = (side: 1 | -1, hand: [number, number, number], elbow: [number, number, number]) => {
  const skin = clay(C.rani);
  const g = group();
  g.add(taper([[0, 0, 0], elbow, hand], (t) => 0.155 - 0.03 * t, skin, 40, 22));
  g.add(ball(0.155, skin));
  const palm = ball(0.185, skin, hand);
  g.add(palm);
  const dir = new THREE.Vector3(...hand).sub(new THREE.Vector3(...elbow)).normalize();
  const cuffAt = new THREE.Vector3(...hand).addScaledVector(dir, -0.17);
  const cuff = mesh(new THREE.TorusGeometry(0.145, 0.055, 14, 36), metal(), cuffAt.toArray() as [number, number, number]);
  cuff.lookAt(cuffAt.clone().add(dir));
  g.add(cuff);
  g.userData.side = side;
  return g;
};

/** Book held in the genie's hand. */
export const makeBook = (cover: string = C.peacock, w = 0.95, h = 1.2, d = 0.24) => {
  const c = clay(cover, 0.5);
  const g = group(
    box(w, h, d * 0.18, 0.02, c, [0, 0, d / 2]),
    box(w, h, d * 0.18, 0.02, c, [0, 0, -d / 2]),
    box(d * 0.22, h, d * 1.16, 0.03, c, [-w / 2, 0, 0]),
    box(w * 0.93, h * 0.93, d * 0.84, 0.01, clay(C.cream, 0.8), [-0.01, 0, 0]),
  );
  const mark = box(w * 0.52, h * 0.16, 0.03, 0.012, metal(), [0.02, h * 0.2, d / 2 + d * 0.09]);
  g.add(mark);
  return g;
};

export const makePencil = (len = 1.1, r = 0.085) => {
  const g = group(
    mesh(new THREE.CylinderGeometry(r, r, len, 6), clay(C.gold, 0.5)),
    mesh(new THREE.CylinderGeometry(r, r * 0.28, r * 2.4, 24), clay("#f6d7a8", 0.8), [0, -len / 2 - r * 1.2, 0]),
    mesh(new THREE.ConeGeometry(r * 0.3, r * 0.9, 20), clay(C.ink, 0.5), [0, -len / 2 - r * 2.75, 0]),
    mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, r * 1.3, 24), metal("#cfe3e4"), [0, len / 2 + r * 0.5, 0]),
    mesh(new THREE.CylinderGeometry(r, r, r * 1.4, 24), clay(C.rani, 0.7), [0, len / 2 + r * 1.7, 0]),
  );
  g.children[2].rotation.x = Math.PI;
  return g;
};

export const makeGenie = (): Genie => {
  const skin = clay(C.rani);
  const root = group();
  // Smoke tail swelling into the body, one smooth form.
  const tail = taper(
    [[-1.98, 1.26, 0], [-2.12, 1.72, 0.05], [-1.62, 2.12, 0.16], [-0.72, 2.14, 0.1], [-0.12, 2.5, 0], [0, 3.05, 0], [0, 3.62, 0]],
    (t) => {
      const s = THREE.MathUtils.smoothstep(t, 0, 0.8);
      const neck = 1 - 0.62 * THREE.MathUtils.smoothstep(t, 0.8, 1.02);
      return (0.1 + 0.5 * Math.pow(s, 1.25)) * neck;
    },
    skin, 140, 40,
  );
  root.add(tail);

  // Waist sash and vest collar.
  const sash = mesh(new THREE.TorusGeometry(0.565, 0.1, 18, 64), metal(), [-0.04, 2.8, 0]);
  sash.rotation.set(Math.PI / 2, 0.1, 0);
  root.add(sash);
  const knot = ball(0.13, clay(C.peacock, 0.2), [-0.02, 2.8, 0.64]);
  root.add(knot);

  const { head, eyes, tassel } = makeHead();
  head.position.set(0, 4.18, 0.04);
  root.add(head);

  const armL = makeArm(-1, [-0.72, 0.42, 0.28], [-0.52, -0.2, 0.1]);
  armL.position.set(-0.46, 3.28, 0.02);
  const pencil = makePencil(0.95, 0.075);
  pencil.position.set(-0.74, 0.52, 0.32);
  pencil.rotation.set(0.1, 0, -0.45);
  armL.add(pencil);

  const armR = makeArm(1, [0.56, -0.18, 0.56], [0.5, -0.36, 0.12]);
  armR.position.set(0.46, 3.28, 0.02);
  const book = makeBook(C.peacock, 0.72, 0.92, 0.2);
  book.position.set(0.72, 0.14, 0.62);
  book.rotation.set(-0.12, -0.35, -0.12);
  armR.add(book);
  root.add(armL, armR);

  return { root, head, eyes, armL, armR, tassel };
};

/** Just the genie's face and shoulders, for the avatar and app icon. */
export const makeGenieBust = () => {
  const { head } = makeHead();
  return head;
};
