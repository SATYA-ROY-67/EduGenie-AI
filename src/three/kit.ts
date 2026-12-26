import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Brand colours for every 3D object. The CSS tokens in index.css use the same hues. */
export const C = {
  peacock: "#0c7f86",
  peacockDeep: "#07474f",
  gold: "#ffbe26",
  goldDeep: "#f09a08",
  rani: "#f2386f",
  raniDeep: "#c41f55",
  cream: "#fff6e6",
  ink: "#14282c",
  mint: "#7fe0cf",
  sky: "#5cc5ef",
} as const;

/** Soft vinyl-toy material: matte colour under a thin clear coat. */
export const clay = (color: string, roughness = 0.42) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.55, clearcoatRoughness: 0.28 });

export const metal = (color: string = C.gold) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.24, metalness: 0.62, clearcoat: 0.7, clearcoatRoughness: 0.18 });

export const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number] = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

export const box = (w: number, h: number, d: number, r: number, mat: THREE.Material, pos?: [number, number, number]) =>
  mesh(new RoundedBoxGeometry(w, h, d, 5, r), mat, pos);

export const ball = (r: number, mat: THREE.Material, pos?: [number, number, number]) =>
  mesh(new THREE.SphereGeometry(r, 48, 32), mat, pos);

/** Tube whose radius changes along the curve. Used for smoke tails, spouts and arms. */
export const taper = (
  points: [number, number, number][],
  radius: (t: number) => number,
  mat: THREE.Material,
  segments = 72,
  sides = 28,
) => {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, segments, 1, sides, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const centre = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    curve.getPointAt(i / segments, centre);
    const r = radius(i / segments);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      v.fromBufferAttribute(pos, k).sub(centre).multiplyScalar(r).add(centre);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return mesh(geo, mat);
};

export const lathe = (profile: [number, number][], mat: THREE.Material, smooth = true) => {
  const pts = profile.map(([x, y]) => new THREE.Vector2(x, y));
  const line = smooth ? new THREE.SplineCurve(pts).getPoints(90).map((p) => new THREE.Vector2(Math.max(p.x, 0), p.y)) : pts;
  return mesh(new THREE.LatheGeometry(line, 72), mat);
};

export const extrude = (shape: THREE.Shape, depth: number, bevel: number, mat: THREE.Material) => {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 8,
    curveSegments: 40,
  });
  geo.center();
  return mesh(geo, mat);
};

export const group = (...children: THREE.Object3D[]) => {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
};
