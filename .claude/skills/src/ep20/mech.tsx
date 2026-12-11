// ep20 — mechanical parts, modelled in code at real scale (metres), maquette PBR materials (the world outline pass of
// the ep19 look draws their ink):
// - Bike20: road bike (front = +x, drive side = +z) with a REAL drivetrain: 42T chainring + 172 mm cranks, 9-speed
//   cassette 11–32T, a chain made of links that wraps the chainring and the active cog, a rear derailleur
//   (parallelogram + cage + two 11T jockey wheels) that follows the active cog, and the shift lever with its cable.
// - WorkStand: the repair stand that holds the bike by the seat post with the wheels off the ground.
// - Moto20: a naked motorcycle; the engine's side cover fades away to show the piston and the gearbox inside.
// - GearboxCore: the motorcycle gearbox (4 pairs always meshed, a sliding dog collar + fork, a clutch pack, oil).
import React, { useMemo } from "react";
import * as THREE from "three";
import { CBox, CCyl, Cel, Glow, GlowBulb } from "../engine/kit2";
import { ContactShadow } from "../engine/kit";
import type { V3 } from "../engine/Stage";
import { useT } from "../ep6/sets";

type N = number | ((t: number) => number);
const num = (v: N, t: number) => (typeof v === "function" ? v(t) : v);
const TAU = Math.PI * 2;
export const HI = "#ffd23f";   // highlight = the hook box yellow of the channel

// ---------- shared materials (metal parts opt out of the procedural surface) ----------
const mat = (o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(o); m.userData.surf = "none"; return m; };
const M = {
  rubber: () => mat({ color: "#1b1c20", roughness: 0.75 }),
  rubberDark: () => mat({ color: "#121316", roughness: 0.8 }),
  alloy: () => mat({ color: "#d7dbe2", roughness: 0.28, metalness: 0.85 }),
  chrome: () => mat({ color: "#eef1f5", roughness: 0.12, metalness: 1 }),
  steel: () => mat({ color: "#9aa3b0", roughness: 0.32, metalness: 0.8 }),
  darkSteel: () => mat({ color: "#4a515c", roughness: 0.38, metalness: 0.8 }),
  chain: () => mat({ color: "#8b929c", roughness: 0.3, metalness: 0.9 }),
  chainInner: () => mat({ color: "#5d636d", roughness: 0.35, metalness: 0.85 }),
  bronze: () => mat({ color: "#b8783a", roughness: 0.3, metalness: 0.85 }),
  black: () => mat({ color: "#1e2026", roughness: 0.45, metalness: 0.3 }),
};
const useMats = () => useMemo(() => Object.fromEntries(Object.entries(M).map(([k, f]) => [k, f()])) as Record<keyof typeof M, THREE.MeshStandardMaterial>, []);
const hiMat = (base: string, glow: number) => {
  const m = mat({ color: glow > 0.05 ? HI : base, roughness: 0.25, metalness: 0.7 });
  m.emissive = new THREE.Color(HI); m.emissiveIntensity = glow * 0.9; return m;
};

// ---------- sprocket / gear geometry with a bevel that scales with the part (real-size cogs are 2 mm thick) ----------
const cogCache = new Map<string, THREE.ExtrudeGeometry>();
/** n teeth, pitch radius rp, tooth module m (tip = rp + 0.9 m, root = rp − 1.1 m), thickness th. Tooth i is centred on angle i·2π/n. */
export const cogGeo = (n: number, rp: number, m: number, th: number, hole: number, windows = 0) => {
  const key = [n, rp, m, th, hole, windows].join(":");
  if (cogCache.has(key)) return cogCache.get(key)!;
  const s = TAU / n, tip = rp + 0.9 * m, root = rp - 1.1 * m;
  const sh = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a = i * s;
    const pts: [number, number][] = [[a - 0.5 * s, root], [a - 0.3 * s, root], [a - 0.16 * s, tip], [a + 0.16 * s, tip], [a + 0.3 * s, root]];
    pts.forEach(([ang, r], j) => { const x = Math.cos(ang) * r, y = Math.sin(ang) * r; if (i === 0 && j === 0) sh.moveTo(x, y); else sh.lineTo(x, y); });
  }
  sh.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, TAU, true); sh.holes.push(h);
  for (let i = 0; i < windows; i++) {
    const a = (i / windows) * TAU + 0.3, rv = (root + hole) / 2, rr = (root - hole) * 0.26;
    const w = new THREE.Path(); w.absarc(Math.cos(a) * rv, Math.sin(a) * rv, rr, 0, TAU, true); sh.holes.push(w);
  }
  const bev = Math.min(th * 0.25, m * 0.15);
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 1, curveSegments: 16 });
  g.translate(0, 0, -th / 2); g.computeVertexNormals(); cogCache.set(key, g); return g;
};

