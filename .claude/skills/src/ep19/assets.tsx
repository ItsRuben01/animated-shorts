// ep19 — downloaded assets (credits in episodes/ep19_es/upload.md):
// - public/ep19/models/car.glb: "VEHICLE - TESLA MODEL 3" by thcyrax (Sketchfab, CC-BY), recoloured red, logo-free.
// - public/ep19/models/motor_housing.glb: "Machinery - Single Phase DC Motor" by riskimech (Sketchfab, CC-BY), recoloured slate.
// - public/ep19/tex/*: Poly Haven CC0 textures (white_stucco, red_brick_03, roof_planks, oak_wood_planks, concrete_tiles).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { continueRender, delayRender, staticFile } from "remotion";
import type { V3 } from "../engine/Stage";
import { LAYER_FX } from "../engine/Stage";

const tex = (name: string) => staticFile(`ep19/tex/${name}`);

// Everything is loaded BEFORE the 3D scene mounts (AssetGate + delayRender) and then read synchronously:
// suspending inside the canvas hid the 2D characters (they never came back after the Suspense fallback).
const MODELS = ["car", "motor_housing", "traffic_light", "shop", "shop2", "shop3", "bike", "brake", "coilover", "cell", "heatsink", "charger"];
const TEXTURES = ["white_stucco", "red_brick_03", "roof_planks", "oak_wood_planks", "concrete_tiles"];
const CACHE: { gltf: Record<string, GLTF>; tex: Record<string, THREE.Texture> } = { gltf: {}, tex: {} };
let loading: Promise<void> | null = null;
export const loadEp19Assets = () => (loading ??= Promise.all([
  ...MODELS.map((m) => new GLTFLoader().loadAsync(staticFile(`ep19/models/${m}.glb`)).then((g) => { CACHE.gltf[m] = g; })),
  ...TEXTURES.flatMap((id) => ["diff", "nor"].map((k) => new THREE.TextureLoader().loadAsync(tex(`${id}_${k}.jpg`)).then((t) => { CACHE.tex[`${id}_${k}`] = t; }))),
]).then(() => undefined));
/** renders children only once every ep19 asset is in memory (holds the Remotion render meanwhile) */
export const AssetGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(Object.keys(CACHE.gltf).length === MODELS.length);
  const [handle] = useState(() => (ready ? null : delayRender("ep19 assets")));
  useEffect(() => {
    if (ready) return;
    loadEp19Assets().then(() => { setReady(true); if (handle !== null) continueRender(handle); });
  }, [ready, handle]);
  return ready ? <>{children}</> : null;
};

/** a Poly Haven texture pair (diffuse + normal), tiled `rep` times, tinted with `tint` */
export const usePbr = (id: string, rep: [number, number], tint = "#ffffff", rough = 0.85) => {
  const d = CACHE.tex[`${id}_diff`], n = CACHE.tex[`${id}_nor`];
  return useMemo(() => {
    const dd = d.clone(), nn = n.clone();
    [dd, nn].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; t.needsUpdate = true; });
    dd.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({ map: dd, normalMap: nn, color: new THREE.Color(tint), roughness: rough, metalness: 0 });
    m.normalScale.set(0.8, 0.8);
    m.userData.surf = "none";
    return m;
  }, [d, n, rep[0], rep[1], tint, rough]);
};

const TBox: React.FC<{ s: V3; p: V3; mat: THREE.Material; r?: V3 }> = ({ s, p, mat, r = [0, 0, 0] }) => (
  <mesh position={p} rotation={r} material={mat} castShadow receiveShadow><boxGeometry args={s} /></mesh>
);

// ---------- the red car (GLB) ----------
const WHEELS = ["FLW", "FRW", "RLW", "RRW"];
/** the downloaded sedan, front = +x, ground at y = 0, 4.7 m long. spin = wheel angle (rad) */
export const CarGLB: React.FC<{ pos?: V3; spin?: number; children?: React.ReactNode }> = ({ pos = [0, 0, 0], spin = 0, children }) => {
  const gltf = CACHE.gltf.car;
  const root = useMemo(() => {
    const r = gltf.scene.clone(true);
    r.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true; m.receiveShadow = true; m.layers.set(0);
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat.map) { mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.magFilter = THREE.NearestFilter; mat.map.needsUpdate = true; }
        mat.roughness = 0.42; mat.metalness = 0.1; mat.userData.surf = "none";
      }
    });
    return r;
  }, [gltf.scene]);
  // spin the four wheel nodes around their axle (local x in the model)
  const qs = useMemo(() => new THREE.Quaternion(), []);
  root.traverse((o) => {
    if (!WHEELS.some((w) => o.name.startsWith(w)) || (o as THREE.Mesh).isMesh) return;
    const q0 = (o.userData.q0 ??= o.quaternion.clone()) as THREE.Quaternion;
    o.quaternion.copy(q0).premultiply(qs.setFromAxisAngle(new THREE.Vector3(1, 0, 0), spin));
  });
  return (
    <group position={pos}>
      <primitive object={root} rotation={[0, Math.PI / 2, 0]} />
      {children}
    </group>
  );
};

