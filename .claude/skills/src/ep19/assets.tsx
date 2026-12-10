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
import { Tree } from "../engine/kit2";
import { ChargePortGun, RealWheel } from "./mech";

const tex = (name: string) => staticFile(`ep19/tex/${name}`);

// Everything is loaded BEFORE the 3D scene mounts (AssetGate + delayRender) and then read synchronously:
// suspending inside the canvas hid the 2D characters (they never came back after the Suspense fallback).
const DEBRIS = ["debris-door", "debris-door-window", "debris-bumper", "debris-tire", "debris-plate-a", "debris-plate-b", "debris-spoiler-a", "debris-drivetrain-axle"].map((d) => `kenney/${d}`);
const MODELS = ["car", "car_cut", "wheel_half", ...DEBRIS, "motor_housing", "traffic_light", "shop", "shop2", "shop3", "bike", "brake", "coilover", "cell", "heatsink", "charger"];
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
const WHEEL_HUBS: { name: string; p: V3 }[] = [
  { name: "FLW", p: [1.59, 0.355, -0.8] }, { name: "FRW", p: [1.59, 0.355, 0.8] },
  { name: "RLW", p: [-1.36, 0.355, -0.8] }, { name: "RRW", p: [-1.36, 0.355, 0.8] },
];
const WHEELS = ["FLW", "FRW", "RLW", "RRW"];
/** the downloaded sedan, front = +x, ground at y = 0, 4.7 m long. spin = wheel angle (rad) */
export const CarGLB: React.FC<{ pos?: V3; spin?: number; cut?: boolean; hide?: string[]; heat?: number; charge?: boolean; children?: React.ReactNode }> = ({ pos = [0, 0, 0], spin = 0, cut = false, hide = [], heat = 0, charge = false, children }) => {
  const gltf = CACHE.gltf[cut ? "car_cut" : "car"];
  const root = useMemo(() => {
    const r = gltf.scene.clone(true);
    r.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true; m.layers.set(0);
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      if (mat.map) { mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.magFilter = THREE.NearestFilter; mat.map.needsUpdate = true; }
      mat.roughness = 0.42; mat.metalness = 0.1; mat.userData.surf = "none";
      if (cut) mat.side = THREE.DoubleSide;
      m.material = mat;
      const wheel = WHEELS.find((w) => m.name.startsWith(w) || m.parent?.name.startsWith(w));
      if (wheel) {
        // the wheel meshes come with their pivot at the car's origin: re-centre each one on its own hub so it spins
        // in place (it used to orbit "like a ball"), and spin it around its narrowest axis = the axle
        const g = m.geometry.clone(); g.computeBoundingBox();
        const bb = g.boundingBox!, c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
        g.translate(-c.x, -c.y, -c.z); m.geometry = g;
        m.position.add(c.clone().multiply(m.scale).applyQuaternion(m.quaternion));
        const axis = sz.x <= sz.y && sz.x <= sz.z ? new THREE.Vector3(1, 0, 0) : sz.y <= sz.z ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
        m.userData.wheel = { name: wheel, q0: m.quaternion.clone(), axis };
      }
    });
    return r;
  }, [gltf.scene, cut]);
  const q = useMemo(() => new THREE.Quaternion(), []);
  root.traverse((o) => {
    const w = o.userData.wheel as { name: string; q0: THREE.Quaternion; axis: THREE.Vector3 } | undefined;
    if (!w) return;
    o.visible = false; // the model's toy wheels are replaced by RealWheel below
    o.quaternion.copy(w.q0).multiply(q.setFromAxisAngle(w.axis, spin));
  });
  return (
    <group position={pos}>
      <primitive object={root} rotation={[0, Math.PI / 2, 0]} />
      {/* realistic wheels at the model's hubs (front = +x; +z = camera side). Rolling forward = -angle about z */}
      {WHEEL_HUBS.filter((h) => !hide.includes(h.name)).map((h) => <group key={h.name} position={h.p} rotation={[0, h.p[2] < 0 ? Math.PI : 0, 0]}>
        <RealWheel spin={h.p[2] < 0 ? spin : -spin} heat={heat} />
      </group>)}
      {charge ? <ChargePortGun /> : null}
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
/** speckled cream texture (the reference's paving and walls carry small dark dots) */
const speckle = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,80,60,${0.18 + rnd() * 0.25})`; g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 1.2 + rnd() * 2.6, 0, Math.PI * 2); g.fill(); }
    t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
})();
const speckleMat = (color: string, rep: [number, number]) => {
  const t = speckle().clone(); t.repeat.set(rep[0], rep[1]); t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color(color), roughness: 0.9 }); m.userData.surf = "none"; return m;
};

/** one detached house like the reference: cream speckled walls, brick plinth, white-framed windows, red planked pitched roof */
const HouseVol: React.FC<{ x0: number; x1: number; z: number; depth?: number }> = ({ x0, x1, z, depth = 7 }) => {
  const L = x1 - x0, cx = (x0 + x1) / 2, H = 4.6, R = 1.9, zc = z - depth / 2;
  const wall = useMemo(() => speckleMat("#fdf0d0", [L / 4, 1.2]), [L]);
  const brick = usePbr("red_brick_03", [L / 1.6, 1], "#ffffff", 0.85);
  const roof = usePbr("roof_planks", [L / 2, 2], "#c25a36", 0.8);
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f6f4ee", roughness: 0.6 }), []);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#74869e", roughness: 0.15, metalness: 0.2 }), []);
  const slope = Math.atan2(R, depth / 2), sl = Math.hypot(R, depth / 2) + 0.6;
  return (
    <group>
      <TBox s={[L, 0.95, depth + 0.1]} p={[cx, 0.48, zc]} mat={brick} />
      <TBox s={[L - 0.1, H - 0.95, depth]} p={[cx, 0.95 + (H - 0.95) / 2, zc]} mat={wall} />
      {/* gable roof: two planked slopes meeting on a ridge along x, with eaves */}
      {[-1, 1].map((sd) => <TBox key={sd} s={[L + 0.7, 0.16, sl]} p={[cx, H + R / 2, zc + sd * depth / 4]} r={[sd * slope, 0, 0]} mat={roof} />)}
      {Array.from({ length: Math.max(1, Math.floor(L / 3.6)) }).map((_, i) => {
        const x = x0 + 1.8 + i * 3.6;
        return <group key={i} position={[x, 2.6, z + 0.02]}>
          <TBox s={[1.3, 1.5, 0.08]} p={[0, 0, 0]} mat={frame} />
          <TBox s={[1.08, 1.28, 0.09]} p={[0, 0, 0.01]} mat={glass} />
          <TBox s={[0.06, 1.28, 0.1]} p={[0, 0, 0.02]} mat={frame} />
          <TBox s={[1.5, 0.1, 0.24]} p={[0, -0.8, 0.08]} mat={frame} />
        </group>;
      })}
      <TBox s={[0.18, 0.26, 0.05]} p={[x0 + 3.4, 1.6, z + 0.03]} mat={frame} />
    </group>
  );
};
/** the house street of the build-up shots: two houses with a gap, trees and a potted cactus */
export const Facade: React.FC<{ z?: number }> = ({ z = -5.4 }) => (
  <group>
    <HouseVol x0={-19} x1={-1.2} z={z} />
    <HouseVol x0={1.4} x1={19} z={z} />
    {[[0.1, -9, 1.3], [-4, -14, 1.6], [6, -13, 1.5], [-12, -15, 1.7], [13, -15, 1.6]].map(([x, zz, sc], i) => <Tree key={i} p={[x, 0.16, zz]} s={sc} seed={i + 3} />)}
    <PottedCactus p={[-1.0, 0.16, z + 0.6]} />
    <PottedCactus p={[5.2, 0.16, z + 0.6]} />
  </group>
);
const PottedCactus: React.FC<{ p: V3 }> = ({ p }) => {
  const pot = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c8673e", roughness: 0.8 }), []);
  const green = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5f9a4a", roughness: 0.7 }), []);
  return <group position={p}>
    <mesh position={[0, 0.22, 0]} material={pot} castShadow><cylinderGeometry args={[0.3, 0.22, 0.44, 18]} /></mesh>
    <mesh position={[0, 0.66, 0]} material={green} castShadow><sphereGeometry args={[0.32, 16, 12]} /></mesh>
  </group>;
};

/** sober city facades like the reference: flat pink / cream / yellow fronts, plain coloured awnings, dark shop windows */
const CITY = [
  { wall: "#f3cdd2", awn: "#3a9ad9" }, { wall: "#f7e8c8", awn: "#f2c230" }, { wall: "#f6dca4", awn: "#3fae5a" },
  { wall: "#efc4c4", awn: "#f2c230" }, { wall: "#f7ecd6", awn: "#3a9ad9" }, { wall: "#f3cdd2", awn: "#3fae5a" },
];
export const CityRow: React.FC<{ z?: number }> = ({ z = -7.6 }) => {
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3b4660", roughness: 0.2, metalness: 0.2 }), []);
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f6f4ee", roughness: 0.6 }), []);
  const walls = useMemo(() => CITY.map((c) => speckleMat(c.wall, [2, 2])), []);
  const awns = useMemo(() => CITY.map((c) => new THREE.MeshStandardMaterial({ color: c.awn, roughness: 0.7 })), []);
  return <group>
    {[-24, -16.5, -9, -1.5, 6, 13.5, 21].map((x, i) => {
      const k = i % CITY.length, W = 7.2, H = 8 + (i % 3) * 1.4;
      return <group key={x} position={[x, 0.16, z]}>
        <TBox s={[W, H, 4]} p={[0, H / 2, -2]} mat={walls[k]} />
        <TBox s={[W - 1.2, 2.2, 0.1]} p={[0, 1.35, 0.02]} mat={dark} />
        <TBox s={[W - 0.8, 0.12, 1.5]} p={[0, 2.85, 0.65]} r={[0.32, 0, 0]} mat={awns[k]} />
        {[0, 1].map((f) => [-1.9, 0, 1.9].map((wx) => <group key={f + ":" + wx} position={[wx, 4.6 + f * 2.4, 0.03]}>
          <TBox s={[1.1, 1.4, 0.06]} p={[0, 0, 0]} mat={frame} /><TBox s={[0.9, 1.2, 0.07]} p={[0, 0, 0.01]} mat={dark} />
        </group>))}
      </group>;
    })}
    {[-12.6, -5.2, 2.2, 9.8].map((x, i) => <Tree key={"t" + i} p={[x, 0.16, z + 3.3]} s={1.1} seed={i + 11} />)}
  </group>;
};

/** cream paving over the near side (the reference's #fce0c5 ground) */
export const CreamPaving: React.FC<{ z0?: number; z1?: number; x0?: number; x1?: number; y?: number }> = ({ z0 = 3.9, z1 = 24, x0 = -30, x1 = 30, y = 0.17 }) => {
  const base = usePbr("concrete_tiles", [(x1 - x0) / 3, (z1 - z0) / 3], "#ffffff", 0.9);
  const m = useMemo(() => { const c = speckleMat("#fce0c5", [(x1 - x0) / 4, (z1 - z0) / 4]); c.normalMap = base.normalMap; c.normalScale.set(0.5, 0.5); return c; }, [base]);
  return <mesh position={[(x0 + x1) / 2, y, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={m} receiveShadow><planeGeometry args={[x1 - x0, z1 - z0]} /></mesh>;
};

/** oak planks material for the plank-on-wheels */
export const useOak = () => usePbr("oak_wood_planks", [1, 1], "#f2d3a8", 0.75);
export const FX_LAYER = LAYER_FX;
