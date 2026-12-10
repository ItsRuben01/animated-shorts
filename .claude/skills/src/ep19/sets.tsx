// ep19 — sets. One world: a town street with a traffic light (TownEnv, road along x at z = 0, near lane z = +1.8).
// The red hatchback (front = +x) comes apart into a plank on four wheels and is rebuilt piece by piece.
// Inside views (motor, cutaway chassis, brake disc) live on the dark TechStage.
// In-world labels: numbers, units and symbols only (shared by any language version).
import React, { useMemo } from "react";
import * as THREE from "three";
import { CBox, CCyl, Car, CarWheel, Cel, Glow, GlowBulb, TechStage, TownEnv } from "../engine/kit2";
import { ContactShadow } from "../engine/kit";
import type { V3 } from "../engine/Stage";
import { LAYER_FX } from "../engine/Stage";
import { useT } from "../ep6/sets";
import { ease, ramp } from "./world";
import { CarGLB, CityRow, CreamPaving, Facade, Model, MotorHousing, useOak } from "./assets";
import { MotorPro } from "./mech";

export { useT };
type N = number | ((t: number) => number);
const num = (v: N, t: number) => (typeof v === "function" ? v(t) : v);
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const RED = "#d6342c";
export const CELL = "#3fae5a";   // green cells, like the reference's battery block
export const PACK = "#2f8f4a";
export const COPPER = "#c87a3a";
export const LANE_Z = 1.8;
export const LIGHT_X = 6.2;   // traffic light stands on the near sidewalk at this x
export const STOP_X = 2.4;    // where the car's centre stops before the light

// ---------- street ----------
export const TrafficLight: React.FC<{ pos?: V3; red?: N }> = ({ pos = [LIGHT_X, 0.16, 4.3], red = 1 }) => {
  const t = useT();
  const r = Math.max(0, Math.min(1, num(red, t)));
  // a clean black traffic light like the reference's (the downloaded mast arm had tension cables that read as stray lines):
  // pole on the near sidewalk corner, one head facing the approaching cars and the camera (45°)
  const lamps = [{ c: "#ff3b30", on: r }, { c: "#ffb020", on: 0 }, { c: "#34d058", on: 1 - r }];
  return (
    <group position={pos} rotation={[0, -Math.PI / 4, 0]}>
      <CCyl r={0.07} h={3.1} p={[0, 1.55, 0]} c="#23262e" metal={0.4} rough={0.5} />
      <CCyl r={0.16} h={0.12} p={[0, 0.06, 0]} c="#23262e" />
      <group position={[0, HEAD_Y, 0]}>
        <CBox s={[0.46, 1.3, 0.34]} c="#1b1d22" rough={0.5} />
        <CBox s={[0.56, 1.42, 0.04]} p={[0, 0, -0.17]} c="#14161a" />
        {lamps.map((l, i) => {
          const y = 0.4 - i * 0.4;
          return <group key={i} position={[0, y, 0.17]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.005]}><cylinderGeometry args={[0.13, 0.13, 0.02, 24]} />{l.on > 0.5 ? <Glow c={l.c} /> : <Cel c="#2a2e36" />}</mesh>
            {/* visor */}
            <mesh position={[0, 0.06, 0.09]} rotation={[0, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.18, 20, 1, true, -Math.PI / 2, Math.PI]} /><meshStandardMaterial color="#1b1d22" side={THREE.DoubleSide} roughness={0.5} /></mesh>
            {l.on > 0.5 ? <GlowBulb p={[0, 0, 0.12]} r={0.01} c={l.c} intensity={3} dist={3} halo={0.28} /> : null}
          </group>;
        })}
      </group>
    </group>
  );
};
export const HEAD_Y = 3.45;

/** a small in-world series sign "#19" on the near sidewalk */
export const SeriesSign: React.FC<{ pos?: V3; s?: number; rotY?: number }> = ({ pos = [-1.5, 0.16, 4.6], s = 0.8, rotY = 0 }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#1e293b"; g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#f2c14e"; g.font = "bold 160px sans-serif"; g.textAlign = "center"; g.fillText("#19", 256, 190);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  }, []);
  return (
    <group position={pos} scale={s} rotation={[0, rotY, 0]}>
      <CBox s={[0.06, 1.6, 0.06]} p={[0, 0.8, -0.05]} c="#3a4250" />
      <CBox s={[1.3, 0.7, 0.06]} p={[0, 1.9, 0]} c="#0f172a" />
      <mesh position={[0, 1.9, 0.035]}><planeGeometry args={[1.2, 0.6]} /><meshStandardMaterial map={tex} roughness={0.5} userData={{ surf: "none" }} /></mesh>
    </group>
  );
};

const SHOP_ROW: { x: number; name: string; rotY: number; s: number; tint?: string }[] = [
  { x: -21, name: "shop3", rotY: 0, s: 1 },
  { x: -14, name: "shop2", rotY: 0, s: 1 },
  { x: -7, name: "shop", rotY: -Math.PI / 2, s: 1.05, tint: "#ffd0d8" },
  { x: 0, name: "shop2", rotY: 0, s: 1 },
  { x: 7, name: "shop3", rotY: 0, s: 1 },
  { x: 14, name: "shop", rotY: -Math.PI / 2, s: 1.05, tint: "#fff2c8" },
  { x: 21, name: "shop2", rotY: 0, s: 1 },
];
export const Street: React.FC<{ red?: N; sign?: boolean; facade?: boolean; city?: boolean }> = ({ red = 1, sign = true, facade = true, city = false }) => (
  <>
    <TownEnv seed={4} />
    <CreamPaving />
    {facade && !city ? <Facade /> : null}
    {/* city row: three different downloaded shops (flower shop by mah.in, Korean bakery by stokhuis, coffee shop by ottobite), alternated */}
    {city ? <CityRow /> : null}
    <TrafficLight red={red} />
    {sign ? <SeriesSign /> : null}
  </>
);

