// ep20 — Moto20 v2: a real naked motorbike (≈ 2.1 m long, 17" wheels), modelled in code like a Blender maquette:
// sculpted tank / seat / tail (side-profile extrusions with big round bevels), curved tube frame, fork with triple
// clamps, swingarm + coil-over shock, cast 6-spoke wheels with discs and calipers, and a CLOSED engine block:
// crankcase, finned cylinder, head, radiator, exhaust. The right crankcase cover (`cover`) and the cylinder (`see`)
// fade out to show what is inside, in place: the gearbox (GearboxCore, shafts across the bike) with its clutch pack
// behind the round clutch cover, the piston on its rod — and the gearbox output sprocket drives the chain to the
// rear wheel (left side). Front = +x, ground y = 0, right side = +z (the side the camera sees).
import React, { useMemo } from "react";
import * as THREE from "three";
import { CBox } from "../engine/kit2";
import { ContactShadow } from "../engine/kit";
import type { V3 } from "../engine/Stage";
import { GearboxCore, COLLAR_1 } from "./mech";

const TAU = Math.PI * 2;
const mat = (o: THREE.MeshPhysicalMaterialParameters) => { const m = new THREE.MeshPhysicalMaterial(o); m.userData.surf = "none"; return m; };

// ---------- geometry helpers ----------
type P2 = [number, number];
/** sculpted side panel: a smooth TOP line (spline through `top`) closed by straight BOTTOM edges, extruded across
 *  the bike (z), centred, with a big round bevel → reads as one moulded piece, no wobbles */
const profileGeo = (top: P2[], bottom: P2[], depth: number, bevel: number) => {
  const sh = new THREE.Shape();
  sh.moveTo(top[0][0], top[0][1]);
  if (top.length > 2) sh.splineThru(top.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
  else sh.lineTo(top[1][0], top[1][1]);
  bottom.forEach(([x, y]) => sh.lineTo(x, y));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 48, steps: 1 });
  g.translate(0, 0, -depth / 2); g.computeVertexNormals(); return g;
};
const curveTube = (pts: V3[], r: number, closed = false, seg = 64) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, "catmullrom", 0.3), seg, r, 12, closed);
/** a straight round bar between two 3-D points */
const Rod: React.FC<{ a: V3; b: V3; r: number; m: THREE.Material }> = ({ a, b, r, m }) => {
  const { mid, len, q } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    return { mid: va.clone().add(vb).multiplyScalar(0.5), len: va.distanceTo(vb), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()) };
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]);
  return <mesh position={mid} quaternion={q} material={m} castShadow receiveShadow><cylinderGeometry args={[r, r, len, 16]} /></mesh>;
};
/** a flat bar (box) between two 3-D points, cross-section w × h */
const Bar: React.FC<{ a: V3; b: V3; w: number; h: number; m: THREE.Material }> = ({ a, b, w, h, m }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
  return <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} rotation={[0, -Math.atan2(dz, Math.hypot(dx, dy)) * 0, Math.atan2(dy, dx)]} material={m} castShadow receiveShadow>
    <boxGeometry args={[len, h, w]} />
  </mesh>;
};

// ---------- layout (metres) ----------
export const MOTO = {
  rear: [-0.7, 0.3, 0] as V3,
  front: [0.72, 0.3, 0] as V3,
  pivot: [-0.12, 0.42, 0] as V3,
  head: [0.47, 0.93, 0] as V3,           // top of the steering head
  engine: [0.08, 0.37, 0] as V3,          // crankcase centre (gearbox inside)
  cyl: [0.2, 0.5, 0] as V3,               // cylinder base (tilted forward)
};
const CYL_TILT = -0.45;
const BOX_S = 0.085;                       // GearboxCore scale inside the crankcase
const BOX_AT: V3 = [-0.02, 0.37, 0];
const OUT_SPROCKET: V3 = [BOX_AT[0], BOX_AT[1] - 0.5 * BOX_S, -0.135];

/** points of the moto (in its own frame) → world, for cameras and tags */
export const motoWorld = (at: V3, rotY: number, p: V3): V3 => {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  return [at[0] + p[0] * c + p[2] * s, at[1] + p[1], at[2] - p[0] * s + p[2] * c];
};