// ---------- tubes between two points ----------
const Tube: React.FC<{ a: V3; b: V3; r?: number; m: THREE.Material }> = ({ a, b, r = 0.022, m }) => {
  const { mid, len, q } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    return { mid: va.clone().add(vb).multiplyScalar(0.5), len: va.distanceTo(vb), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()) };
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]);
  return <mesh position={mid} quaternion={q} material={m} castShadow><cylinderGeometry args={[r, r, len, 12]} /></mesh>;
};

// =====================================================================================================
// Bike20
// =====================================================================================================
export const PITCH = 0.0127;                                   // chain pitch: 1/2 inch
export const rCog = (n: number) => PITCH / (2 * Math.sin(Math.PI / n));
export const CASSETTE = [32, 28, 24, 21, 19, 17, 15, 13, 11];  // index 0 = biggest (inner) … 8 = smallest (outer)
export const RING = 42;
export const CRANK = 0.172;
export const R_WHEEL = 0.34;
const COG_DZ = 0.0045;                                         // 4.5 mm between cogs
export const zCog = (i: number) => 0.028 + i * COG_DZ;          // drive side = +z
const Z_RING = zCog(4);
export const BIKE = { rear: [-0.52, R_WHEEL, 0] as V3, front: [0.55, R_WHEEL, 0] as V3, bb: [-0.02, 0.3, 0] as V3 };
const seatTop: V3 = [-0.16, 0.86, 0], headTop: V3 = [0.4, 0.86, 0], headBot: V3 = [0.44, 0.7, 0];
export const SHIFTER: V3 = [headTop[0] + 0.1, headTop[1] + 0.11, 0.2];
export const DERAILLEUR = (activo: number): V3 => [BIKE.rear[0] + 0.012, BIKE.rear[1] - rCogAt(activo) - 0.035, zCog(activo)];
export const rCogAt = (activo: number) => {
  const a = Math.max(0, Math.min(CASSETTE.length - 1, activo)), i0 = Math.floor(a), i1 = Math.min(CASSETTE.length - 1, i0 + 1);
  return rCog(CASSETTE[i0]) + (rCog(CASSETTE[i1]) - rCog(CASSETTE[i0])) * (a - i0);
};
/** wheel turns per crank turn in a gear (42 / teeth) */
export const ratio = (activo: number) => RING / CASSETTE[Math.round(Math.max(0, Math.min(8, activo)))];

/** convex hull of two circles = the chain path (counter-clockwise) */
const hull = (c: { x: number; y: number; r: number }[]) => {
  const pts: [number, number][] = [];
  c.forEach((k) => { for (let i = 0; i < 120; i++) { const a = (i / 120) * TAU; pts.push([k.x + Math.cos(a) * k.r, k.y + Math.sin(a) * k.r]); } });
  pts.sort((p, q) => (p[0] === q[0] ? p[1] - q[1] : p[0] - q[0]));
  const cr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [], up: [number, number][] = [];
  for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  lo.pop(); up.pop(); return lo.concat(up);
};