/** brake lights as glowing quads at the back of the hatch (car coordinates, rear = -x) */
const BrakeGlow: React.FC<{ on: number }> = ({ on }) => on <= 0 ? null : (
  <>
    {[-1, 1].map((sd) => <mesh key={sd} position={[-2.37, 0.88, sd * 0.6]} rotation={[0, -Math.PI / 2, 0]} layers={LAYER_FX}>
      <planeGeometry args={[0.36, 0.17]} /><meshBasicMaterial color="#ff2a1a" toneMapped={false} transparent opacity={on} />
    </mesh>)}
    <GlowBulb p={[-2.5, 0.88, 0]} r={0.01} c="#ff2a1a" intensity={6 * on} dist={4} halo={0.6 * on} />
  </>
);

/** the red car. x(t) = position of its centre along the lane, brake(t) 0..1 lights */
export const RedCar: React.FC<{ x: N; brake?: N; z?: number; spinK?: number; charge?: boolean }> = ({ x, brake = 0, z = LANE_Z, spinK = 1, charge = false }) => {
  const t = useT();
  const xx = num(x, t);
  return (
    <CarGLB pos={[xx, 0, z]} spin={(xx / 0.36) * spinK} charge={charge}>
      <BrakeGlow on={num(brake, t)} />
    </CarGLB>
  );
};

/** car that bursts into red pieces at t0 (or re-assembles when reverse): pieces fly, fall and fade, the plank stays */
// every Kenney CC0 part has a home slot on the car (car frame: front = +x, camera side = +z), so the burst reads as
// "the car comes apart" and the rebuild as "each piece goes back to its place"
const SLOTS: { part: string; p: V3; r?: V3; tint?: string }[] = [
  { part: "debris-door", p: [0.35, 0.7, 0.95], tint: "#ff6b5e" },
  { part: "debris-door-window", p: [-0.75, 0.85, 0.95], tint: "#ff6b5e" },
  { part: "debris-door", p: [0.35, 0.7, -0.95], r: [0, Math.PI, 0], tint: "#ff6b5e" },
  { part: "debris-bumper", p: [2.25, 0.45, 0], r: [0, Math.PI / 2, 0] },
  { part: "debris-bumper", p: [-2.3, 0.5, 0], r: [0, -Math.PI / 2, 0] },
  { part: "debris-tire", p: [1.59, 0.36, 0.85] }, { part: "debris-tire", p: [-1.36, 0.36, 0.85] },
  { part: "debris-tire", p: [1.59, 0.36, -0.85] }, { part: "debris-tire", p: [-1.36, 0.36, -0.85] },
  { part: "debris-plate-a", p: [1.5, 0.95, 0], tint: "#ff6b5e" },
  { part: "debris-plate-b", p: [-0.2, 1.4, 0], tint: "#ff6b5e" },
  { part: "debris-spoiler-a", p: [-2.0, 1.0, 0], tint: "#ff6b5e" },
  { part: "debris-drivetrain-axle", p: [0, 0.3, 0] },
];
/** k: 0 = parts at home (the whole car), 1 = parts thrown out. Each part follows a smooth arc, outwards and up */
const partAt = (i: number, x: number, k: number): { p: V3; r: V3 } => {
  const sl = SLOTS[i];
  const dirX = sl.p[0] === 0 ? (hash(i) - 0.5) : Math.sign(sl.p[0]);
  const dirZ = sl.p[2] === 0 ? (hash(i + 4) - 0.5) * 2 : Math.sign(sl.p[2]);
  const out: V3 = [dirX * (1.0 + hash(i + 2) * 1.0), 0, dirZ * (0.9 + hash(i + 6) * 0.8)];
  const up = 0.7 + hash(i + 9) * 0.8;
  const kk = ease(k);
  const arc = Math.sin(Math.PI * Math.min(1, kk * 1.15)) * up * (1 - 0.35 * kk);
  return {
    p: [x + sl.p[0] + out[0] * kk, Math.max(0.12, sl.p[1] + arc - 0.2 * kk), LANE_Z + sl.p[2] + out[2] * kk],
    r: [(sl.r?.[0] ?? 0) + kk * (hash(i) - 0.5) * 3, (sl.r?.[1] ?? 0) + kk * (hash(i + 1) - 0.5) * 2.5, (sl.r?.[2] ?? 0) + kk * (hash(i + 3) - 0.5) * 3],
  };
};
export const CarBurst: React.FC<{ x: number; t0: number; reverse?: boolean; dur?: number }> = ({ x, t0, reverse = false, dur = 1.6 }) => {
  const t = useT();
  const k0 = ramp(t, t0, t0 + dur);
  const k = reverse ? 1 - k0 : k0;               // 0 = whole car, 1 = fully burst
  if (!reverse && t < t0) return <CarGLB pos={[x, 0, LANE_Z]} spin={x / 0.36} />;
  if (reverse && k0 >= 1) {
    // the rebuilt car settles with a small bounce
    const b = 1 + 0.04 * Math.sin(Math.min(1, (t - t0 - dur) / 0.35) * Math.PI) * Math.exp(-(t - t0 - dur) * 4);
    return <group position={[x, 0, LANE_Z]} scale={[1, b, 1]}><CarGLB spin={x / 0.36} /></group>;
  }
  // the body fades out at the start of the burst / fades in at the end of the rebuild
  const body = 1 - ease(ramp(k, 0, 0.12));
  const show = 1 - ease(ramp(k, 0.82, 1));    // parts shrink away once they have landed (burst) / grow in (rebuild)
  return <>
    {body > 0.02 ? <group position={[x, 0, LANE_Z]} scale={[1, Math.max(0.02, body), 1]}><CarGLB spin={x / 0.36} /></group> : null}
    {SLOTS.map((sl, i) => {
      const { p, r } = partAt(i, x, k);
      return <group key={i} position={p} rotation={r} scale={0.85 * Math.max(0.001, show)}>
        <Model name={`kenney/${sl.part}`} tint={sl.tint} />
      </group>;
    })}
    {/* a few green flecks: the battery that is about to appear */}
    {Array.from({ length: 24 }).map((_, i) => {
      const a = hash(i + 40) * Math.PI * 2, kk = ease(k);
      const pp: V3 = [x + Math.cos(a) * 2.2 * kk, 0.6 + Math.sin(Math.PI * Math.min(1, kk * 1.1)) * (1.5 + hash(i) * 1.2), LANE_Z + Math.sin(a) * 1.4 * kk];
      return <mesh key={"c" + i} position={pp} rotation={[kk * 6 * hash(i), kk * 5, kk * 4]} scale={show} layers={LAYER_FX}>
        <planeGeometry args={[0.1, 0.06]} /><meshBasicMaterial color={i % 3 ? "#3fae5a" : "#a8e07a"} side={THREE.DoubleSide} />
      </mesh>;
    })}
  </>;
};