const useMotoMats = (paint: string) => useMemo(() => ({
  paint: mat({ color: paint, roughness: 0.22, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 }),
  black: mat({ color: "#1d1f24", roughness: 0.45, metalness: 0.25 }),
  seat: mat({ color: "#22252b", roughness: 0.8, sheen: 0.4 }),
  rubber: mat({ color: "#18191d", roughness: 0.85 }),
  frame: mat({ color: "#2e333c", roughness: 0.35, metalness: 0.7 }),
  case: mat({ color: "#4b525d", roughness: 0.35, metalness: 0.7 }),
  alloy: mat({ color: "#c9cfd8", roughness: 0.25, metalness: 0.9 }),
  chrome: mat({ color: "#f1f4f8", roughness: 0.08, metalness: 1 }),
  gold: mat({ color: "#d9a43a", roughness: 0.25, metalness: 0.9 }),
  disc: mat({ color: "#aeb5bf", roughness: 0.3, metalness: 0.95 }),
  spring: mat({ color: "#ffd23f", roughness: 0.3, metalness: 0.4 }),
  lens: mat({ color: "#fff7d6", roughness: 0.05, emissive: new THREE.Color("#fff2b0"), emissiveIntensity: 0 }),
  tail: mat({ color: "#ff3b30", roughness: 0.2, emissive: new THREE.Color("#ff2a20"), emissiveIntensity: 0.6 }),
  chain: mat({ color: "#5d636d", roughness: 0.35, metalness: 0.85 }),
  coverGlass: mat({ color: "#b8c0cb", roughness: 0.2, metalness: 0.75, transparent: true }),
  cylGlass: mat({ color: "#c3cad4", roughness: 0.25, metalness: 0.6, transparent: true }),
}), [paint]);

// ---------- wheel: tyre + cast 6-spoke rim + hub + disc(s) ----------
const Wheel: React.FC<{ p: V3; spin: number; wide?: number; discs: number[]; m: ReturnType<typeof useMotoMats>; rim: THREE.Material }> = ({ p, spin, wide = 1, discs, m, rim }) => (
  <group position={p}>
    <mesh material={m.rubber} scale={[1, 1, wide]} castShadow receiveShadow><torusGeometry args={[0.245, 0.058, 20, 64]} /></mesh>
    <group rotation={[0, 0, spin]}>
      <mesh material={rim} scale={[1, 1, wide]}><torusGeometry args={[0.188, 0.016, 10, 64]} /></mesh>
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * TAU;
        return <group key={i} rotation={[0, 0, a]}>
          <mesh material={rim} position={[0.118, 0.012, 0]} rotation={[0, 0, 0.12]} castShadow><boxGeometry args={[0.14, 0.018, 0.022]} /></mesh>
          <mesh material={rim} position={[0.118, -0.012, 0]} rotation={[0, 0, -0.12]} castShadow><boxGeometry args={[0.14, 0.018, 0.022]} /></mesh>
        </group>;
      })}
      <mesh material={rim} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.055, 0.15 * wide, 24]} /></mesh>
      {discs.map((z) => <group key={z} position={[0, 0, z]}>
        <mesh material={m.disc} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[z === 0 ? 0 : 0.15, z === 0 ? 0 : 0.15, 0.006, 40]} /></mesh>
        {Array.from({ length: 10 }).map((_, k) => <mesh key={k} material={m.black} position={[Math.cos((k / 10) * TAU) * 0.12, Math.sin((k / 10) * TAU) * 0.12, Math.sign(z) * 0.004]}><cylinderGeometry args={[0.008, 0.008, 0.002, 8]} /></mesh>)}
      </group>)}
    </group>
    <mesh material={m.alloy} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.02, 0.02, 0.26 * wide, 12]} /></mesh>
  </group>
);