const Chain: React.FC<{ run: number; activo: number; glow: number; m: Record<keyof typeof M, THREE.MeshStandardMaterial> }> = ({ run, activo, glow, m }) => {
  const rT = rCogAt(activo);
  const path = hull([{ x: BIKE.bb[0], y: BIKE.bb[1], r: rCog(RING) }, { x: BIKE.rear[0], y: BIKE.rear[1], r: rT }]);
  const n = path.length, acc = [0];
  for (let i = 1; i <= n; i++) { const a = path[i - 1], b = path[i % n]; acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = acc[n], links = Math.round(L / PITCH), step = L / links;
  const plate = useMemo(() => new THREE.BoxGeometry(PITCH * 1.08, 0.0068, 0.0012), []);
  const pin = useMemo(() => new THREE.CylinderGeometry(0.0018, 0.0018, 0.0095, 8), []);
  const outer = useMemo(() => hiMat("#8b929c", 0), []);
  outer.color.set(glow > 0.05 ? HI : "#8b929c"); outer.emissiveIntensity = glow * 0.8;
  const zAt = (x: number) => { const k = Math.max(0, Math.min(1, (x - BIKE.bb[0]) / (BIKE.rear[0] - BIKE.bb[0]))); return Z_RING + (zCog(activo) - Z_RING) * k; };
  const items: React.ReactNode[] = [];
  for (let i = 0; i < links; i++) {
    let s = (((i * step + run) % L) + L) % L, lo = 0, hi = n;
    while (hi - lo > 1) { const md = (lo + hi) >> 1; if (acc[md] <= s) lo = md; else hi = md; }
    const a = path[lo], b = path[(lo + 1) % n], u = (s - acc[lo]) / Math.max(1e-9, acc[lo + 1] - acc[lo]);
    const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), z = zAt(x);
    const wide = i % 2 === 0 ? 0.0037 : 0.0028;   // outer / inner plates alternate
    items.push(<group key={i} position={[x, y, z]} rotation={[0, 0, ang]}>
      <mesh geometry={plate} material={i % 2 === 0 ? outer : m.chainInner} position={[0, 0, wide]} />
      <mesh geometry={plate} material={i % 2 === 0 ? outer : m.chainInner} position={[0, 0, -wide]} />
      <mesh geometry={pin} material={m.chrome} position={[PITCH / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]} />
    </group>);
  }
  return <group>{items}</group>;
};

const BikeWheel: React.FC<{ spin: number; m: Record<keyof typeof M, THREE.MeshStandardMaterial> }> = ({ spin, m }) => (
  <group rotation={[0, 0, spin]}>
    <mesh material={m.rubber} castShadow><torusGeometry args={[R_WHEEL, 0.014, 12, 64]} /></mesh>
    <mesh material={m.black}><torusGeometry args={[R_WHEEL - 0.022, 0.011, 8, 64]} /></mesh>
    {Array.from({ length: 24 }).map((_, i) => {
      const a = (i / 24) * TAU, sd = i % 2 ? 1 : -1;
      return <Tube key={i} a={[Math.cos(a + sd * 0.3) * 0.025, Math.sin(a + sd * 0.3) * 0.025, sd * 0.025]} b={[Math.cos(a) * (R_WHEEL - 0.03), Math.sin(a) * (R_WHEEL - 0.03), 0]} r={0.0012} m={m.chrome} />;
    })}
    <mesh material={m.alloy} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.018, 0.018, 0.1, 16]} /></mesh>
  </group>
);

export type BikeState = { crank: number; run: number; cassette: number; activo: number };
/** time-integrated drivetrain: the crank turns at `rpm`, the cog in use (activo(t)) decides how fast the wheel turns */
export const bikeAt = (t: number, activo: (t: number) => number, rpm = 90): BikeState => {
  const w = (rpm / 60) * TAU;                 // crank rad/s (drive side seen from +z: clockwise = negative)
  const crank = -w * t, run = crank * rCog(RING);
  let cassette = 0; const n = Math.max(1, Math.round(t * 30));
  for (let i = 0; i < n; i++) cassette += (-w * (t / n) * rCog(RING)) / rCogAt(activo(((i + 0.5) / n) * t));
  return { crank, run, cassette, activo: activo(t) };
};