// ---------- the plank on wheels ----------
export const Board: React.FC<{ pos?: V3; roll?: number; spin?: number; len?: number; w?: number }> = ({ pos = [0, 0, LANE_Z], roll = 0, spin = 0, len = 3.4, w = 1.6 }) => {
  const oak = useOak();
  return (
  <group position={pos} rotation={[roll, 0, 0]}>
    {[-2, -1, 0, 1, 2].map((i) => <mesh key={i} position={[0, 0.5, i * (w / 5)]} material={oak} castShadow receiveShadow><boxGeometry args={[len, 0.1, w / 5 - 0.025]} /></mesh>)}
    {[-1, 1].map((sd) => <CBox key={"b" + sd} s={[0.12, 0.08, w + 0.2]} p={[sd * (len / 2 - 0.5), 0.42, 0]} c="#8a6a48" k="wood" />)}
    {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => <group key={a + ":" + b} position={[a * (len / 2 - 0.5), 0.31, b * (w / 2 + 0.12)]}><CartWheel spin={spin} /></group>)}
    <ContactShadow pos={[0, 0.02, 0]} size={4} opacity={0.35} />
  </group>
  );
};

/** wooden cart wheel with a red hub (the reference's plank wheels) */
const CartWheel: React.FC<{ spin?: number }> = ({ spin = 0 }) => (
  <group rotation={[Math.PI / 2, 0, 0]}>
    <group rotation={[0, spin, 0]}>
      <CCyl r={0.31} h={0.12} c="#c48a52" k="wood" />
      <CCyl r={0.315} h={0.08} c="#a8743e" k="wood" />
      <CCyl r={0.08} h={0.16} c="#d6342c" />
      <CCyl r={0.03} h={0.2} c="#c9ced8" metal={0.7} />
      {[0, 1, 2, 3].map((i) => <CBox key={i} s={[0.5, 0.125, 0.025]} r={[0, (i * Math.PI) / 4, 0]} c="#9a683a" />)}
    </group>
  </group>
);

// ---------- cells and pack ----------
export const Cell: React.FC<{ pos?: V3; s?: number; rot?: V3 }> = ({ pos = [0, 0, 0], s = 1, rot = [0, 0, Math.PI / 2] }) => (
  <group position={pos} rotation={rot} scale={s}>
    <CCyl r={0.11} h={0.36} c={CELL} />
    <CCyl r={0.112} h={0.05} p={[0, 0.12, 0]} c="#f4f2ea" />
    <CCyl r={0.06} h={0.03} p={[0, 0.195, 0]} c="#c9ced8" />
    <CCyl r={0.1} h={0.01} p={[0, -0.185, 0]} c="#c9ced8" />
  </group>
);

/** the pack: a yellow tray with a grid of blue cell tops. size [x, y, z]; the tops are instanced */
export const Pack: React.FC<{ pos?: V3; size?: V3 }> = ({ pos = [0, 0, 0], size = [1.4, 0.9, 1.2] }) => {
  const [sx, sy, sz] = size;
  const geo = useMemo(() => new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10), []);
  const mesh = useMemo(() => {
    const nx = Math.max(2, Math.floor(sx / 0.13)), nz = Math.max(2, Math.floor(sz / 0.13));
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#5fcf78", roughness: 0.45, metalness: 0.2 }), nx * nz);
    const o = new THREE.Object3D(); let i = 0;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { o.position.set(-sx / 2 + (a + 0.5) * (sx / nx), 0, -sz / 2 + (b + 0.5) * (sz / nz)); o.updateMatrix(); m.setMatrixAt(i++, o.matrix); }
    m.instanceMatrix.needsUpdate = true; return m;
  }, [sx, sz, geo]);
  return (
    <group position={pos}>
      <CBox s={[sx, sy, sz]} p={[0, sy / 2, 0]} c={PACK} />
      <CBox s={[sx - 0.06, 0.02, sz - 0.06]} p={[0, sy + 0.005, 0]} c="#1e3a28" />
      <primitive object={mesh} position={[0, sy + 0.02, 0]} />
    </group>
  );
};