// ---------- motor housing (GLB) ----------
export const MotorHousing: React.FC<{ pos?: V3; s?: number }> = ({ pos = [0, 0, 0], s = 1 }) => {
  const gltf = CACHE.gltf.motor_housing;
  const root = useMemo(() => {
    const r = gltf.scene.clone(true);
    r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.layers.set(0); } });
    return r;
  }, [gltf.scene]);
  return <primitive object={root} position={pos} rotation={[0, Math.PI / 2, 0]} scale={s} />;
};

// ---------- any other downloaded model, cloned per use (ground at y = 0, centred on x/z) ----------
export const Model: React.FC<{ name: string; pos?: V3; rot?: V3; s?: number | V3; tint?: string }> = ({ name, pos = [0, 0, 0], rot = [0, 0, 0], s = 1, tint }) => {
  const gltf = CACHE.gltf[name];
  const root = useMemo(() => {
    const r = gltf.scene.clone(true);
    r.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true; m.layers.set(0);
      const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[];
      m.material = mats.map((mm) => {
        const c = mm.clone();
        if (c.map) c.map.colorSpace = THREE.SRGBColorSpace;
        c.roughness = Math.max(0.15, c.roughness); c.userData.surf = "none";
        if (tint) c.color.set(tint);
        return c;
      }) as unknown as THREE.Material;
      if (mats.length === 1) m.material = (m.material as unknown as THREE.Material[])[0];
    });
    return r;
  }, [gltf.scene, tint]);
  return <primitive object={root} position={pos} rotation={rot} scale={s as number} />;
};

// ---------- the cream house facade with a brick plinth and a red planked eave (Poly Haven textures) ----------
export const Facade: React.FC<{ z?: number; x0?: number; x1?: number }> = ({ z = -5.4, x0 = -18, x1 = 18 }) => {
  const L = x1 - x0, cx = (x0 + x1) / 2;
  const wall = usePbr("white_stucco", [L / 3, 2], "#fdf0d0", 0.9);
  const brick = usePbr("red_brick_03", [L / 1.6, 1], "#ffffff", 0.85);
  const roof = usePbr("roof_planks", [L / 2.5, 1], "#c8603a", 0.8);
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f6f4ee", roughness: 0.6 }), []);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7d8fa8", roughness: 0.15, metalness: 0.2 }), []);
  return (
    <group>
      <TBox s={[L, 1.0, 0.3]} p={[cx, 0.5, z + 0.05]} mat={brick} />
      <TBox s={[L, 3.6, 0.25]} p={[cx, 2.8, z]} mat={wall} />
      <TBox s={[L, 0.14, 1.4]} p={[cx, 4.75, z + 0.45]} r={[0.32, 0, 0]} mat={roof} />
      {Array.from({ length: Math.floor(L / 4.5) }).map((_, i) => {
        const x = x0 + 2.2 + i * 4.5;
        return <group key={i} position={[x, 2.6, z + 0.14]}>
          <TBox s={[1.3, 1.5, 0.06]} p={[0, 0, 0]} mat={frame} />
          <TBox s={[1.08, 1.28, 0.07]} p={[0, 0, 0.01]} mat={glass} />
          <TBox s={[0.06, 1.28, 0.08]} p={[0, 0, 0.02]} mat={frame} />
          <TBox s={[1.5, 0.1, 0.22]} p={[0, -0.8, 0.08]} mat={frame} />
        </group>;
      })}
      {/* wall sockets like the reference's small white plates */}
      {Array.from({ length: Math.floor(L / 9) }).map((_, i) => <TBox key={"s" + i} s={[0.18, 0.26, 0.04]} p={[x0 + 4.4 + i * 9, 1.6, z + 0.14]} mat={frame} />)}
    </group>
  );
};

/** cream paving over the near side (the reference's #fce0c5 ground) */
export const CreamPaving: React.FC<{ z0?: number; z1?: number; x0?: number; x1?: number; y?: number }> = ({ z0 = 3.9, z1 = 24, x0 = -30, x1 = 30, y = 0.17 }) => {
  const base = usePbr("concrete_tiles", [(x1 - x0) / 3, (z1 - z0) / 3], "#ffffff", 0.9);
  const m = useMemo(() => { const c = base.clone(); c.map = null; c.color.set("#f6dcc0"); c.needsUpdate = true; return c; }, [base]);
  return <mesh position={[(x0 + x1) / 2, y, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={m} receiveShadow><planeGeometry args={[x1 - x0, z1 - z0]} /></mesh>;
};

/** oak planks material for the plank-on-wheels */
export const useOak = () => usePbr("oak_wood_planks", [1, 1], "#f2d3a8", 0.75);
export const FX_LAYER = LAYER_FX;