export const Bike20: React.FC<{
  pos?: V3; rotY?: number; state: BikeState; frame?: string;
  glowCog?: number; glowChain?: number; glowDerailleur?: number; glowShifter?: number; glowRing?: number; lever?: number;
}> = ({ pos = [0, 0, 0], rotY = 0, state, frame = "#2a5fd0", glowCog = 0, glowChain = 0, glowDerailleur = 0, glowShifter = 0, glowRing = 0, lever = 0 }) => {
  const m = useMats();
  const paint = useMemo(() => mat({ color: frame, roughness: 0.3, metalness: 0.55 }), [frame]);
  const white = useMemo(() => mat({ color: "#f2f2ee", roughness: 0.35, metalness: 0.2 }), []);
  const ringMat = useMemo(() => hiMat("#c9ced8", 0), []);
  ringMat.color.set(glowRing > 0.05 ? HI : "#c9ced8"); ringMat.emissiveIntensity = glowRing * 0.8;
  const derMat = useMemo(() => hiMat("#2b2f37", 0), []);
  derMat.color.set(glowDerailleur > 0.05 ? HI : "#2b2f37"); derMat.emissiveIntensity = glowDerailleur * 0.9;
  const levMat = useMemo(() => hiMat("#2b2f37", 0), []);
  levMat.color.set(glowShifter > 0.05 ? HI : "#2b2f37"); levMat.emissiveIntensity = glowShifter * 0.9;
  const cogMats = useMemo(() => CASSETTE.map(() => hiMat("#c9ced8", 0)), []);
  const a = Math.max(0, Math.min(8, state.activo));
  cogMats.forEach((cm, i) => { const k = Math.max(0, 1 - Math.abs(i - a)) * glowCog; cm.color.set(k > 0.4 ? HI : "#c9ced8"); cm.emissiveIntensity = k * 0.9; });
  const { rear, front, bb } = BIKE;
  const der = DERAILLEUR(a);
  const cable = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(SHIFTER[0] - 0.01, SHIFTER[1] - 0.01, SHIFTER[2] - 0.02), new THREE.Vector3(headTop[0] + 0.04, headTop[1] - 0.02, 0.06),
    new THREE.Vector3(0.22, 0.52, 0.03), new THREE.Vector3(bb[0] + 0.02, bb[1] - 0.03, 0.03), new THREE.Vector3(-0.3, 0.33, 0.06),
    new THREE.Vector3(rear[0] + 0.04, rear[1] - 0.02, 0.08),
  ]), 64, 0.0025, 6, false), []);
  const cableMat = useMemo(() => mat({ color: "#22252c", roughness: 0.5 }), []);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <group position={rear}><BikeWheel spin={state.cassette} m={m} /></group>
      <group position={front}><BikeWheel spin={state.cassette} m={m} /></group>
      {/* frame */}
      <Tube a={seatTop} b={headTop} r={0.022} m={paint} />
      <Tube a={headBot} b={bb} r={0.026} m={paint} />
      <Tube a={seatTop} b={bb} r={0.022} m={paint} />
      {[-1, 1].map((sd) => <group key={sd}>
        <Tube a={[bb[0], bb[1], sd * 0.04]} b={[rear[0], rear[1], sd * 0.06]} r={0.012} m={paint} />
        <Tube a={[seatTop[0] + 0.02, seatTop[1] - 0.04, sd * 0.02]} b={[rear[0], rear[1], sd * 0.06]} r={0.011} m={paint} />
        <Tube a={[headBot[0], headBot[1], sd * 0.02]} b={[front[0], front[1], sd * 0.05]} r={0.014} m={white} />
      </group>)}
      <Tube a={headBot} b={headTop} r={0.03} m={white} />
      <Tube a={seatTop} b={[seatTop[0] - 0.03, seatTop[1] + 0.12, 0]} r={0.0135} m={m.chrome} />
      <mesh position={[seatTop[0] - 0.04, seatTop[1] + 0.15, 0]} scale={[1.6, 0.35, 0.72]} material={m.rubberDark} castShadow><sphereGeometry args={[0.09, 16, 10]} /></mesh>
      <Tube a={headTop} b={[headTop[0] + 0.02, headTop[1] + 0.1, 0]} r={0.015} m={m.chrome} />
      <Tube a={[headTop[0] + 0.02, headTop[1] + 0.1, 0]} b={[headTop[0] + 0.1, headTop[1] + 0.11, 0]} r={0.014} m={m.chrome} />
      <Tube a={[headTop[0] + 0.1, headTop[1] + 0.11, -0.22]} b={[headTop[0] + 0.1, headTop[1] + 0.11, 0.22]} r={0.012} m={m.chrome} />
      {[-1, 1].map((sd) => <mesh key={sd} material={m.rubberDark} position={[headTop[0] + 0.1, headTop[1] + 0.11, sd * 0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.017, 0.017, 0.1, 12]} /></mesh>)}
      {/* shift lever (right): clamp + body + a paddle that swings when you shift */}
      <group position={SHIFTER}>
        <mesh material={m.black} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.018, 0.018, 0.025, 14]} /></mesh>
        <mesh material={levMat} position={[0.02, -0.022, 0]}><boxGeometry args={[0.05, 0.03, 0.03]} /></mesh>
        <group position={[0.03, -0.035, 0]} rotation={[0, 0, -0.25 - lever * 0.6]}>
          <mesh material={levMat} position={[0.035, 0, 0]}><boxGeometry args={[0.07, 0.008, 0.014]} /></mesh>
        </group>
      </group>
      <mesh geometry={cable} material={cableMat} />
      {/* chainring + cranks + pedals (drive side +z), left crank on −z */}
      <group position={[bb[0], bb[1], Z_RING]} rotation={[0, 0, state.crank]}>
        <mesh geometry={cogGeo(RING, rCog(RING), 0.0035, 0.004, 0.035, 5)} material={ringMat} castShadow />
        <mesh material={m.black} position={[CRANK / 2, 0, 0.012]}><boxGeometry args={[CRANK + 0.02, 0.026, 0.012]} /></mesh>
        <group position={[CRANK, 0, 0.045]}>
          <mesh material={m.chrome} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.006, 0.006, 0.06, 8]} /></mesh>
          <mesh material={m.black} rotation={[0, 0, -state.crank]}><boxGeometry args={[0.09, 0.02, 0.07]} /></mesh>
        </group>
      </group>
      <group position={[bb[0], bb[1], -0.06]} rotation={[0, 0, state.crank + Math.PI]}>
        <mesh material={m.black} position={[CRANK / 2, 0, 0]}><boxGeometry args={[CRANK + 0.02, 0.026, 0.012]} /></mesh>
        <mesh material={m.black} position={[CRANK, 0, -0.04]} rotation={[0, 0, -(state.crank + Math.PI)]}><boxGeometry args={[0.09, 0.02, 0.07]} /></mesh>
      </group>
      <mesh material={m.darkSteel} position={[bb[0], bb[1], 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.02, 0.02, 0.13, 16]} /></mesh>
      {/* cassette: 9 cogs on the rear hub */}
      <group position={[rear[0], rear[1], 0]}>
        {CASSETTE.map((n, i) => <group key={i} position={[0, 0, zCog(i)]} rotation={[0, 0, state.cassette]}>
          <mesh geometry={cogGeo(n, rCog(n), 0.0033, 0.0022, 0.014, n > 20 ? 5 : 0)} material={cogMats[i]} castShadow />
        </group>)}
        <mesh material={m.darkSteel} position={[0, 0, zCog(4)]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.016, 0.016, 0.05, 16]} /></mesh>
      </group>
      <Chain run={state.run} activo={a} glow={glowChain} m={m} />
      {/* rear derailleur: hanger + parallelogram (it slides the cage across), cage with two jockey wheels */}
      <group>
        <mesh material={m.darkSteel} position={[rear[0] + 0.005, rear[1] - 0.025, 0.07]}><boxGeometry args={[0.02, 0.05, 0.008]} /></mesh>
        <Tube a={[rear[0] + 0.005, rear[1] - 0.045, 0.072]} b={[der[0] - 0.005, der[1] + 0.012, der[2] + 0.012]} r={0.007} m={derMat} />
        <Tube a={[rear[0] - 0.015, rear[1] - 0.05, 0.07]} b={[der[0] - 0.02, der[1] + 0.002, der[2] + 0.012]} r={0.006} m={derMat} />
        <group position={der}>
          <mesh material={derMat} position={[0.008, -0.03, 0.009]}><boxGeometry args={[0.03, 0.085, 0.003]} /></mesh>
          <mesh material={derMat} position={[0.008, -0.03, -0.009]}><boxGeometry args={[0.03, 0.085, 0.003]} /></mesh>
          {[0, -0.06].map((dy, k) => <group key={k} position={[0.004 + k * 0.008, dy, 0]} rotation={[0, 0, state.cassette * 2.6]}>
            <mesh geometry={cogGeo(11, rCog(11), 0.0028, 0.003, 0.004)} material={m.black} />
          </group>)}
        </group>
      </group>
    </group>
  );
};