/** cells raining onto the plank and piling into the pack (k 0..1) */
export const CellRain: React.FC<{ base: V3; k: number; size?: V3 }> = ({ base, k, size = [1.6, 0.8, 1.2] }) => {
  const t = useT();
  const fill = ease(ramp(k, 0.15, 0.95));
  return <>
    {Array.from({ length: 26 }).map((_, i) => {
      const ph = (t * 1.6 + hash(i)) % 1;
      if (k <= 0.02 || k >= 0.98) return null;
      const y = base[1] + 4.2 - ph * 4.2;
      return <Cell key={i} pos={[base[0] + (hash(i + 3) - 0.5) * 1.6, y, base[2] + (hash(i + 5) - 0.5) * 1.1]} rot={[hash(i) * 3, hash(i + 1) * 3, hash(i + 2) * 3]} />;
    })}
    {fill > 0.02 ? <Pack pos={base} size={[size[0], Math.max(0.05, size[1] * fill), size[2]]} /> : null}
  </>;
};

export const Backpack: React.FC<{ pos?: V3; s?: number }> = ({ pos = [0, 0, 0], s = 1 }) => (
  <group position={pos} scale={s}>
    <CBox s={[0.6, 0.75, 0.38]} p={[0, 0.375, 0]} c="#2f5fb8" k="fabric" />
    <CBox s={[0.48, 0.3, 0.12]} p={[0, 0.25, 0.24]} c="#f08a2a" k="fabric" />
    <CBox s={[0.5, 0.12, 0.4]} p={[0, 0.78, 0]} c="#244a90" k="fabric" />
    {[-0.17, 0.17].map((x) => <CBox key={x} s={[0.07, 0.6, 0.04]} p={[x, 0.4, -0.21]} c="#2a2c34" />)}
  </group>
);

// ---------- weight: balance scale + grand piano ----------
const pianoGeo = (() => {
  let g: THREE.ExtrudeGeometry | null = null;
  return () => {
    if (g) return g;
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(1.5, 0); sh.lineTo(1.5, 0.35);
    sh.bezierCurveTo(1.5, 1.2, 0.9, 1.0, 0.75, 1.6); sh.bezierCurveTo(0.6, 2.1, 0.2, 2.2, 0, 2.0); sh.lineTo(0, 0);
    g = new THREE.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 16 });
    g.rotateX(-Math.PI / 2); g.translate(-0.75, 0, 1.0);
    return g;
  };
})();
export const GrandPiano: React.FC<{ pos?: V3; s?: number; rotY?: number }> = ({ pos = [0, 0, 0], s = 1, rotY = 0 }) => (
  <group position={pos} scale={s} rotation={[0, rotY, 0]}>
    <mesh geometry={pianoGeo()} position={[0, 0.62, 0]} castShadow receiveShadow><Cel c="#15161b" rough={0.25} /></mesh>
    {/* lid propped open */}
    <group position={[-0.75, 1.0, 1.0]} rotation={[0, 0, 0.55]}><mesh geometry={pianoGeo()} scale={[1, 0.12, 1]} position={[0.75, 0, -1.0]}><Cel c="#1c1d23" rough={0.2} /></mesh></group>
    {/* keyboard */}
    <CBox s={[1.4, 0.08, 0.22]} p={[0, 0.9, 1.06]} c="#f4f2ea" />
    {Array.from({ length: 14 }).map((_, i) => <CBox key={i} s={[0.05, 0.04, 0.12]} p={[-0.62 + i * 0.095, 0.95, 1.02]} c="#15161b" />)}
    {[[-0.6, 0.9], [0.6, 0.9], [0, -0.7]].map(([x, z]) => <CCyl key={x + ":" + z} r={0.06} r2={0.05} h={0.62} p={[x, 0.31, z]} c="#15161b" />)}
  </group>
);

/** balance scale. tilt > 0 lowers the LEFT pan. left/right children sit on the pans */
export const Balance: React.FC<{ pos?: V3; tilt?: number; left?: React.ReactNode; right?: React.ReactNode; arm?: number }> = ({ pos = [0, 0, 0], tilt = 0, left, right, arm = 2.6 }) => {
  const a = tilt * 0.22;
  const pan = (sd: number): V3 => [sd * arm * Math.cos(a), 2.4 - sd * arm * Math.sin(a) - 1.2, 0];
  return (
    <group position={pos}>
      <CBox s={[1.2, 0.2, 1.0]} p={[0, 0.1, 0]} c="#3a4250" />
      <CCyl r={0.12} h={2.3} p={[0, 1.25, 0]} c="#c9ced8" metal={0.6} />
      <group position={[0, 2.4, 0]} rotation={[0, 0, a]}><CBox s={[arm * 2 + 0.2, 0.14, 0.18]} c="#e2c06a" metal={0.5} /></group>
      {[-1, 1].map((sd) => {
        const p = pan(sd);
        return <group key={sd} position={p}>
          {[-1, 1].map((q) => <mesh key={q} position={[q * 0.5, 0.6, 0]} rotation={[0, 0, -q * 0.38]}><cylinderGeometry args={[0.012, 0.012, 1.3, 4]} /><meshStandardMaterial color="#8a8d96" /></mesh>)}
          <CCyl r={1.1} h={0.08} c="#e2c06a" metal={0.5} />
          <group position={[0, 0.04, 0]}>{sd < 0 ? left : right}</group>
        </group>;
      })}
    </group>
  );
};

