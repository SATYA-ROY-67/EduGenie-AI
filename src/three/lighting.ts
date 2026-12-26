import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** One light setup for the live scene and the pre-rendered icons, so they match. */
export const lightScene = (scene: THREE.Scene, renderer: THREE.WebGLRenderer, shadowSize = 1024) => {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.62;

  const key = new THREE.DirectionalLight("#fff3dc", 2.6);
  key.position.set(-4, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.intensity = 0.55;
  key.shadow.radius = 6;
  key.shadow.normalBias = 0.03;
  const s = key.shadow.camera;
  s.left = s.bottom = -5;
  s.right = s.top = 6;
  const rim = new THREE.DirectionalLight("#8ff2ff", 1.5);
  rim.position.set(5, 3, -5);
  scene.add(key, rim);
  return () => env.dispose();
};