/** the repair stand: tripod + post + clamp on the seat post (bike frame coords), bike lifted `lift` m */
export const WorkStand: React.FC<{ pos: V3; lift?: number }> = ({ pos, lift = 0.12 }) => {
  const m = useMats();
  const top: V3 = [seatTop[0] - 0.02, seatTop[1] + 0.05 + lift, -0.2];
  return <group position={pos}>
    {[0, 1, 2].map((i) => { const a = (i / 3) * TAU + 0.5; return <Tube key={i} a={[top[0], 0.25, top[2]]} b={[top[0] + Math.cos(a) * 0.42, 0.01, top[2] + Math.sin(a) * 0.42]} r={0.012} m={m.darkSteel} />; })}
    <Tube a={[top[0], 0.2, top[2]]} b={top} r={0.018} m={m.steel} />
    <Tube a={top} b={[top[0], top[1], -0.01]} r={0.014} m={m.steel} />
    <mesh position={[top[0], top[1], 0]} material={m.black}><boxGeometry args={[0.06, 0.06, 0.05]} /></mesh>
    <ContactShadow pos={[top[0], 0.01, top[2]]} size={1.0} opacity={0.3} />
  </group>;
};

// =====================================================================================================
// GearboxCore — model units (pairs on two shafts along x; centre distance 1.0); scale it into place
// =====================================================================================================
export const PAIRS: [number, number][] = [[13, 27], [16, 24], [19, 21], [22, 18]];
const MOD = 0.05;
export const PAIR_X = [-0.75, -0.25, 0.25, 0.75];
/** dog-collar x when it locks pair 1 (2nd gear) or pair 2 (3rd gear): it sits between them and slides 0.16 */
export const COLLAR_1 = -0.08, COLLAR_2 = 0.08;
export const GearboxCore: React.FC<{
  spin: number;            // input shaft angle (rad)
  active?: number;         // pair that drives (fractional while shifting)
  collar?: number;         // dog-collar x (model units)
  clutch?: number;         // 0 engaged … 1 disengaged (discs apart)
  oil?: number;            // 0..1 oil level
  shell?: number;          // casing opacity (1 = closed)
  showClutch?: boolean;
}> = ({ spin, active = 1, collar = COLLAR_1, clutch = 0, oil = 0, shell = 1, showClutch = false }) => {
  const m = useMats();
  const pairMats = useMemo(() => PAIRS.map(() => [hiMat("#b8783a", 0), hiMat("#9aa3b0", 0)]), []);
  pairMats.forEach(([a, b], i) => {
    const k = Math.max(0, 1 - Math.abs(i - active));
    a.color.set(k > 0.5 ? HI : "#b8783a"); a.emissiveIntensity = k * 0.7;
    b.color.set(k > 0.5 ? HI : "#9aa3b0"); b.emissiveIntensity = k * 0.7;
  });
  const shellMat = useMemo(() => mat({ color: "#5d6673", roughness: 0.45, metalness: 0.6, transparent: true }), []);
  shellMat.opacity = shell; shellMat.depthWrite = shell > 0.95; shellMat.visible = shell > 0.02;
  const oilMat = useMemo(() => mat({ color: "#e0a13a", roughness: 0.1, transparent: true, opacity: 0.38, depthWrite: false }), []);
  const collarMat = useMemo(() => hiMat("#3ab4f2", 0), []);
  collarMat.color.set("#3ab4f2"); collarMat.emissive = new THREE.Color("#3ab4f2"); collarMat.emissiveIntensity = 0.5;
  const yIn = 0.5, yOut = -0.5, W = 2.3, H = 2.6, D = 1.5;
  return (
    <group>
      {/* shafts */}
      {[yIn, yOut].map((y) => <mesh key={y} material={m.chrome} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.06, 0.06, W + 0.9, 20]} /></mesh>)}
      {/* 4 pairs, always meshed */}
      {PAIRS.map(([n1, n2], i) => {
        const s2 = TAU / n2, c = (Math.PI / 2 - s2 / 2) + (n1 / n2) * (-Math.PI / 2);
        const out = -(n1 / n2) * spin + c;
        return <group key={i} position={[PAIR_X[i], 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <group position={[0, yIn, 0]} rotation={[0, 0, spin]}><mesh geometry={cogGeo(n1, (MOD * n1) / 2, MOD, 0.16, 0.07)} material={pairMats[i][0]} castShadow /></group>
          <group position={[0, yOut, 0]} rotation={[0, 0, out]}><mesh geometry={cogGeo(n2, (MOD * n2) / 2, MOD, 0.16, 0.07, n2 > 20 ? 5 : 0)} material={pairMats[i][1]} castShadow /></group>
        </group>;
      })}
      {/* dog collar on the output shaft + its fork */}
      <group position={[collar, yOut, 0]}>
        <mesh material={collarMat} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.14, 28]} /></mesh>
        {Array.from({ length: 12 }).map((_, j) => { const an = ((j % 6) / 6) * TAU; return <mesh key={j} material={collarMat} position={[j < 6 ? 0.1 : -0.1, Math.cos(an) * 0.14, Math.sin(an) * 0.14]}><boxGeometry args={[0.07, 0.06, 0.06]} /></mesh>; })}
        {/* shift fork: an arm from the collar groove out to the fork rail, clear of the gears (radius ≤ 0.72) */}
        <mesh material={m.darkSteel} position={[0, 0, -0.5]}><boxGeometry args={[0.05, 0.05, 0.62]} /></mesh>
        <mesh material={m.darkSteel} position={[-collar, 0, -0.84]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, W, 10]} /></mesh>
      </group>
      {/* clutch pack on the input shaft, outside the casing (friction discs alternate with steel plates) */}
      {showClutch ? <group position={[-W / 2 - 0.35, yIn, 0]}>
        {Array.from({ length: 6 }).map((_, j) => <mesh key={j} material={j % 2 ? m.steel : m.bronze} position={[-0.25 + j * 0.07 - (j >= 3 ? 0 : clutch * 0.14), 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.55, 0.55, 0.04, 40]} /></mesh>)}
        <mesh material={m.darkSteel} position={[-0.35 - clutch * 0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.6, 0.6, 0.05, 40]} /></mesh>
      </group> : null}
      {/* oil + casing */}
      {oil > 0.01 ? <mesh material={oilMat} position={[0, -H / 2 + (H * oil) / 2, 0]}><boxGeometry args={[W - 0.04, H * oil, D - 0.04]} /></mesh> : null}
      <mesh material={shellMat} castShadow={shell > 0.95}><boxGeometry args={[W, H, D]} /></mesh>
    </group>
  );
};