// ---------- roly-poly toy (tentetieso): heavy bottom, always stands back up ----------
export const RolyPoly: React.FC<{ pos?: V3; s?: number; rock?: N }> = ({ pos = [0, 0, 0], s = 1, rock = 0 }) => {
  const t = useT();
  const a = num(rock, t);
  return (
    <group position={pos} scale={s}>
      <group position={[0, 0.5, 0]} rotation={[0, 0, a]}>
        <mesh position={[0, 0, 0]} castShadow><sphereGeometry args={[0.5, 24, 18]} /><Cel c="#d6342c" /></mesh>
        <mesh position={[0, 0.62, 0]} castShadow><sphereGeometry args={[0.32, 24, 18]} /><Cel c="#f4efe6" /></mesh>
        {[-0.11, 0.11].map((x) => <mesh key={x} position={[x, 0.68, 0.29]}><sphereGeometry args={[0.04, 10, 8]} /><Cel c="#15161b" /></mesh>)}
        <mesh position={[0, 0.55, 0.3]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.08, 0.018, 6, 12, Math.PI]} /><Cel c="#15161b" /></mesh>
        {/* the heavy weight inside, shown as a dark lump at the bottom */}
        <mesh position={[0, -0.22, 0.12]}><sphereGeometry args={[0.24, 16, 12]} /><Cel c="#3a3d46" /></mesh>
      </group>
      <ContactShadow pos={[0, 0.01, 0]} size={1.4} opacity={0.4} />
    </group>
  );
};

/** stilts on the plank holding the pack up high (the "on the roof" mistake) */
export const Stilts: React.FC<{ h: number; w?: number; d?: number }> = ({ h, w = 1.3, d = 1.0 }) => (
  <>{[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => <CBox key={a + ":" + b} s={[0.1, h, 0.1]} p={[a * w / 2, 0.55 + h / 2, b * d / 2]} c="#8a6a48" k="wood" />)}</>
);

// ---------- the motor: a N/S magnet inside a ring of copper coils ----------
/** rot(t): rotor angle (rad). phase(t): which coil is lit (continuous, 6 coils). glow(t): 0..1 overall coil brightness
 *  regen: coils glow green-blue (making current) instead of orange (being fed) */
export const MotorOld: React.FC<{ pos?: V3; s?: number; rot?: N; phase?: N; glow?: N; regen?: boolean; housing?: boolean; rotY?: number }> = ({
  pos = [0, 0, 0], s = 1, rot = 0, phase = -1, glow = 0, regen = false, housing = true, rotY = 0,
}) => {
  const t = useT();
  const r = num(rot, t), ph = num(phase, t), gl = Math.max(0, Math.min(1, num(glow, t)));
  const n = 6;
  return (
    <group position={pos} scale={s} rotation={[0, rotY, 0]}>
      {housing ? <>
        {/* open-front housing: back plate + outer ring */}
        <CCyl r={1.55} h={0.2} p={[0, 0, -0.45]} rot={[Math.PI / 2, 0, 0]} c="#4a5060" metal={0.5} />
        <mesh rotation={[0, 0, 0]} castShadow><torusGeometry args={[1.55, 0.16, 12, 48]} /><Cel c="#6a7282" metal={0.5} /></mesh>
        {/* 6 radial lugs on the outer ring (top, bottom and the four diagonals) */}
        {[0, 1, 2, 3, 4, 5].map((i) => { const la = Math.PI / 6 + (i * Math.PI) / 3; return <CBox key={"f" + i} s={[0.42, 0.34, 0.62]} p={[Math.cos(la) * 1.78, Math.sin(la) * 1.78, -0.12]} r={[0, 0, la]} c="#5d6573" metal={0.55} rough={0.45} />; })}
        <CBox s={[1.6, 0.3, 1.2]} p={[0, -1.85, -0.2]} c="#3a4250" />
        <MotorHousing pos={[0, -0.15, -1.9]} s={3.1} />
      </> : null}
      {/* coils */}
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + Math.PI / 2;
        const d = ph < 0 ? 0 : Math.max(0, 1 - Math.abs(((((ph - i) % n) + n + n / 2) % n) - n / 2) * 1.1);
        const lit = Math.max(gl * 0.35, d * gl);
        const e = "#ffbe44"; // warm gold when the coil carries current
        const halo = regen ? "#38bdf8" : "#ffbe44"; // electric cyan when charging the battery
        return <group key={i} position={[Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0]} rotation={[0, 0, a]}>
          <CBox s={[0.42, 0.36, 0.5]} c="#d9903a" e={lit > 0.05 ? e : undefined} ei={lit * 2.6} metal={0.55} rough={0.4} />
          {[-0.16, -0.08, 0, 0.08, 0.16].map((x) => <CBox key={x} s={[0.035, 0.4, 0.54]} p={[x, 0, 0]} c="#b8702c" e={lit > 0.05 ? e : undefined} ei={lit * 2.2} />)}
          {lit > 0.3 ? <GlowBulb p={[0.0, 0, 0.35]} r={0.01} c={halo} intensity={4 * lit} dist={2.5} halo={0.4 * lit} /> : null}
        </group>;
      })}
      {/* rotor: N (red) / S (blue) disc on the shaft */}
      <group rotation={[0, 0, r + Math.PI / 2]}>
        <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.78, 0.78, 0.34, 40, 1, false, 0, Math.PI]} /><Cel c="#e0453a" /></mesh>
        <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.78, 0.78, 0.34, 40, 1, false, Math.PI, Math.PI]} /><Cel c="#3a8ee0" /></mesh>
        <RotorLetters />
      </group>
      <CCyl r={0.12} h={1.6} p={[0, 0, 0.3]} rot={[Math.PI / 2, 0, 0]} c="#c9ced8" metal={0.7} />
    </group>
  );
};
const RotorLetters: React.FC = () => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#ffffff"; g.font = "bold 92px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("N", 128, 62); g.fillText("S", 128, 196);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  }, []);
  return <mesh position={[0, 0, 0.2]} rotation={[0, 0, -Math.PI / 2]}><planeGeometry args={[1.5, 1.5]} /><meshBasicMaterial map={tex} transparent toneMapped={false} /></mesh>;
};