export const Moto20: React.FC<{
  pos?: V3; rotY?: number; lean?: number; spin?: number;     // spin = wheel angle (rad), 0 when parked
  engine?: number;                                           // crank angle (rad): piston + gearbox turn with it
  cover?: number;                                            // right crankcase cover opacity (1 = closed)
  see?: number;                                              // cylinder opacity (1 = closed)
  gear?: number; collar?: number; clutch?: number;
  color?: string; lamp?: number;
}> = ({ pos = [0, 0, 0], rotY = 0, lean = -0.06, spin = 0, engine = 0, cover = 1, see = 1, gear = 1, collar = COLLAR_1, clutch = 0, color = "#d6342c", lamp = 0 }) => {
  const m = useMotoMats(color);
  m.coverGlass.opacity = cover; m.coverGlass.depthWrite = cover > 0.95; m.coverGlass.visible = cover > 0.02;
  m.cylGlass.opacity = see; m.cylGlass.depthWrite = see > 0.95;
  m.lens.emissiveIntensity = lamp * 1.4;
  const { rear, front, pivot, head } = MOTO;

  // --- bodywork (sculpted) ---
  const geo = useMemo(() => ({
    tank: profileGeo([[0.4, 0.83], [0.39, 0.95], [0.3, 1.03], [0.12, 1.06], [-0.03, 1.0], [-0.09, 0.9]], [[0.0, 0.82], [0.2, 0.8]], 0.24, 0.06),
    shroud: profileGeo([[0.42, 0.64], [0.48, 0.84]], [[0.37, 0.87], [0.3, 0.74]], 0.012, 0.015),
    seat: profileGeo([[-0.06, 0.87], [-0.11, 0.935], [-0.32, 0.925], [-0.44, 0.962], [-0.62, 0.955], [-0.645, 0.91]], [[-0.4, 0.875]], 0.2, 0.035),
    tail: profileGeo([[-0.36, 0.845], [-0.58, 0.895], [-0.77, 0.93], [-0.79, 0.885]], [[-0.6, 0.8], [-0.42, 0.76]], 0.12, 0.03),
    side: profileGeo([[-0.06, 0.84], [-0.36, 0.84]], [[-0.3, 0.7], [-0.1, 0.68]], 0.22, 0.02),
    fender: (() => { const g = new THREE.TorusGeometry(0.355, 0.03, 10, 40, 1.6); g.rotateZ(0.55); g.scale(1, 1, 2.4); return g; })(),
    hugger: (() => { const g = new THREE.TorusGeometry(0.355, 0.028, 10, 32, 1.1); g.rotateZ(1.55); g.scale(1, 1, 2.2); return g; })(),
    // curved frame spars (both sides), down tubes, subframe
    spar: [0.13, -0.13].map((z) => curveTube([[head[0] - 0.02, head[1] - 0.03, z * 0.3], [0.3, 0.86, z], [0.06, 0.78, z * 1.1], [-0.1, 0.6, z], [pivot[0], pivot[1], z * 0.95]], 0.024)),
    down: [0.07, -0.07].map((z) => curveTube([[head[0] - 0.01, head[1] - 0.1, z * 0.4], [0.4, 0.6, z], [0.33, 0.32, z], [0.24, 0.26, z]], 0.018)),
    sub: [0.1, -0.1].map((z) => curveTube([[-0.06, 0.74, z], [-0.35, 0.82, z], [-0.62, 0.86, z * 0.7]], 0.014)),
    // exhaust: two headers from the head, under the engine, up to the muffler on the right
    pipes: [0.05, -0.05].map((z) => curveTube([[0.33, 0.68, z], [0.39, 0.52, z], [0.37, 0.27, z * 0.6], [0.2, 0.14, 0.02], [-0.05, 0.15, 0.08], [-0.22, 0.23, 0.15]], 0.021, false, 80)),
    // coil spring of the rear shock
    spring: (() => { const pts: V3[] = []; for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * TAU * 7; pts.push([Math.cos(a) * 0.035, t * 0.2, Math.sin(a) * 0.035]); } return curveTube(pts, 0.006, false, 240); })(),
  }), [head[0], head[1], pivot[0], pivot[1]]);

  // final-drive chain: front sprocket on the gearbox output, rear sprocket on the wheel (left side)
  const chain = useMemo(() => {
    // convex hull of the two sprockets = the chain loop
    const circ = [{ x: OUT_SPROCKET[0], y: OUT_SPROCKET[1], r: 0.047 }, { x: rear[0], y: rear[1], r: 0.112 }];
    const pts: [number, number][] = [];
    circ.forEach((c) => { for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; pts.push([c.x + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r]); } });
    pts.sort((p, q) => (p[0] === q[0] ? p[1] - q[1] : p[0] - q[0]));
    const cr = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo: P2[] = [], up: P2[] = [];
    for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    lo.pop(); up.pop();
    const loop = lo.concat(up).filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y, OUT_SPROCKET[2]] as V3);
    return curveTube(loop, 0.007, true, 200);
  }, []);

  // piston inside the tilted cylinder: crank r 0.032, rod 0.11
  const cr = 0.032, rod = 0.11, px = cr * Math.sin(engine), py = cr * Math.cos(engine) + Math.sqrt(rod * rod - px * px);
  const outSpin = -(engine * 0.4) * (13 / 27);

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <group rotation={[lean, 0, 0]}>
        {/* wheels */}
        <Wheel p={rear} spin={spin} wide={1.3} discs={[0.09]} m={m} rim={m.black} />
        <Wheel p={front} spin={spin} discs={[0.075, -0.075]} m={m} rim={m.black} />
        {/* front: fork legs (gold lower sliders), triple clamps, calipers, fender */}
        {[0.085, -0.085].map((z) => <group key={z}>
          <Rod a={[front[0], front[1], z]} b={[0.6, 0.62, z]} r={0.024} m={m.gold} />
          <Rod a={[0.6, 0.62, z]} b={[head[0] + 0.02, head[1] + 0.04, z]} r={0.02} m={m.chrome} />
          <CBox s={[0.06, 0.09, 0.03]} p={[front[0] - 0.12, front[1] + 0.06, z * 1.12]} r={[0, 0, -0.6]} c="#d9a43a" k="metal" />
        </group>)}
        <CBox s={[0.07, 0.03, 0.24]} p={[0.52, 0.8, 0]} r={[0, 0, 0.36]} c="#2e333c" k="metal" />
        <CBox s={[0.07, 0.03, 0.24]} p={[head[0] + 0.02, head[1] + 0.03, 0]} r={[0, 0, 0.36]} c="#2e333c" k="metal" />
        <mesh geometry={geo.fender} material={m.paint} position={front} castShadow />
        {/* steering head, bars, grips, mirrors, clocks, headlight */}
        <Rod a={[head[0] + 0.05, head[1] - 0.14, 0]} b={[head[0] - 0.01, head[1] + 0.02, 0]} r={0.034} m={m.frame} />
        <Rod a={[head[0] - 0.02, head[1] + 0.1, -0.33]} b={[head[0] - 0.02, head[1] + 0.1, 0.33]} r={0.012} m={m.chrome} />
        {[0.31, -0.31].map((z) => <group key={z}>
          <mesh material={m.rubber} position={[head[0] - 0.02, head[1] + 0.1, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.019, 0.019, 0.11, 14]} /></mesh>
          <Rod a={[head[0] - 0.02, head[1] + 0.1, z * 0.75]} b={[head[0] - 0.05, head[1] + 0.25, z * 0.85]} r={0.006} m={m.chrome} />
          <mesh material={m.black} position={[head[0] - 0.05, head[1] + 0.27, z * 0.87]} scale={[0.4, 0.6, 1]}><sphereGeometry args={[0.055, 16, 10]} /></mesh>
        </group>)}
        <Rod a={[head[0] - 0.02, head[1] + 0.02, 0]} b={[head[0] - 0.02, head[1] + 0.1, 0]} r={0.016} m={m.chrome} />
        <CBox s={[0.08, 0.06, 0.12]} p={[head[0] + 0.05, head[1] + 0.1, 0]} r={[0, 0, 0.35]} c="#1d1f24" />
        {[0.085, -0.085].map((z) => <Rod key={"hb" + z} a={[0.545, 0.87, z]} b={[0.63, 0.88, z * 0.6]} r={0.009} m={m.black} />)}
        <group position={[0.67, 0.88, 0]}>
          <mesh material={m.black} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.088, 0.075, 0.1, 32]} /></mesh>
          <mesh material={m.chrome} position={[0.05, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.083, 0.008, 8, 40]} /></mesh>
          <mesh material={m.lens} position={[0.052, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.078, 40]} /></mesh>
        </group>
        {/* frame */}
        {geo.spar.map((g, i) => <mesh key={"s" + i} geometry={g} material={m.frame} castShadow />)}
        {geo.down.map((g, i) => <mesh key={"d" + i} geometry={g} material={m.frame} castShadow />)}
        {geo.sub.map((g, i) => <mesh key={"u" + i} geometry={g} material={m.frame} castShadow />)}
        {/* bodywork */}
        <mesh geometry={geo.tank} material={m.paint} castShadow receiveShadow />
        <mesh material={m.chrome} position={[0.14, 1.06, 0]}><cylinderGeometry args={[0.035, 0.035, 0.03, 24]} /></mesh>
        {[0.15, -0.15].map((z) => <mesh key={z} geometry={geo.shroud} material={m.paint} position={[0, 0, z]} castShadow />)}
        <mesh geometry={geo.seat} material={m.seat} castShadow receiveShadow />
        <mesh geometry={geo.tail} material={m.paint} castShadow />
        <mesh geometry={geo.side} material={m.black} castShadow />
        <mesh material={m.tail} position={[-0.79, 0.9, 0]}><boxGeometry args={[0.02, 0.03, 0.09]} /></mesh>
        <mesh geometry={geo.hugger} material={m.black} position={rear} />
        {/* swingarm (both sides) + coil-over shock */}
        {[0.11, -0.11].map((z) => <Bar key={z} a={[pivot[0], pivot[1], z]} b={[rear[0], rear[1], z]} w={0.035} h={0.06} m={m.alloy} />)}
        <Rod a={[pivot[0], pivot[1], -0.13]} b={[pivot[0], pivot[1], 0.13]} r={0.022} m={m.alloy} />
        <group position={[-0.33, 0.39, 0]} rotation={[0, 0, -0.4]}>
          <group position={[0, 0.04, 0]}><mesh geometry={geo.spring} material={m.spring} castShadow /></group>
          <mesh material={m.black} position={[0, 0.17, 0]}><cylinderGeometry args={[0.022, 0.022, 0.34, 16]} /></mesh>
          <mesh material={m.alloy} position={[0, 0.27, 0]}><cylinderGeometry args={[0.03, 0.03, 0.05, 16]} /></mesh>
          <mesh material={m.alloy} position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.016, 0.016, 0.06, 12]} /></mesh>
        </group>
        {/* footpegs, brake + gear pedals, side stand (left, down) */}
        {[0.17, -0.17].map((z) => <Rod key={z} a={[-0.15, 0.33, z * 0.75]} b={[-0.15, 0.33, z]} r={0.012} m={m.alloy} />)}
        <Bar a={[-0.12, 0.32, 0.15]} b={[0.06, 0.26, 0.15]} w={0.012} h={0.02} m={m.alloy} />
        <Bar a={[-0.12, 0.32, -0.15]} b={[0.04, 0.36, -0.15]} w={0.012} h={0.02} m={m.alloy} />
        <Rod a={[-0.06, 0.28, -0.12]} b={[0.04, 0.02, -0.3]} r={0.012} m={m.frame} />

        {/* ===== ENGINE ===== */}
        {/* crankcase: closed on the left, top, bottom, front and back; the right side is the fading cover */}
        <CBox s={[0.44, 0.24, 0.02]} p={[MOTO.engine[0], MOTO.engine[1], -0.13]} c="#4b525d" k="metal" />
        <CBox s={[0.44, 0.02, 0.28]} p={[MOTO.engine[0], MOTO.engine[1] + 0.12, 0]} c="#4b525d" k="metal" />
        <CBox s={[0.44, 0.02, 0.28]} p={[MOTO.engine[0], MOTO.engine[1] - 0.12, 0]} c="#3d434d" k="metal" />
        <CBox s={[0.02, 0.24, 0.28]} p={[MOTO.engine[0] + 0.22, MOTO.engine[1], 0]} c="#4b525d" k="metal" />
        <CBox s={[0.02, 0.24, 0.28]} p={[MOTO.engine[0] - 0.22, MOTO.engine[1], 0]} c="#4b525d" k="metal" />
        <group position={[BOX_AT[0], BOX_AT[1], BOX_AT[2]]} rotation={[0, Math.PI / 2, 0]} scale={BOX_S}>
          <GearboxCore spin={engine * 0.4} active={gear} collar={collar} clutch={clutch} shell={0} showClutch />
        </group>
        <mesh material={m.coverGlass} position={[MOTO.engine[0], MOTO.engine[1], 0.142]}><boxGeometry args={[0.44, 0.24, 0.016]} /></mesh>
        <mesh material={m.coverGlass} position={[BOX_AT[0], BOX_AT[1] + 0.5 * BOX_S, 0.16]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.5, 1]}><sphereGeometry args={[0.075, 28, 12, 0, TAU, 0, Math.PI / 2]} /></mesh>
        {/* output sprocket + chain + rear sprocket (left side) */}
        <group position={OUT_SPROCKET} rotation={[0, 0, outSpin]}>
          <mesh material={m.alloy} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.045, 0.012, 16]} /></mesh>
        </group>
        <mesh material={m.chain} geometry={chain} />
        <group position={[rear[0], rear[1], OUT_SPROCKET[2]]} rotation={[0, 0, spin]}>
          <mesh material={m.alloy} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.008, 40]} /></mesh>
        </group>
        {/* cylinder (tilted forward): finned barrel around a see-through liner, head, cam cover — piston inside */}
        <group position={MOTO.cyl} rotation={[0, 0, CYL_TILT]}>
          <mesh material={m.cylGlass} position={[0, 0.12, 0]} castShadow={see > 0.95}><boxGeometry args={[0.16, 0.22, 0.24]} /></mesh>
          {[0.03, 0.06, 0.09, 0.12, 0.15, 0.18, 0.21].map((y) => <mesh key={y} material={m.cylGlass} position={[0, y, 0]}><boxGeometry args={[0.2, 0.012, 0.28]} /></mesh>)}
          <CBox s={[0.19, 0.07, 0.27]} p={[0, 0.265, 0]} c="#4b525d" k="metal" />
          <CBox s={[0.15, 0.04, 0.22]} p={[0, 0.315, 0]} c={color} k="gloss" />
          {/* crank pin, rod and piston (two pistons side by side: a parallel twin) */}
          {[0.055, -0.055].map((z) => <group key={z} position={[0, 0, z]}>
            <mesh material={m.alloy} position={[0, py - 0.005, 0]}><cylinderGeometry args={[0.038, 0.038, 0.045, 28]} /></mesh>
            <Rod a={[px, cr * Math.cos(engine), 0]} b={[0, py - 0.02, 0]} r={0.008} m={m.chrome} />
          </group>)}
        </group>
        {/* airbox + throttle bodies behind the cylinder, under the tank */}
        <CBox s={[0.22, 0.2, 0.26]} p={[-0.02, 0.66, 0]} c="#2a2e35" />
        {[0.06, -0.06].map((z) => <mesh key={z} material={m.alloy} position={[0.1, 0.62, z]} rotation={[0, 0, 1.1]}><cylinderGeometry args={[0.025, 0.025, 0.1, 16]} /></mesh>)}
        {/* radiator in front of the cylinder */}
        <group position={[0.47, 0.69, 0]} rotation={[0, 0, -0.25]}>
          <CBox s={[0.05, 0.24, 0.3]} c="#1d1f24" />
          {Array.from({ length: 6 }).map((_, i) => <mesh key={i} material={m.alloy} position={[0.027, -0.1 + i * 0.04, 0]}><boxGeometry args={[0.004, 0.012, 0.27]} /></mesh>)}
        </group>
        {/* exhaust */}
        {geo.pipes.map((g, i) => <mesh key={"p" + i} geometry={g} material={m.chrome} castShadow />)}
        <group position={[-0.37, 0.285, 0.16]} rotation={[0, 0, 1.22]}>
          <mesh material={m.black} castShadow><cylinderGeometry args={[0.058, 0.05, 0.3, 28]} /></mesh>
          <mesh material={m.chrome} position={[0, -0.16, 0]}><cylinderGeometry args={[0.03, 0.03, 0.04, 16]} /></mesh>
        </group>
      </group>
      <ContactShadow pos={[0, 0.01, 0]} size={2.4} opacity={0.38} />
    </group>
  );
};