/** wooden stand on the sidewalk (the ep19 language for "inside views") */
export const Stand: React.FC<{ p: V3; w?: number }> = ({ p, w = 1.2 }) => <>
  <CBox s={[w, 0.5, 0.8]} p={[p[0], p[1] + 0.25, p[2]]} c="#c29462" k="wood" />
  {[-1, 1].map((sd) => <CBox key={sd} s={[0.24, 0.18, 0.6]} p={[p[0] + sd * (w / 2 - 0.22), p[1] + 0.59, p[2]]} c="#b08250" k="wood" />)}
</>;

// =====================================================================================================
// Moto20 — naked motorcycle, front = +x, ground y = 0, ~2.1 m long
// =====================================================================================================
export const MOTO_ENGINE: V3 = [0.02, 0.42, 0];
export const Moto20: React.FC<{
  pos?: V3; spin?: number; engine?: number; cover?: number; gear?: number; collar?: number; color?: string; lamp?: number;
}> = ({ pos = [0, 0, 0], spin = 0, engine = 0, cover = 1, gear = 1, collar, color = "#d6342c", lamp = 0 }) => {
  const m = useMats();
  const paint = useMemo(() => mat({ color, roughness: 0.25, metalness: 0.45 }), [color]);
  const coverMat = useMemo(() => mat({ color: "#7d8693", roughness: 0.35, metalness: 0.75, transparent: true }), []);
  coverMat.opacity = cover; coverMat.depthWrite = cover > 0.95; coverMat.visible = cover > 0.02;
  const cylMat = useMemo(() => mat({ color: "#c9ced8", roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.25, depthWrite: false }), []);
  cylMat.opacity = 0.15 + 0.75 * cover;
  const R = 0.31, rear: V3 = [-0.72, R, 0], front: V3 = [0.74, R, 0];
  const wheel = (p: V3, disc: boolean) => <group position={p}>
    <mesh material={m.rubber} castShadow><torusGeometry args={[0.255, 0.055, 14, 48]} /></mesh>
    <group rotation={[0, 0, spin]}>
      <mesh material={m.black}><torusGeometry args={[0.205, 0.012, 8, 48]} /></mesh>
      {Array.from({ length: 5 }).map((_, i) => { const a = (i / 5) * TAU; return <mesh key={i} material={m.black} position={[Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0]} rotation={[0, 0, a - Math.PI / 2]}><boxGeometry args={[0.025, 0.2, 0.02]} /></mesh>; })}
      {disc ? <mesh material={m.steel} position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.15, 0.15, 0.006, 32]} /></mesh> : null}
      <mesh material={m.alloy} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.14, 16]} /></mesh>
    </group>
  </group>;
  // piston engine inside the cylinder (tilted forward): crank r 0.03, rod 0.1
  const crank = engine, cr = 0.03, rod = 0.1;
  const pinY = cr * Math.cos(crank), pinX = cr * Math.sin(crank);
  const py = pinY + Math.sqrt(rod * rod - pinX * pinX);
  const E = MOTO_ENGINE;
  return (
    <group position={pos}>
      {wheel(rear, false)}
      {wheel(front, true)}
      {/* fork, swingarm, frame spine */}
      {[-1, 1].map((sd) => <group key={sd}>
        <Tube a={[front[0], front[1], sd * 0.08]} b={[0.5, 0.95, sd * 0.08]} r={0.022} m={m.chrome} />
        <Tube a={[rear[0], rear[1], sd * 0.07]} b={[-0.18, 0.4, sd * 0.07]} r={0.025} m={m.darkSteel} />
      </group>)}
      <Tube a={[0.5, 0.95, 0]} b={[-0.25, 0.72, 0]} r={0.03} m={m.darkSteel} />
      <Tube a={[0.48, 0.9, 0]} b={[0.25, 0.32, 0]} r={0.025} m={m.darkSteel} />
      {/* tank, seat, tail, headlight, bar */}
      <mesh material={paint} position={[0.18, 0.86, 0]} scale={[1, 0.55, 0.62]} castShadow><sphereGeometry args={[0.24, 24, 16]} /></mesh>
      <CBox s={[0.42, 0.07, 0.24]} p={[-0.28, 0.8, 0]} c="#1e2026" />
      <CBox s={[0.26, 0.08, 0.16]} p={[-0.6, 0.84, 0]} r={[0, 0, 0.18]} c={color} k="gloss" />
      <group position={[0.6, 0.92, 0]}>
        <mesh material={m.black} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.075, 0.07, 20]} /></mesh>
        <mesh position={[0.036, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.068, 24]} />{lamp > 0.05 ? <Glow c="#fff6c8" /> : <Cel c="#e8eaee" rough={0.1} />}</mesh>
        {lamp > 0.2 ? <GlowBulb p={[0.15, 0, 0]} r={0.01} c="#fff2b0" intensity={6 * lamp} dist={4} halo={0.4 * lamp} /> : null}
      </group>
      <Tube a={[0.5, 1.02, -0.32]} b={[0.5, 1.02, 0.32]} r={0.014} m={m.chrome} />
      <Tube a={[0.5, 0.95, 0]} b={[0.5, 1.02, 0]} r={0.018} m={m.chrome} />
      {/* exhaust on the far side */}
      <Tube a={[0.12, 0.3, -0.12]} b={[-0.55, 0.42, -0.16]} r={0.03} m={m.chrome} />
      <mesh material={m.steel} position={[-0.66, 0.45, -0.16]} rotation={[0, 0, Math.PI / 2 - 0.2]}><cylinderGeometry args={[0.055, 0.05, 0.26, 18]} /></mesh>
      {/* ENGINE: crankcase (gearbox inside), cylinder with the piston, fins; the near side cover fades out */}
      <group position={E}>
        <group position={[-0.05, -0.02, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.1}>
          <GearboxCore spin={engine * 0.4} active={gear} collar={collar} shell={0} />
        </group>
        <mesh material={coverMat} position={[0, 0, 0]}><boxGeometry args={[0.34, 0.26, 0.26]} /></mesh>
        <group position={[0.12, 0.13, 0]} rotation={[0, 0, -0.3]}>
          <mesh material={cylMat} position={[0, 0.12, 0]}><cylinderGeometry args={[0.05, 0.05, 0.2, 24, 1, true]} /></mesh>
          {[0.05, 0.08, 0.11, 0.14, 0.17].map((y) => <mesh key={y} material={m.steel} position={[0, y, 0]}><boxGeometry args={[0.15, 0.008, 0.15]} /></mesh>)}
          <mesh material={m.alloy} position={[0, 0.1 + py - 0.09, 0]}><cylinderGeometry args={[0.044, 0.044, 0.05, 24]} /></mesh>
          <Tube a={[pinX, pinY - 0.09 + 0.1, 0]} b={[0, 0.1 + py - 0.09, 0]} r={0.008} m={m.steel} />
        </group>
      </group>
      <ContactShadow pos={[0, 0.01, 0]} size={2.4} opacity={0.35} />
    </group>
  );
};

export { useT, num };
export type { N };