/** the detailed motor (mech.tsx); same props as before, `housing` kept for compatibility */
export const Motor: React.FC<{ pos?: V3; s?: number; rot?: N; phase?: N; glow?: N; regen?: boolean; housing?: boolean; rotY?: number; box?: boolean }> = ({ housing: _h, ...p }) => <MotorPro {...p} />;

// ---------- brake disc (close-up) ----------
export const BrakeDisc: React.FC<{ pos?: V3; s?: number; heat?: N; squeeze?: N; spin?: N }> = ({ pos = [0, 0, 0], s = 1, heat = 0, squeeze = 0, spin = 0 }) => {
  const t = useT();
  const h = Math.max(0, Math.min(1, num(heat, t))), sq = Math.max(0, Math.min(1, num(squeeze, t)));
  const hot = h > 0.05 ? new THREE.Color("#3a3d46").lerp(new THREE.Color("#ff5a1a"), h).getStyle() : undefined;
  return (
    <group position={pos} scale={s}>
      <group position={[0, -1.3, 0]}><Model name="brake" rot={[0, -Math.PI / 2, 0]} s={2.6} /></group>
      <group rotation={[0, 0, num(spin, t)]} visible={false}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[1.3, 1.3, 0.14, 48]} /><Cel c="#9aa0aa" metal={0.7} rough={0.35} emissive={hot} ei={h * 1.8} /></mesh>
        {Array.from({ length: 12 }).map((_, i) => <mesh key={i} position={[Math.cos(i * Math.PI / 6) * 0.95, Math.sin(i * Math.PI / 6) * 0.95, 0.075]}><circleGeometry args={[0.06, 10]} /><meshBasicMaterial color="#2a2c34" /></mesh>)}
        <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.45, 0.45, 0.06, 32]} /><Cel c="#6a7282" metal={0.6} /></mesh>
      </group>
      {/* caliper on top, pads squeeze in */}
      <group position={[0, 1.05, 0]} visible={false}>
        <CBox s={[0.9, 0.5, 0.62]} c="#f2c230" />
        {[-1, 1].map((sd) => <CBox key={sd} s={[0.7, 0.32, 0.08]} p={[0, -0.1, sd * (0.18 - 0.08 * sq)]} c="#3a2a22" e={h > 0.3 ? "#ff6a20" : undefined} ei={h} />)}
      </group>
      {h > 0.05 ? <mesh position={[0, 0, 0.12]} layers={LAYER_FX}><ringGeometry args={[0.55, 1.25, 48]} /><meshBasicMaterial color="#ff5a1a" transparent opacity={0.55 * h} toneMapped={false} /></mesh> : null}
      {h > 0.25 ? <GlowBulb p={[0, 0.6, 0.5]} r={0.01} c="#ff6a20" intensity={8 * h} dist={4} halo={0.7 * h} /> : null}
    </group>
  );
};

/** the reference's brake close-up: the car's own wheel cut in half, the disc and a yellow caliper inside, glowing with heat */
export const BrakeWheel: React.FC<{ pos?: V3; s?: number; heat?: N; spin?: N }> = ({ pos = [0, 0, 0], s = 1, heat = 0, spin = 0 }) => {
  const t = useT();
  const h = Math.max(0, Math.min(1, num(heat, t)));
  // sits exactly where the car's own front-right wheel is (that wheel is hidden): half tyre + rim, and behind the
  // spokes the disc with its yellow caliper, scaled to the rim (disc Ø ≈ 0.42 m inside a 0.72 m wheel)
  return <group position={pos} scale={s}>
    <group rotation={[0, -Math.PI / 2, 0]}>
      <group rotation={[num(spin, t), 0, 0]}><Model name="wheel_half" /></group>
      <group position={[-0.07, -0.21, 0]} scale={0.43}><Model name="brake" /></group>
      {/* heat: a glowing ring on the disc face, inside the wheel (depth-tested, the tyre half still covers it) */}
      {h > 0.05 ? <mesh position={[-0.05, 0, 0]} rotation={[0, Math.PI / 2, 0]}><ringGeometry args={[0.09, 0.2, 40]} /><meshBasicMaterial color="#ff5a1a" transparent opacity={0.75 * h} toneMapped={false} /></mesh> : null}
    </group>
    {h > 0.3 ? <GlowBulb p={[0, 0, -0.02]} r={0.01} c="#ff6a20" intensity={3 * h} dist={1.2} halo={0.18 * h} /> : null}
  </group>;
};


// ---------- cutaway chassis: pack on the floor, motor at the rear axle, cable motor → pack ----------
/** flow(t): current dots along the cable (+1 = motor → pack, i.e. recharging; -1 = pack → motor) */
export const Chassis: React.FC<{ pos?: V3; spin?: N; rot?: N; glow?: N; flow?: number; regen?: boolean; wheels?: boolean }> = ({ pos = [0, 0, 0], spin = 0, rot = 0, glow = 0, flow = 0, regen = false, wheels = true }) => {
  const t = useT();
  const sp = num(spin, t);
  const motorP: V3 = [-1.0, 0.72, 0.0];
  const packP: V3 = [0.6, 0.42, 0];
  return (
    <group position={pos}>
      <CBox s={[4.2, 0.12, 1.7]} p={[0, 0.36, 0]} c="#8a93a3" metal={0.5} />
      <Pack pos={packP} size={[2.4, 0.22, 1.4]} />
      {wheels ? [[-1.45, 1], [-1.45, -1], [1.5, 1], [1.5, -1]].map(([x, sd]) => <group key={x + ":" + sd} position={[x, 0.33, sd * 1.0]}><CarWheel r={0.33} w={0.22} spin={sp} /></group>) : null}
      <CCyl r={0.05} h={2.1} p={[-1.45, 0.33, 0]} rot={[Math.PI / 2, 0, 0]} c="#c9ced8" metal={0.7} />
      <CCyl r={0.05} h={2.1} p={[1.5, 0.33, 0]} rot={[Math.PI / 2, 0, 0]} c="#c9ced8" metal={0.7} />
      <Motor box={false} pos={motorP} s={0.27} rot={rot} phase={(x) => num(rot, x) * 6 / (Math.PI * 2)} glow={glow} regen={regen} />
      {/* cable */}
      <CableFlow a={[-0.6, 1.1, 0.35]} b={[-0.3, 0.75, 0.6]} c={[-0.5, 0.66, 0.6]} flow={flow} />
    </group>
  );
};
const CableFlow: React.FC<{ a: V3; b: V3; c: V3; flow: number }> = ({ a, b, c, flow }) => {
  const t = useT();
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b), new THREE.Vector3(...c)), [a, b, c]);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 16, 0.035, 8, false), [curve]);
  return <>
    <mesh geometry={tube}><Cel c="#f07a2a" /></mesh>
    {flow !== 0 ? Array.from({ length: 5 }).map((_, i) => {
      const u = ((t * 0.9 * flow + i / 5) % 1 + 1) % 1;
      const p = curve.getPoint(u);
      return <mesh key={i} position={p} layers={LAYER_FX}><sphereGeometry args={[0.05, 8, 6]} /><meshBasicMaterial color={flow > 0 ? "#7dff9a" : "#ffd24a"} toneMapped={false} /></mesh>;
    }) : null}
  </>;
};

/** a glowing arrow running along a straight line (current / rotation hints), in world space */
export const FlowLine: React.FC<{ a: V3; b: V3; color?: string; n?: number; speed?: number; r?: number }> = ({ a, b, color = "#7dff9a", n = 7, speed = 0.8, r = 0.07 }) => {
  const t = useT();
  return <>{Array.from({ length: n }).map((_, i) => {
    const u = ((t * speed + i / n) % 1 + 1) % 1;
    const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    return <mesh key={i} position={p} layers={LAYER_FX}><sphereGeometry args={[r, 10, 8]} /><meshBasicMaterial color={color} toneMapped={false} transparent opacity={Math.sin(u * Math.PI)} /></mesh>;
  })}</>;
};

// ---------- bike with a dynamo (the "it costs effort to make current" analogy) ----------
export const DynamoBike: React.FC<{ pos?: V3; s?: number; spin?: N; light?: N }> = ({ pos = [0, 0, 0], s = 1, light = 0 }) => {
  const t = useT();
  const li = Math.max(0, Math.min(1, num(light, t)));
  // downloaded bicycle (nayem, CC-BY) + a dynamo on the rear tyre and a lamp on the handlebar
  return (
    <group position={pos} scale={s}>
      <Model name="bike" tint="#3f7fd8" />
      <CCyl r={0.06} h={0.2} p={[-0.62, 0.72, 0.1]} c="#c9ced8" metal={0.6} />
      <group position={[0.72, 0.95, 0]}>
        <CCyl r={0.08} h={0.14} rot={[0, 0, Math.PI / 2]} c="#2a2c34" />
        <mesh position={[0.08, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.07, 16]} />{li > 0.05 ? <Glow c="#fff2b0" opacity={li} /> : <Cel c="#e8e4d8" />}</mesh>
        {li > 0.2 ? <GlowBulb p={[0.25, 0, 0]} r={0.01} c="#fff2b0" intensity={10 * li} dist={6} halo={0.8 * li} /> : null}
      </group>
    </group>
  );
};

// ---------- gearbox: a small pinion drives a big wheel (curved arrows show the turning) ----------
const gearCache = new Map<string, THREE.ExtrudeGeometry>();
const gearGeo = (r: number, teeth: number, th: number, holes: number) => {
  const key = `${r}:${teeth}:${th}:${holes}`;
  if (gearCache.has(key)) return gearCache.get(key)!;
  const sh = new THREE.Shape();
  const td = r * 0.11, steps = teeth * 4;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2, q = i % 4, rr = q === 1 || q === 2 ? r : r - td;
    if (i === 0) sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const hub = new THREE.Path(); hub.absarc(0, 0, r * 0.12, 0, Math.PI * 2, true); sh.holes.push(hub);
  for (let i = 0; i < holes; i++) { const a = (i / holes) * Math.PI * 2; const h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.17, 0, Math.PI * 2, true); sh.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -th / 2); gearCache.set(key, g); return g;
};
/** curved 3D arrow in the x-y plane: an arc of radius r from a0 to a1 (rad) with a cone head */
const ArcArrow: React.FC<{ r: number; a0: number; a1: number; color: string; th?: number }> = ({ r, a0, a1, color, th = 0.05 }) => {
  const dir = Math.sign(a1 - a0);
  return <group>
    <mesh rotation={[0, 0, Math.min(a0, a1)]} layers={LAYER_FX}><torusGeometry args={[r, th, 8, 40, Math.abs(a1 - a0)]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
    <mesh position={[Math.cos(a1) * r, Math.sin(a1) * r, 0]} rotation={[0, 0, a1 + (dir > 0 ? 0 : Math.PI)]} layers={LAYER_FX}><coneGeometry args={[th * 2.6, th * 5, 14]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
  </group>;
};
/** big bronze wheel + small steel pinion, meshing on the x axis. rot(t) = pinion angle; ratio = teeth ratio */
export const GearPair: React.FC<{ pos?: V3; s?: number; rot?: N; ratio?: number; arrows?: boolean }> = ({ pos = [0, 0, 0], s = 1, rot = 0, ratio = 3, arrows = true }) => {
  const t = useT();
  const a = num(rot, t);
  const R = 1.2, r = R / ratio;
  return <group position={pos} scale={s}>
    <group position={[-r * 0.98, 0, 0]} rotation={[0, 0, -a / ratio]}><mesh geometry={gearGeo(R, 36, 0.18, 5)} castShadow><Cel c="#c47a3c" metal={0.55} rough={0.42} /></mesh></group>
    <group position={[R * 0.98, 0, 0.0]} rotation={[0, 0, a]}><mesh geometry={gearGeo(r, 12, 0.22, 0)} castShadow><Cel c="#c9ced8" metal={0.75} rough={0.3} /></mesh></group>
    <CCyl r={0.06} h={0.5} p={[-r * 0.98, 0, 0]} rot={[Math.PI / 2, 0, 0]} c="#8a8d96" metal={0.7} />
    <CCyl r={0.05} h={0.5} p={[R * 0.98, 0, 0]} rot={[Math.PI / 2, 0, 0]} c="#8a8d96" metal={0.7} />
    {arrows ? <>
      <group position={[-r * 0.98, 0, 0.2]}><ArcArrow r={R * 0.85} a0={Math.PI * 0.95} a1={Math.PI * 0.2} color="#3ab4f2" th={0.06} /></group>
      <group position={[R * 0.98, 0, 0.25]}><ArcArrow r={r * 1.45} a0={-Math.PI * 0.6} a1={Math.PI * 0.6} color="#f2c230" th={0.045} /></group>
    </> : null}
  </group>;
};

// ---------- cutaway car: red shell cut open over the tubular chassis, springs, inverter box ----------
const Spring: React.FC<{ p: V3; h?: number }> = ({ p, h = 0.55 }) => (
  <group position={p}>{Array.from({ length: 7 }).map((_, i) => <mesh key={i} position={[0, i * (h / 7), 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.11, 0.022, 6, 18]} /><Cel c="#d6342c" /></mesh>)}
    <CCyl r={0.04} h={h + 0.1} p={[0, h / 2, 0]} c="#c9ced8" metal={0.7} /></group>
);
export const Inverter: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <CBox s={[0.7, 0.32, 0.5]} c="#d8dce4" metal={0.6} rough={0.35} />
    <Model name="heatsink" pos={[0, 0.16, 0]} s={0.95} />
    {[-0.2, 0, 0.2].map((x) => <CCyl key={x} r={0.04} h={0.12} p={[x, -0.05, 0.28]} rot={[Math.PI / 2, 0, 0]} c="#f07a2a" />)}
  </group>
);
export const CutawayCar: React.FC<{ pos?: V3; spin?: N; rot?: N; glow?: N; flow?: number; regen?: boolean }> = ({ pos = [0, 0, 0], ...rest }) => {
  const t = useT();
  return (
  <group position={pos}>
    {/* the downloaded sedan with its roof cut off at the belt line (Blender bisect, car_cut.glb) */}
    <CarGLB cut spin={-num(rest.spin ?? 0, t)} />
    <group scale={[0.92, 0.9, 0.95]}><Chassis {...rest} wheels={false} /></group>
    {[0.15, 0.95].map((x) => <group key={x} position={[x, 0.42, -0.42]}><CBox s={[0.55, 0.14, 0.55]} p={[0, 0.07, 0]} c="#e6e6ea" /><CBox s={[0.14, 0.62, 0.55]} p={[-0.27, 0.38, 0]} c="#e6e6ea" /></group>)}
    <Model name="coilover" pos={[-1.36, 0.22, 0.62]} s={0.95} /><Model name="coilover" pos={[1.59, 0.22, 0.62]} s={0.95} />
    <Inverter p={[-0.35, 0.95, 0.3]} s={0.85} />
  </group>
  );
};


// ---------- charging post + the blue-dashed cable to the car's rear ----------
export const ChargePost: React.FC<{ p: V3; to: V3 }> = ({ p, to }) => {
  const curve = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(p[0], p[1] + 1.0, p[2] + 0.1), new THREE.Vector3((p[0] + to[0]) / 2, 0.08, (p[2] + to[2]) / 2 + 0.4), new THREE.Vector3(...to)]), [p, to]);
  const segs = 22;
  return <>
    <group position={p}><Model name="charger" rot={[0, Math.PI / 2, 0]} /></group>
    {Array.from({ length: segs }).map((_, i) => {
      const a = curve.getPoint(i / segs), b = curve.getPoint((i + 1) / segs);
      const m = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      return <mesh key={i} position={m} quaternion={q}><cylinderGeometry args={[0.035, 0.035, len, 8]} /><Cel c={i % 2 ? "#2f7fd8" : "#23262e"} /></mesh>;
    })}
  </>;
};

// ---------- the tech room ----------
export { TechStage };
