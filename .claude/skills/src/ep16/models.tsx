// ep16 — high-detail procedural models (everything in code, real proportions, no logos/brands drawn).
// Turbo (spiral volutes with growing section, curved backswept blades + splitters, CHRA, V-band clamps, wastegate),
// cars from real side profiles (BMW 2002 · Porsche 930 · Oldsmobile Jetfire · Corvair · Saab 99 · modern hatch),
// the 1977 turbo F1 car, B-17 / P-47 / LUSAC biplane, a 1918 truck with a Liberty V12, a two-funnel liner, and a cut-away
// inline-4 with a real crank/conrod/piston kinematics. Sizes in metres; cars ≈ 4.2–4.6 m long, wheels on the ground.
import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HeadLamp, RectLamp } from "../engine/kit2";
import { Box, Cyl } from "../engine/kit";
import type { V3 } from "../engine/Stage";
import { LAYER_FX } from "../engine/Stage";
import { useT } from "../ep6/sets";
import { Plaque, Stream, FlowLines, num, type N, HOT, GAS, AIR } from "./sets";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
const TAU = Math.PI * 2;

// ---------- materials ----------
// car paint: metallic base + clear coat (reflects the studio environment)
const Paint: React.FC<{ c: string; glow?: number; side?: THREE.Side }> = ({ c, glow = 0, side }) =>
  <meshPhysicalMaterial color={c} roughness={0.32} metalness={0.45} clearcoat={1} clearcoatRoughness={0.06} emissive={HOT} emissiveIntensity={glow} side={side} envMapIntensity={1.1} />;
const Chrome: React.FC = () => <meshPhysicalMaterial color="#f2f5f8" roughness={0.06} metalness={1} envMapIntensity={1.4} />;
const GlassM: React.FC = () => <meshPhysicalMaterial color="#141c2c" roughness={0.02} metalness={0.2} clearcoat={1} envMapIntensity={1.3} />;
const Rubber: React.FC = () => <meshPhysicalMaterial color="#26252e" roughness={0.78} envMapIntensity={0.3} />;
// machined / polished metal (aluminium by default); `cast` = cast iron (rougher, darker)
const Metal: React.FC<{ c?: string; glow?: number; side?: THREE.Side; rough?: number; metal?: number; surf?: string; clip?: THREE.Plane[] }> = ({ c = "#b9c0ca", glow = 0, side, rough = 0.24, metal = 0.92, surf, clip }) =>
  <meshPhysicalMaterial color={c} roughness={rough} metalness={metal} clearcoat={surf === "cast" ? 0 : 0.2} emissive={HOT} emissiveIntensity={glow} side={side} envMapIntensity={1.2} userData={surf ? { surf } : {}} clippingPlanes={clip ?? null} clipShadows />;
// a ring of hex-head bolts on a flange face (axis = local X), `face` = +1/-1 which side they stand on
const BoltRing: React.FC<{ r: number; n: number; x: number; face?: 1 | -1; size?: number }> = ({ r, n, x, face = 1, size = 0.055 }) => (
  <group>
    {Array.from({ length: n }).map((_, i) => {
      const a = (i / n) * TAU + 0.2;
      return (
        <group key={i} position={[x, r * Math.cos(a), r * Math.sin(a)]}>
          <mesh position={[face * size * 0.45, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[size, size, size * 0.9, 6]} /><meshPhysicalMaterial color="#9aa1aa" roughness={0.35} metalness={0.95} userData={{ surf: "metal" }} /></mesh>
          <mesh position={[face * size * 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[size * 1.45, size * 1.45, size * 0.16, 16]} /><meshPhysicalMaterial color="#b4bac2" roughness={0.3} metalness={0.95} /></mesh>
        </group>
      );
    })}
  </group>
);
// a world-space clipping plane that follows a local plane of a group (for the cut-away of a housing)
const useClip = (ref: React.RefObject<THREE.Object3D>, nLocal: V3, on: boolean) => {
  const plane = useMemo(() => new THREE.Plane(), []);
  const { gl } = useThree();
  useEffect(() => { gl.localClippingEnabled = true; }, [gl]);
  useFrame(() => {
    gl.localClippingEnabled = true;
    const o = ref.current; if (!o) return;
    o.updateWorldMatrix(true, false);
    const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const n = new THREE.Vector3(...nLocal).transformDirection(o.matrixWorld);
    plane.setFromNormalAndCoplanarPoint(n, p);
  });
  return on ? [plane] : undefined;
};

// ---------- studio environment + set (product-render look) ----------
// a procedural room HDR (three.js RoomEnvironment → PMREM), made in code, no downloaded image
export const StudioEnv: React.FC<{ intensity?: number }> = ({ intensity = 1 }) => {
  const { gl, scene } = useThree();
  const tex = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return t; }, [gl]);
  scene.environment = tex;
  scene.environmentIntensity = intensity;
  useEffect(() => () => { scene.environment = null; }, [scene]);
  return null;
};
const glowTex = (inner: string) => {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(256, 256, 10, 256, 256, 256);
  r.addColorStop(0, inner); r.addColorStop(0.45, "rgba(40,60,110,0.35)"); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
// dark cyclorama, soft radial glow behind the centrepiece, glossy floor, cool + warm rim lights.
// `floor`: "gloss" (black lacquer), "asphalt" (polished dark road), "water" (dark reflective sea), "rock", or "none".
export const Studio: React.FC<{ glow?: string; floorY?: number; floor?: "gloss" | "asphalt" | "water" | "rock" | "none"; glowZ?: number; glowSize?: number; key2?: string; reach?: number }> = ({
  glow = "rgba(120,160,255,0.55)", floorY = 0, floor = "gloss", glowZ = -9, glowSize = 30, key2 = "#ffd2a8", reach = 1,
}) => {
  const tex = useMemo(() => glowTex(glow), [glow]);
  const fm = floor === "asphalt" ? { c: "#15171d", r: 0.32, m: 0.35 } : floor === "water" ? { c: "#0a1830", r: 0.06, m: 0.5 } : floor === "rock" ? { c: "#2a2630", r: 0.7, m: 0.1 } : { c: "#0c0f17", r: 0.18, m: 0.6 };
  return (
    <group>
      <StudioEnv intensity={0.9} />
      {floor !== "none" ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY, 0]} receiveShadow>
          <circleGeometry args={[60 * reach, 72]} />
          <meshPhysicalMaterial color={fm.c} roughness={fm.r} metalness={fm.m} clearcoat={floor === "rock" ? 0 : 1} clearcoatRoughness={0.05} envMapIntensity={0.6} />
        </mesh>
      ) : null}
      <mesh position={[0, 4 * reach, glowZ]} layers={LAYER_FX}><planeGeometry args={[glowSize, glowSize * 0.6]} /><meshBasicMaterial map={tex} transparent toneMapped={false} fog={false} /></mesh>
      <spotLight position={[-7 * reach, 7 * reach, -5 * reach]} color="#9fc4ff" intensity={180 * reach} angle={0.5} penumbra={0.8} distance={30 * reach} decay={1.6} />
      <spotLight position={[7 * reach, 6 * reach, -4 * reach]} color={key2} intensity={140 * reach} angle={0.5} penumbra={0.8} distance={30 * reach} decay={1.6} />
      <spotLight position={[0, 10 * reach, 8 * reach]} color="#ffffff" intensity={120 * reach} angle={0.6} penumbra={0.9} distance={30 * reach} decay={1.6} castShadow />
    </group>
  );
};

// ---------- geometry helpers ----------
type P2 = [number, number];
// a tube along a centre-line with a radius that changes along it
const varTube = (pts: THREE.Vector3[], radius: (u: number) => number, seg = 96, radial = 20) => {
  const curve = new THREE.CatmullRomCurve3(pts);
  const frames = curve.computeFrenetFrames(seg, false);
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, P = curve.getPointAt(u), r = radius(u), Nn = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU, c = Math.cos(a), s = Math.sin(a);
      pos.push(P.x + r * (c * Nn.x + s * B.x), P.y + r * (c * Nn.y + s * B.y), P.z + r * (c * Nn.z + s * B.z));
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
// side profile (x along the car, y up) extruded across the width, centred on z = 0
const extrude = (pts: P2[], width: number, bevel = 0.05, holes: { cx: number; cy: number; r: number }[] = [], segs = 3) => {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach((p) => s.lineTo(p[0], p[1]));
  s.closePath();
  holes.forEach((h) => { const p = new THREE.Path(); p.absarc(h.cx, h.cy, h.r, 0, TAU, false); s.holes.push(p); });
  const d = Math.max(0.01, width - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segs, curveSegments: 18 });
  g.translate(0, 0, -d / 2);
  g.computeVertexNormals();
  return g;
};
// a body outline whose bottom edge has wheel-arch cut-outs (front → rear along the bottom)
const bodyWithArches = (top: P2[], bottomY: number, arches: { x: number; r: number; y: number }[]) => {
  const pts: P2[] = [...top];
  const front = top[top.length - 1][0], rear = top[0][0];
  pts.push([front, bottomY]);
  [...arches].sort((a, b) => b.x - a.x).forEach((a) => {
    const n = 14;
    for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI; pts.push([a.x + Math.cos(t) * a.r, Math.max(bottomY, a.y + Math.sin(t) * a.r)]); }
  });
  pts.push([rear, bottomY]);
  return pts;
};
// a flat panel spanning segment p1→p2 of a side profile, across width w (windscreens, rear glass)
const Pane: React.FC<{ p1: P2; p2: P2; w: number; off?: number; children: React.ReactNode }> = ({ p1, p2, w, off = 0.012, children }) => {
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  const nx = -Math.sin(a) * off, ny = Math.cos(a) * off;
  return (
    <mesh position={[(p1[0] + p2[0]) / 2 + nx, (p1[1] + p2[1]) / 2 + ny, 0]} rotation={[0, 0, a]}>
      <boxGeometry args={[L * 0.96, 0.02, w]} />{children}
    </mesh>
  );
};

// ======================================================================================
// TURBO
// ======================================================================================
// blade surface of a radial wheel: inducer at +x (axial), exducer at x = 0 (radial). `sweep` = backsweep angle.
// one aerofoil blade between hub line and shroud line, swept (sweep) and leaned (lean) — a THICK warped solid: pressure and
// suction faces offset tangentially by the local thickness (thicker at the root, thin at the tip) + closed edges.
const bladeGeo = (L: number, rh0: number, rs0: number, rOut: number, sweep: number, lean: number, start = 0, thick = 0.035) => {
  const nu = 8, nv = 22, pos: number[] = [], idx: number[] = [];
  const grid = (side: number) => {
    const base = pos.length / 3;
    for (let i = 0; i <= nv; i++) {
      const v = start + (1 - start) * (i / nv);
      for (let j = 0; j <= nu; j++) {
        const u = j / nu;
        const rh = rh0 + (rOut - rh0) * v * v, rs = rs0 + (rOut - rs0) * Math.pow(v, 1.6);
        const r = rh + (rs - rh) * u;
        const x = L * (1 - v) * (1 - 0.15 * u) + (1 - u) * 0.02;
        const tk = thick * (1 - 0.55 * u) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, (i / nv) * 1.05 + 0.08)));
        const th = sweep * v * v + lean * (1 - v) * u + (side * tk) / Math.max(r, 0.05);
        pos.push(x, r * Math.cos(th), r * Math.sin(th));
      }
    }
    return base;
  };
  const A = grid(-0.5), B = grid(0.5), W = nu + 1;
  for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) {
    const a = i * W + j, b = a + W;
    idx.push(A + a, A + b, A + a + 1, A + b, A + b + 1, A + a + 1);       // face 1
    idx.push(B + a, B + a + 1, B + b, B + b, B + a + 1, B + b + 1);       // face 2 (reversed)
  }
  const edge = (k0: number, k1: number) => idx.push(A + k0, B + k0, A + k1, B + k0, B + k1, A + k1);
  for (let i = 0; i < nv; i++) { edge(i * W + nu, (i + 1) * W + nu); edge((i + 1) * W, i * W); }   // tip + root
  for (let j = 0; j < nu; j++) { edge(j + 1, j); edge(nv * W + j, nv * W + j + 1); }               // leading + trailing
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const hubGeo = (L: number, rh0: number, rOut: number) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) { const v = i / 20; pts.push(new THREE.Vector2(rh0 + (rOut - rh0) * v * v, L * (1 - v))); }
  // machined back face: a chamfered rim, two turned grooves, then the boss
  pts.push(new THREE.Vector2(rOut, -0.025), new THREE.Vector2(rOut * 0.97, -0.05), new THREE.Vector2(rOut * 0.8, -0.05), new THREE.Vector2(rOut * 0.78, -0.065),
    new THREE.Vector2(rOut * 0.6, -0.065), new THREE.Vector2(rOut * 0.58, -0.05), new THREE.Vector2(rOut * 0.3, -0.05), new THREE.Vector2(rOut * 0.28, -0.11), new THREE.Vector2(0.05, -0.11));
  const g = new THREE.LatheGeometry(pts.reverse(), 40);
  g.rotateZ(-Math.PI / 2); // lathe axis Y → X
  return g;
};
export const TurboWheel: React.FC<{ kind?: "comp" | "turb"; color?: string; glow?: number; angle?: number; r?: number }> = ({ kind = "comp", color = "#dfe4ea", glow = 0, angle = 0, r = 0.58 }) => {
  const comp = kind === "comp";
  const L = r * (comp ? 0.62 : 0.5);
  const full = useMemo(() => bladeGeo(L, r * 0.2, r * (comp ? 0.62 : 0.7), r, comp ? -0.9 : 0.5, comp ? 0.55 : -0.35), [L, r, comp]);
  const split = useMemo(() => bladeGeo(L, r * 0.2, r * (comp ? 0.62 : 0.7), r, comp ? -0.9 : 0.5, comp ? 0.55 : -0.35, comp ? 0.4 : 0.5), [L, r, comp]);
  const hub = useMemo(() => hubGeo(L, r * 0.2, r * 0.98), [L, r]);
  const n = comp ? 7 : 10;
  const mat = <meshPhysicalMaterial color={color} roughness={comp ? 0.14 : 0.32} metalness={0.95} side={THREE.DoubleSide} emissive={HOT} emissiveIntensity={glow * 1.6} envMapIntensity={1.4} userData={{ surf: "metal" }} />;
  return (
    <group rotation={[angle, 0, 0]} scale={[comp ? 1 : -1, 1, 1]}>
      <mesh geometry={hub} castShadow>{mat}</mesh>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} rotation={[(i / n) * TAU, 0, 0]}>
          <mesh geometry={full} castShadow>{mat}</mesh>
          <group rotation={[TAU / n / 2, 0, 0]}><mesh geometry={split} castShadow>{mat}</mesh></group>
        </group>
      ))}
      {/* threaded shaft stub + hex lock nut + washer */}
      <mesh position={[L + 0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r * 0.11, r * 0.11, 0.03, 20]} /><Chrome /></mesh>
      <mesh position={[L + 0.07, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r * 0.13, r * 0.13, 0.07, 6]} /><meshPhysicalMaterial color="#c9ced6" roughness={0.22} metalness={1} /></mesh>
      <mesh position={[L + 0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r * 0.05, r * 0.07, 0.04, 16]} /><meshPhysicalMaterial color="#e8ecf0" roughness={0.12} metalness={1} /></mesh>
    </group>
  );
};
// spiral volute around the X axis: section grows from rMin to rMax over ~1 turn, then a straight tangential pipe.
const voluteGeo = (R: number, rMin: number, rMax: number, exit: number, dir: 1 | -1) => {
  const pts: THREE.Vector3[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = dir * (0.2 + t * TAU * 0.92), rr = R + (rMax - rMin) * 0.55 * t;
    pts.push(new THREE.Vector3(0, rr * Math.cos(a), rr * Math.sin(a)));
  }
  const last = pts[pts.length - 1], prev = pts[pts.length - 2];
  const tdir = last.clone().sub(prev).normalize();
  for (let k = 1; k <= 4; k++) pts.push(last.clone().add(tdir.clone().multiplyScalar((exit * k) / 4)));
  const nTurn = (n + 1) / pts.length;
  return varTube(pts, (u) => (u < nTurn ? rMin + (rMax - rMin) * (u / nTurn) : rMax), 140, 22);
};
// where the volute's straight discharge pipe ends (same construction as voluteGeo): position + direction
const voluteEnd = (R: number, rMin: number, rMax: number, exit: number, dir: 1 | -1) => {
  const n = 40, at = (i: number) => { const t = i / n, a = dir * (0.2 + t * TAU * 0.92), rr = R + (rMax - rMin) * 0.55 * t; return new THREE.Vector3(0, rr * Math.cos(a), rr * Math.sin(a)); };
  const last = at(n), d = last.clone().sub(at(n - 1)).normalize();
  return { p: last.add(d.clone().multiplyScalar(exit)), d };
};
// bolted round pipe flange (6 bolts on a PCD, chamfered rim, raised spigot) whose face points along d
const PipeFlange: React.FC<{ p: THREE.Vector3; d: THREE.Vector3; r: number; cast?: boolean; col?: string }> = ({ p, d, r, cast = false, col = "#b9bfc7" }) => {
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), [d.x, d.y, d.z]);
  return (
    <group position={p} quaternion={q}>
      <mesh castShadow><cylinderGeometry args={[r * 1.2, r * 1.24, 0.06, 40, 1]} /><meshPhysicalMaterial color={col} roughness={cast ? 0.8 : 0.3} metalness={cast ? 0.85 : 0.95} userData={{ surf: cast ? "cast" : "metal" }} /></mesh>
      <mesh position={[0, 0.035, 0]}><torusGeometry args={[r * 0.96, 0.02, 8, 40]} /><meshPhysicalMaterial color={col} roughness={0.3} metalness={0.9} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * TAU + 0.26; return (
        <group key={i} position={[Math.cos(a) * r * 1.1, 0.045, Math.sin(a) * r * 1.1]}>
          <mesh><cylinderGeometry args={[0.032, 0.032, 0.04, 6]} /><meshPhysicalMaterial color="#9aa1aa" roughness={0.35} metalness={0.95} /></mesh>
          <mesh position={[0, -0.014, 0]}><cylinderGeometry args={[0.046, 0.046, 0.01, 16]} /><meshPhysicalMaterial color="#b4bac2" roughness={0.3} metalness={0.95} /></mesh>
        </group>); })}
    </group>
  );
};
// a straight rod between two points (actuator rods, linkages)
const Rod: React.FC<{ a: V3; b: V3; r: number; c: string }> = ({ a, b, r, c }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q}><cylinderGeometry args={[r, r, d.length(), 10]} /><Metal c={c} rough={0.18} /></mesh>;
};
const EXIT_T = 1.0, EXIT_C = 1.1;
const TURB_END = voluteEnd(0.98, 0.18, 0.38, EXIT_T, -1);
// housing back plate: turned lathe profile (chamfered rim, a raised machined land, a recessed ring) instead of a flat disc
const plateGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const P = [[0.4, -0.05], [1.5, -0.05], [1.62, -0.02], [1.62, 0.02], [1.56, 0.05], [1.35, 0.05], [1.33, 0.03], [1.1, 0.03], [1.08, 0.055], [0.45, 0.055], [0.4, 0.03]];
    g = new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), 72);
    g.rotateZ(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  };
})();
// exhaust gas as streamlines: in through the turbine scroll (spiralling inwards) then out of the exducer along -X
const GAS_PATHS: ((u: number) => V3)[] = Array.from({ length: 5 }, (_, j) => (U: number): V3 => {
  const off = (j - 2) * 0.07;
  // first: down the straight inlet pipe (from its flange) into the start of the scroll
  if (U < 0.16) {
    const k = U / 0.16, a0 = -(0.2 + TAU * 0.9) + j * 0.05, r0 = 1.12 + off;
    const s0: V3 = [-1.05 + TURB_END.p.x + off * 0.5, TURB_END.p.y + Math.cos(a0) * off, TURB_END.p.z + Math.sin(a0) * off];
    const s1: V3 = [-0.95 + off * 0.5, r0 * Math.cos(a0), r0 * Math.sin(a0)];
    return [s0[0] + (s1[0] - s0[0]) * k, s0[1] + (s1[1] - s0[1]) * k, s0[2] + (s1[2] - s0[2]) * k];
  }
  const u = (U - 0.16) / 0.84;
  if (u < 0.68) { const k = u / 0.68; const a2 = -(0.2 + (1 - k) * TAU * 0.9) + j * 0.05; const rr = 1.12 + off - 0.55 * k; return [-0.95 + off * 0.5, rr * Math.cos(a2), rr * Math.sin(a2)]; }
  const k = (u - 0.68) / 0.32, a2 = -0.2 + j * 0.05 + k * 0.5, rr = (0.57 + off) * (1 - 0.35 * k) + 0.05 * k;
  return [-0.95 - k * 2.6, rr * Math.cos(a2), rr * Math.sin(a2)];
});
// compressor air as streamlines (turbo space): 7 helical lines converge from the inlet into the wheel eye, and 2 lines
// leave the wheel tip and run along the scroll centre line to the discharge
const AIR_PATHS: ((u: number) => V3)[] = [
  ...Array.from({ length: 7 }, (_, j) => (u: number): V3 => {
    const a0 = (j / 7) * TAU, r0 = 0.52 - 0.34 * Math.pow(u, 1.3), a = a0 + u * 1.6;
    return [3.0 - u * 1.86, r0 * Math.cos(a), r0 * Math.sin(a)];
  }),
  ...[0, 1].map((j) => (u: number): V3 => {
    if (u < 0.15) { const k = u / 0.15; const a2 = 0.2 - (1 - k) * 0.9 + j * 0.25; const rr = 0.3 + 0.68 * k; return [1.06 - 0.08 * k, rr * Math.cos(a2), rr * Math.sin(a2)]; }
    const k = (u - 0.15) / 0.85; const a2 = 0.2 + j * 0.25 + k * TAU * (0.92 - j * 0.04); const rr = 0.98 + 0.11 * k; return [0.98, rr * Math.cos(a2), rr * Math.sin(a2)];
  }),
];
// `explode` 0..1 pulls the parts apart along the shaft (exploded view); `cad` colour-codes them (turbine orange, compressor blue)
export const Turbo: React.FC<{ pos?: V3; s?: number; rotY?: number; spin?: N; heat?: N; open?: N; flow?: N; air?: N; explode?: N; cad?: N }> = ({
  pos = [0, 2, 0], s = 1, rotY = 0, spin = 18, heat = 0.6, open = 0, flow = 1, air, explode = 0, cad = 0,
}) => {
  const t = useT();
  const w = num(spin, t), h = clamp(num(heat, t)), o = clamp(num(open, t)), f = clamp(num(flow, t)), a = clamp(num(air ?? flow, t));
  const ang = t * w;
  const e = clamp(num(explode, t)), cd = clamp(num(cad, t));
  const castCol = mix(mix("#5f5d63", "#5a4038", h), "#8c5a3a", cd * 0.5);
  const compVol = useMemo(() => voluteGeo(0.98, 0.16, 0.36, EXIT_C, 1), []);
  const compVolCut = useMemo(() => voluteGeo(0.98, 0.16, 0.36, 0.001, 1), []);
  const turbVol = useMemo(() => voluteGeo(0.98, 0.18, 0.38, EXIT_T, -1), []);
  const turbEnd = TURB_END;
  const compEnd = useMemo(() => voluteEnd(0.98, 0.16, 0.36, EXIT_C, 1), []);
  const cover = 1 - o;
  // cut-away: when the inlet is open, the half of the compressor scroll that faces the inlet is cut off (clip plane), so the air is
  // seen running INSIDE the scroll channel instead of through its walls
  const compRef = useRef<THREE.Mesh>(null);
  const cutOn = o > 0.5 && e < 0.05;
  const compClip = useClip(compRef, [-1, 0, 0], cutOn);
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      {/* CHRA: centre housing, oil in on top, oil drain below, coolant ports, V-band clamps */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.32, 0.36, 0.86, 28]} /><Metal c="#8d96a2" /></mesh>
      {[-0.43, 0.43].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.42, 0.045, 10, 36]} /><Chrome /></mesh>)}
      <Cyl r={0.06} h={0.3} pos={[0, 0.46, 0]} color="#b8a24a" rough={0.3} />
      <Cyl r={0.09} h={0.34} pos={[0, -0.48, 0]} color="#6a7280" rough={0.4} />
      <Cyl r={0.05} h={0.26} pos={[0.12, 0.1, 0.4]} rot={[Math.PI / 2, 0, 0]} color="#3a6fae" rough={0.4} />
      <mesh rotation={[ang, 0, Math.PI / 2]}><cylinderGeometry args={[0.06, 0.06, 2.4 + 3.6 * e, 14]} /><meshPhysicalMaterial color="#f2f4f7" roughness={0.08} metalness={1} emissive={HOT} emissiveIntensity={h * 0.4} /></mesh>
      {/* TURBINE side (-X): cast-iron volute, glowing with heat */}
      <group position={[-1.05, 0, 0]}>
        <group position={[-1.9 * e, 0, 0]}>
        <mesh geometry={turbVol} castShadow receiveShadow><Metal c={castCol} glow={h * 0.07} rough={0.78} metal={0.85} surf="cast" /></mesh>
        <mesh geometry={plateGeo()} position={[0.3, 0, 0]} scale={[-1, 1, 1]} castShadow receiveShadow><Metal c={mix(castCol, "#000000", 0.2)} glow={h * 0.04} rough={0.75} metal={0.85} surf="cast" side={THREE.DoubleSide} /></mesh>
        <PipeFlange p={turbEnd.p} d={turbEnd.d} r={0.38} cast col={mix(castCol, "#000000", 0.1)} />
        <BoltRing r={1.52} n={12} x={0.25} face={-1} size={0.05} />
        </group>
        <group position={[-0.9 * e, 0, 0]}><TurboWheel kind="turb" color={mix(mix("#8e9299", "#9a6a4a", h * 0.6), "#c0562a", cd * 0.6)} glow={h * 0.12} angle={ang} /></group>
        <group position={[-1.9 * e, 0, 0]}>
        {/* exhaust outlet bell + flange (removed when the cut-away opens) */}
        {cover > 0.02 ? (
          <group scale={[cover, 1, 1]}>
            <mesh position={[-0.45, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.5, 0.62, 0.5, 36, 1, true]} /><Metal c={castCol} glow={h * 0.07} side={THREE.DoubleSide} rough={0.78} metal={0.85} surf="cast" /></mesh>
            <mesh position={[-0.72, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.78, 0.78, 0.08, 36, 1]} /><Metal c={mix(castCol, "#000000", 0.15)} glow={h * 0.05} rough={0.75} metal={0.85} surf="cast" /></mesh>
            <BoltRing r={0.68} n={6} x={-0.76} face={-1} size={0.045} />
          </group>
        ) : null}
        {/* wastegate actuator: can on a bracket bolted to the CHRA side, clear of the scroll; rod down to the lever on
            the flapper spindle, which comes out of the turbine housing wall */}
        <group position={[0.66, 1.42, 1.0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.18, 0.18, 0.15, 32]} /><Metal c="#c9a24a" rough={0.3} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.18, 0.016, 8, 32]} /><Metal c="#a8852e" rough={0.35} /></mesh>
          <mesh position={[0, 0, 0.09]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.026, 0.07, 12]} /><Metal c="#d8dce4" rough={0.2} /></mesh>
          {/* L bracket down to the centre housing */}
          <mesh position={[0.0, -0.2, -0.02]}><boxGeometry args={[0.26, 0.026, 0.12]} /><Metal c="#7a828e" rough={0.4} /></mesh>
        </group>
        <Rod a={[0.6, 1.28, 0.98]} b={[0.16, 1.02, 0.86]} r={0.016} c="#e2e6ec" />
        {[0.42, 0.37].map((x) => <mesh key={x} position={[x, 1.155 + (x - 0.42) * 0.6, 0.925]} rotation={[0, 0, 1.03]}><cylinderGeometry args={[0.032, 0.032, 0.026, 6]} /><Metal c="#c9ced6" rough={0.25} /></mesh>)}
        <group position={[0.12, 1.0, 0.85]}>
          <mesh rotation={[0, 0, -0.5]} position={[0.03, 0.02, 0]}><boxGeometry args={[0.14, 0.04, 0.026]} /><Metal c="#9aa1aa" rough={0.3} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.1, 16]} /><Metal c="#7a828e" rough={0.35} /></mesh>
        </group>
        </group>
        {h > 0.05 ? <pointLight position={[-1.5, 0, 0.8]} intensity={5 * h} distance={6} decay={1.8} color="#ff8a4a" /> : null}
      </group>
      {/* COMPRESSOR side (+X): aluminium volute, inlet bell, discharge */}
      <group position={[1.05, 0, 0]}>
        <group position={[1.9 * e, 0, 0]}>
        <mesh ref={compRef} geometry={cutOn ? compVolCut : compVol} castShadow receiveShadow><Metal c="#cdd2d9" rough={0.3} metal={0.95} surf="metal" side={cutOn ? THREE.DoubleSide : THREE.FrontSide} clip={compClip} /></mesh>
        <mesh geometry={plateGeo()} position={[-0.3, 0, 0]} castShadow receiveShadow><Metal c="#b9bfc7" rough={0.28} metal={0.95} surf="metal" side={THREE.DoubleSide} /></mesh>
        {/* in the cut-away the half discharge pipe seen edge-on read as a stray line: the scroll ends at the tongue */}
        {!cutOn && <PipeFlange p={compEnd.p} d={compEnd.d} r={0.36} />}
        <BoltRing r={1.52} n={12} x={-0.25} face={1} size={0.05} />
        </group>
        <group position={[0.9 * e, 0, 0]}><TurboWheel kind="comp" color={mix("#eef1f5", "#3a8cff", cd)} angle={-ang} /></group>
        <group position={[1.9 * e, 0, 0]}>
        {cover > 0.02 ? (
          <group scale={[cover, 1, 1]}>
            <mesh position={[0.55, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.66, 0.5, 0.7, 40, 1, true]} /><Metal c="#c9cfd8" side={THREE.DoubleSide} rough={0.3} metal={0.95} surf="metal" /></mesh>
            <mesh position={[0.92, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.82, 0.82, 0.07, 40, 1]} /><Metal c="#d8dde4" rough={0.26} surf="metal" /></mesh>
            <BoltRing r={0.74} n={8} x={0.955} face={1} size={0.04} />
          </group>
        ) : null}
        </group>
      </group>
      {/* flows: hot gas spirals in through the turbine volute and out along -X; air is sucked in along +X and pushed out of the discharge */}
      <FlowLines on={f * (1 - e)} color={GAS} paths={GAS_PATHS} r={0.016} speed={0.9} pulses={2} />
      <FlowLines on={a * (1 - e)} color={AIR} paths={AIR_PATHS} r={0.022} speed={0.9} pulses={2} />
    </group>
  );
};

// ======================================================================================
// CARS
// ======================================================================================
type CarModel = "bmw" | "911" | "jetfire" | "corvair" | "saab" | "hatch";
type Spec = {
  L: number; W: number; Wg: number; r: number; wb: number; bottom: number;
  top: P2[];            // body side profile top line, rear → front (the bottom with arches is added)
  gh: P2[];             // greenhouse: rear base, rear roof, front roof, front base
  win: P2[];            // side-window polygon
  bpillar?: number;     // x of the B-pillar
  lights: { y: number; z: number; r?: number; w?: number; h?: number; round?: boolean }[];
  tail: { y: number; z: number; w: number; h: number }[];
  grille?: { y: number; w: number; h: number; kidney?: boolean };
  roof?: string;        // two-tone roof colour
  chromeLine?: number;  // y of a side chrome strip
  frog?: boolean;       // 911 headlights on top of the wings
};
const SPECS: Record<CarModel, Spec> = {
  // BMW 2002 (1973): 4.23 × 1.59 × 1.41 m, wb 2.50, thin pillars, round lamps, kidney grille
  bmw: {
    L: 4.23, W: 1.59, Wg: 1.38, r: 0.31, wb: 2.5, bottom: 0.24,
    top: [[-2.11, 0.3], [-2.13, 0.66], [-2.02, 0.8], [-1.15, 0.84], [-1.02, 0.86], [1.0, 0.86], [1.95, 0.8], [2.1, 0.74], [2.12, 0.3]],
    gh: [[-1.1, 0.86], [-0.72, 1.4], [0.38, 1.41], [0.98, 0.86]],
    win: [[-0.96, 0.91], [-0.68, 1.34], [0.36, 1.35], [0.86, 0.91]], bpillar: -0.16,
    lights: [{ y: 0.6, z: 0.6, r: 0.085, round: true }, { y: 0.6, z: 0.4, r: 0.07, round: true }],
    tail: [{ y: 0.62, z: 0.55, w: 0.28, h: 0.12 }], grille: { y: 0.6, w: 0.32, h: 0.2, kidney: true }, chromeLine: 0.72,
  },
  // Porsche 911 Turbo (930): 4.29 × 1.78 × 1.31 m, wb 2.27, fastback, frog-eye lamps on the wings
  "911": {
    L: 4.29, W: 1.78, Wg: 1.3, r: 0.32, wb: 2.27, bottom: 0.22,
    top: [[-2.13, 0.3], [-2.16, 0.68], [-2.05, 0.82], [-1.0, 0.9], [0.8, 0.86], [1.6, 0.76], [2.05, 0.6], [2.15, 0.46], [2.14, 0.28]],
    gh: [[-1.95, 0.84], [-0.5, 1.3], [0.22, 1.31], [0.86, 0.86]],
    win: [[-1.25, 0.92], [-0.52, 1.24], [0.2, 1.25], [0.74, 0.92]], bpillar: -0.2,
    lights: [{ y: 0.78, z: 0.6, r: 0.1, round: true }], tail: [{ y: 0.66, z: 0.0, w: 1.5, h: 0.1 }], frog: true,
  },
  // Oldsmobile Jetfire (1962): ~4.9 m (scaled 4.6) × 1.82 × 1.32, long flat deck, quad lamps, two-tone hardtop
  jetfire: {
    L: 4.6, W: 1.8, Wg: 1.5, r: 0.33, wb: 2.84, bottom: 0.25,
    top: [[-2.3, 0.3], [-2.33, 0.78], [-1.3, 0.81], [1.0, 0.81], [2.25, 0.78], [2.32, 0.7], [2.31, 0.3]],
    gh: [[-1.28, 0.81], [-0.78, 1.31], [0.42, 1.32], [0.98, 0.81]],
    win: [[-1.12, 0.86], [-0.74, 1.25], [0.4, 1.26], [0.86, 0.86]],
    lights: [{ y: 0.6, z: 0.66, r: 0.075, round: true }, { y: 0.6, z: 0.47, r: 0.075, round: true }],
    tail: [{ y: 0.62, z: 0.6, w: 0.34, h: 0.1 }], grille: { y: 0.55, w: 1.0, h: 0.18 }, roof: "#e6e4de", chromeLine: 0.66,
  },
  // Chevrolet Corvair Monza Spyder (1962): 4.57 × 1.70 × 1.30, rear engine, flat nose with a full-width chrome bar
  corvair: {
    L: 4.5, W: 1.7, Wg: 1.42, r: 0.32, wb: 2.74, bottom: 0.24,
    top: [[-2.25, 0.3], [-2.27, 0.74], [-1.4, 0.8], [1.1, 0.8], [2.2, 0.72], [2.26, 0.62], [2.25, 0.3]],
    gh: [[-1.4, 0.8], [-0.8, 1.29], [0.35, 1.3], [0.95, 0.8]],
    win: [[-1.22, 0.85], [-0.76, 1.23], [0.33, 1.24], [0.84, 0.85]],
    lights: [{ y: 0.58, z: 0.62, r: 0.085, round: true }], tail: [{ y: 0.6, z: 0.55, w: 0.2, h: 0.14 }],
    grille: { y: 0.6, w: 1.4, h: 0.05 }, chromeLine: 0.7,
  },
  // Saab 99 Turbo (1978): 4.35 × 1.68 × 1.44, wrap-around windscreen, sloping nose, wide rectangular lamps
  saab: {
    L: 4.35, W: 1.68, Wg: 1.44, r: 0.31, wb: 2.47, bottom: 0.26,
    top: [[-2.15, 0.32], [-2.18, 0.76], [-1.75, 0.9], [0.9, 0.92], [1.8, 0.8], [2.15, 0.68], [2.16, 0.32]],
    gh: [[-1.85, 0.9], [-0.9, 1.42], [0.25, 1.43], [0.92, 0.92]],
    win: [[-1.5, 0.96], [-0.86, 1.36], [0.23, 1.37], [0.8, 0.96]], bpillar: -0.25,
    lights: [{ y: 0.58, z: 0.52, w: 0.4, h: 0.16 }], tail: [{ y: 0.66, z: 0.55, w: 0.3, h: 0.16 }], grille: { y: 0.56, w: 0.5, h: 0.12 },
  },
  // modern compact hatchback: 4.28 × 1.79 × 1.45, high tail, near-vertical tailgate
  hatch: {
    L: 4.28, W: 1.79, Wg: 1.5, r: 0.33, wb: 2.63, bottom: 0.3,
    top: [[-2.12, 0.36], [-2.15, 0.96], [-1.6, 1.0], [0.9, 0.93], [1.95, 0.8], [2.12, 0.64], [2.13, 0.34]],
    gh: [[-2.05, 0.98], [-1.85, 1.43], [-0.1, 1.47], [0.96, 0.94]],
    win: [[-1.7, 1.02], [-1.6, 1.38], [-0.12, 1.41], [0.82, 1.0]], bpillar: -0.55,
    lights: [{ y: 0.74, z: 0.58, w: 0.42, h: 0.12 }], tail: [{ y: 0.98, z: 0.56, w: 0.36, h: 0.12 }], grille: { y: 0.5, w: 0.9, h: 0.2 },
  },
};
export const CarWheel: React.FC<{ r?: number; w?: number; spin?: number; spokes?: number; rim?: string }> = ({ r = 0.31, w = 0.2, spin = 0, spokes = 10, rim = "#d8dde4" }) => (
  <group rotation={[Math.PI / 2, 0, 0]}>
    {/* brake disc + calliper (don't spin) */}
    <mesh position={[0, w * 0.1, 0]}><cylinderGeometry args={[r * 0.62, r * 0.62, 0.03, 32]} /><Metal c="#8a8f98" rough={0.35} /></mesh>
    <mesh position={[r * 0.45, w * 0.18, 0]}><boxGeometry args={[r * 0.25, 0.08, r * 0.5]} /><meshPhysicalMaterial color="#c0392b" roughness={0.3} clearcoat={1} /></mesh>
    <group rotation={[0, spin, 0]}>
      <mesh castShadow><cylinderGeometry args={[r, r, w, 40]} /><Rubber /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r * 0.97, w * 0.45, 12, 40]} /><Rubber /></mesh>
      <mesh position={[0, w / 2 - 0.005, 0]}><cylinderGeometry args={[r * 0.72, r * 0.72, 0.02, 40]} /><Metal c="#3a3e48" rough={0.4} /></mesh>
      <mesh position={[0, w / 2 + 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r * 0.68, 0.018, 8, 40]} /><Metal c={rim} rough={0.12} /></mesh>
      {Array.from({ length: spokes }).map((_, i) => (
        <mesh key={i} position={[Math.cos((i / spokes) * TAU) * r * 0.36, w / 2 + 0.02, Math.sin((i / spokes) * TAU) * r * 0.36]} rotation={[0, -(i / spokes) * TAU, 0]}>
          <boxGeometry args={[r * 0.6, 0.035, r * 0.07]} /><Metal c={rim} rough={0.15} />
        </mesh>
      ))}
      <mesh position={[0, w / 2 + 0.035, 0]}><cylinderGeometry args={[r * 0.14, r * 0.16, 0.04, 20]} /><Chrome /></mesh>
    </group>
  </group>
);
// ---------- lofted bodies: a rounded cross-section (superellipse) swept along the car ----------
const interp = (pts: P2[], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let k = 1; k < pts.length; k++) if (x <= pts[k][0]) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k]; return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-6, x1 - x0); }
  return pts[pts.length - 1][1];
};
const smooth = (a: number[], passes = 3) => { let v = a.slice(); for (let p = 0; p < passes; p++) v = v.map((y, k) => (k === 0 || k === v.length - 1 ? y : 0.25 * v[k - 1] + 0.5 * y + 0.25 * v[k + 1])); return v; };
const spow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
// stations: x, bottom y, top y, half-width at the bottom, half-width at the top. n = section roundness (2 = ellipse, 6 = boxy)
const loftGeo = (st: { x: number; b: number; t: number; wb: number; wt: number }[], n: number, radial = 36, flatBottom = true) => {
  const pos: number[] = [], idx: number[] = [];
  st.forEach((S) => {
    const yc = (S.t + S.b) / 2, hh = (S.t - S.b) / 2;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU, c = Math.cos(a), sn = Math.sin(a);
      const e = 2 / (sn < 0 && flatBottom ? n * 1.8 : n);
      const y = yc + hh * spow(sn, e);
      const k = (y - S.b) / Math.max(1e-6, S.t - S.b);
      const w = S.wb + (S.wt - S.wb) * k;
      pos.push(S.x, y, w * spow(c, 2 / n));
    }
  });
  const R = radial + 1;
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < radial; j++) { const a = i * R + j, b = a + R; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  // end caps (fans)
  [0, st.length - 1].forEach((ii, e) => {
    const S = st[ii]; const c0 = pos.length / 3; pos.push(S.x, (S.t + S.b) / 2, 0);
    for (let j = 0; j < radial; j++) { const a = ii * R + j; e ? idx.push(c0, a + 1, a) : idx.push(c0, a, a + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const ROUND: Record<CarModel, number> = { bmw: 5, "911": 3.2, jetfire: 6, corvair: 5, saab: 3.6, hatch: 3.4 };
const carGeo = (S: Spec, model: CarModel) => {
  const N = 90, xR = S.top[0][0], xF = S.top[S.top.length - 1][0];
  const xs = Array.from({ length: N + 1 }, (_, i) => xR + ((xF - xR) * i) / N);
  const top = smooth(xs.map((x) => interp(S.top, x)), 4);
  const R = S.r + 0.07;
  const bot = smooth(xs.map((x) => {
    let y = S.bottom + 0.06;
    for (const xw of [S.wb / 2, -S.wb / 2]) if (Math.abs(x - xw) < R) y = Math.max(y, S.r + Math.sqrt(R * R - (x - xw) ** 2) - 0.04);
    return y;
  }), 1);
  const hwAt = (x: number) => { const u = Math.abs((2 * (x - xR)) / (xF - xR) - 1); const k = Math.max(0, (u - 0.8) / 0.2); return (S.W / 2) * Math.sqrt(Math.max(0.05, 1 - 0.6 * k * k)); };
  const body = loftGeo(xs.map((x, i) => ({ x, b: Math.min(bot[i], top[i] - 0.06), t: top[i], wb: hwAt(x) * 0.97, wt: hwAt(x) * 0.93 })), ROUND[model]);
  // glasshouse: roof line from the greenhouse points, tumblehome towards the roof
  const g0 = S.gh[0][0], g3 = S.gh[3][0], M = 50;
  const gx = Array.from({ length: M + 1 }, (_, i) => g0 + ((g3 - g0) * i) / M);
  const roof = smooth(gx.map((x) => interp(S.gh, x)), 3);
  const belt = gx.map((x) => interp(S.top, x) - 0.03);
  const ghW = S.Wg / 2;
  const glass = loftGeo(gx.map((x, i) => ({ x, b: belt[i], t: Math.max(belt[i] + 0.02, roof[i]), wb: Math.min(ghW, hwAt(x) * 0.9), wt: ghW * 0.74 })), 4, 32, false);
  // roof panel: the flat part of the roof in body colour
  const r1 = S.gh[1][0] - 0.05, r2 = S.gh[2][0] + 0.12, K = 24;
  const rx = Array.from({ length: K + 1 }, (_, i) => r1 + ((r2 - r1) * i) / K);
  const roofCap = loftGeo(rx.map((x) => { const y = interp(S.gh, x); return { x, b: y - 0.05, t: y + 0.012, wb: ghW * 0.77, wt: ghW * 0.72 }; }), 4, 28, false);
  return { body, glass, roofCap, hwAt, xF, xR };
};
// light colours are toned down so white paint doesn't burn out under the studio reflections
const tone = (c: string) => { const col = new THREE.Color(c); const l = col.getHSL({ h: 0, s: 0, l: 0 }).l; return l > 0.78 ? mix(c, "#8e94a0", 0.3) : c; };
const Tube: React.FC<{ a: V3; b: V3; r?: number; children: React.ReactNode }> = ({ a, b, r = 0.035, children }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), mid = va.clone().add(vb).multiplyScalar(0.5), d = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <mesh position={mid.toArray() as V3} quaternion={q} castShadow><cylinderGeometry args={[r, r, d.length(), 10]} />{children}</mesh>;
};
export const OldCar: React.FC<{ pos?: V3; rotY?: number; color?: string; spoiler?: boolean; s?: number; jolt?: N; tank?: boolean; model?: CarModel; badge?: string; spin?: number }> = ({
  pos = [0, 0, 0], rotY = 0, color = "#e8e4da", spoiler = false, s = 1, jolt = 0, tank = false, model = "bmw", badge, spin = 0,
}) => {
  const t = useT();
  const j = num(jolt, t);
  const S = SPECS[model];
  const G = useMemo(() => carGeo(S, model), [model]);
  const col = tone(color), roofCol = tone(S.roof ?? color);
  const classic = model !== "hatch";
  const xF = G.xF, xR = G.xR;
  const belt = (x: number) => interp(S.top, x) - 0.03;
  const ghW = S.Wg / 2;
  const pillar = (x0: number, x1: number, r: number) => [-1, 1].map((sd) => (
    <Tube key={x0 + ":" + sd} a={[x0, belt(x0), sd * Math.min(ghW, G.hwAt(x0) * 0.9)]} b={[x1, interp(S.gh, x1), sd * ghW * 0.74]} r={r}><Paint c={roofCol} /></Tube>
  ));
  return (
    <group position={pos} rotation={[0, rotY, -0.05 * j]} scale={s}>
      <mesh geometry={G.body} castShadow receiveShadow><Paint c={col} /></mesh>
      <mesh geometry={G.glass} castShadow><GlassM /></mesh>
      <mesh geometry={G.roofCap} castShadow><Paint c={roofCol} /></mesh>
      {pillar(S.gh[3][0], S.gh[2][0], 0.035)}
      {pillar(S.gh[0][0], S.gh[1][0], classic ? 0.05 : 0.07)}
      {S.bpillar != null ? [-1, 1].map((sd) => <Tube key={"b" + sd} a={[S.bpillar!, belt(S.bpillar!), sd * Math.min(ghW, G.hwAt(S.bpillar!) * 0.9)]} b={[S.bpillar!, interp(S.gh, S.bpillar!), sd * ghW * 0.75]} r={0.03}><meshStandardMaterial color="#15171d" /></Tube>) : null}
      {/* door shut lines + side mirrors */}
      {[-1, 1].flatMap((sd) => [S.gh[3][0] - 0.05, S.bpillar ?? (S.gh[0][0] + S.gh[3][0]) / 2].map((x) => (
        <mesh key={"d" + sd + x} position={[x, (belt(x) + S.bottom + 0.2) / 2, sd * G.hwAt(x) * 0.975]}><boxGeometry args={[0.012, belt(x) - S.bottom - 0.25, 0.01]} /><meshStandardMaterial color="#202228" /></mesh>
      )))}
      {[-1, 1].map((sd) => <mesh key={"m" + sd} position={[S.gh[3][0] - 0.08, belt(S.gh[3][0]) + 0.08, sd * (G.hwAt(S.gh[3][0]) * 0.97 + 0.06)]} scale={[0.1, 0.07, 0.06]}><sphereGeometry args={[1, 14, 10]} /><Paint c={col} /></mesh>)}
      {S.chromeLine ? [-1, 1].map((sd) => <mesh key={"c" + sd} position={[0, S.chromeLine!, sd * (S.W / 2) * 0.975]}><boxGeometry args={[S.L * 0.78, 0.022, 0.012]} /><Chrome /></mesh>) : null}
      {/* bumpers: chrome bars on the classics, body-colour lip on the modern car */}
      {[xF + 0.02, xR - 0.02].map((x) => <mesh key={x} position={[x, 0.42, 0]}><boxGeometry args={[0.07, 0.1, S.W * 0.9]} />{classic ? <Chrome /> : <meshPhysicalMaterial color="#1a1c22" roughness={0.5} />}</mesh>)}
      {/* lamps: chrome bezel + glowing lens (round classics) or LED strip (modern) */}
      {S.lights.flatMap((l, i) => [-1, 1].map((sd) => (
        <group key={i + ":" + sd} position={S.frog ? [xF - 0.45, l.y + 0.06, sd * l.z] : [xF + 0.012, l.y, sd * l.z]} rotation={[0, Math.PI / 2, 0]}>
          {l.round ? <HeadLamp r={l.r ?? 0.08} /> : <RectLamp w={l.w ?? 0.3} h={l.h ?? 0.12} warm={classic} />}
        </group>
      )))}
      {S.tail.flatMap((l, i) => (l.z === 0 ? [0] : [-1, 1]).map((sd) => (
        <mesh key={"t" + i + sd} position={[xR - 0.012, l.y, sd * l.z]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[l.w, l.h]} /><meshStandardMaterial color="#d0302a" emissive="#ff2a1a" emissiveIntensity={0.8} /></mesh>
      )))}
      {S.grille ? (S.grille.kidney
        ? [-1, 1].map((sd) => <mesh key={"k" + sd} position={[xF + 0.014, S.grille!.y, sd * 0.09]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.14, S.grille!.h]} /><meshStandardMaterial color="#111318" /></mesh>)
        : <mesh position={[xF + 0.014, S.grille.y, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[S.grille.w, S.grille.h]} /><meshStandardMaterial color="#111318" /></mesh>) : null}
      {/* wheels sit in the arch cut-outs */}
      {[S.wb / 2, -S.wb / 2].flatMap((x) => [-1, 1].map((sd) => (
        <group key={x + ":" + sd} position={[x, S.r, sd * (G.hwAt(x) * 0.95 - 0.1)]} rotation={[0, sd < 0 ? Math.PI : 0, 0]}><CarWheel r={S.r} spin={t * spin} /></group>
      )))}
      {/* the 2002 Turbo front spoiler with the mirrored word + side stripes */}
      {spoiler ? (
        <group position={[xF + 0.06, 0.27, 0]} rotation={[0, Math.PI / 2, 0]}>
          <Box size={[S.W * 0.92, 0.18, 0.14]} color="#1e1e24" rough={0.5} />
          <Plaque text="turbo" pos={[0, 0, 0.08]} w={1.1} h={0.16} bg="#1e1e24" fg="#f2c14e" mirror mount="none" />
        </group>
      ) : null}
      {spoiler ? [0, 1, 2].flatMap((i) => [-1, 1].map((sd) => <mesh key={"s" + i + sd} position={[0.1, 0.62 - i * 0.045, sd * (S.W / 2) * 0.985]}><boxGeometry args={[S.L * 0.72, 0.03, 0.01]} /><meshStandardMaterial color={["#f2c14e", "#e0702a", "#c0392b"][i]} /></mesh>)) : null}
      {tank ? <group position={[1.3, 0.95, 0.45]}><Cyl r={0.16} h={0.36} color="#7fc8ff" rough={0.15} /><mesh scale={0.22} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color="#7fc8ff" transparent opacity={0.35} toneMapped={false} /></mesh></group> : null}
      {badge ? <Plaque text={badge} pos={[xR - 0.05, 0.82, 0]} rotY={-Math.PI / 2} w={1.0} h={0.34} bg="#d8dce4" fg="#1e1e24" mount="none" /> : null}
    </group>
  );
};
export const Hatch: React.FC<{ pos?: V3; rotY?: number; color?: string; badge?: string; s?: number }> = (p) => <OldCar {...p} model="hatch" color={p.color ?? "#3f6fae"} />;

// ---------- the 1977 turbo F1 car (wedge monocoque, side pods, airbox, big rear wing) ----------
export const F1Car: React.FC<{ pos?: V3; rotY?: number; color?: string; smoke?: N; s?: number }> = ({ pos = [0, 0, 0], rotY = 0, color = "#f2c230", smoke = 0, s = 1 }) => {
  const t = useT();
  const k = clamp(num(smoke, t));
  const mono = useMemo(() => {
    const xs = Array.from({ length: 61 }, (_, i) => -1.75 + (4.05 * i) / 60);
    const top = smooth(xs.map((x) => interp([[-1.75, 0.6], [-0.6, 0.76], [-0.45, 1.08], [-0.15, 1.1], [0.05, 0.74], [0.6, 0.62], [2.3, 0.3]], x)), 3);
    return loftGeo(xs.map((x, i) => ({ x, b: 0.16, t: top[i], wb: x > 0.6 ? 0.36 - 0.24 * ((x - 0.6) / 1.7) : 0.38, wt: x > 0.6 ? 0.26 - 0.18 * ((x - 0.6) / 1.7) : x > -0.5 && x < 0.1 ? 0.16 : 0.3 })), 3.2);
  }, []);
  const pod = useMemo(() => {
    const xs = Array.from({ length: 31 }, (_, i) => -1.4 + (1.95 * i) / 30);
    return loftGeo(xs.map((x) => { const u = (x + 1.4) / 1.95; return { x, b: 0.16, t: 0.5 + 0.1 * Math.sin(u * Math.PI) - (u > 0.85 ? (u - 0.85) * 1.6 : 0), wb: 0.27, wt: 0.24 }; }), 4);
  }, []);
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <mesh geometry={mono} castShadow><Paint c={color} /></mesh>
      {[-1, 1].map((sd) => <mesh key={sd} geometry={pod} position={[0, 0, sd * 0.66]} castShadow><Paint c={color} /></mesh>)}
      <mesh position={[0.2, 0.95, 0]} scale={[0.95, 0.9, 0.9]}><sphereGeometry args={[0.16, 20, 14]} /><meshPhysicalMaterial color="#f4f4f2" roughness={0.2} clearcoat={1} /></mesh>
      <Pane p1={[0.05, 0.72]} p2={[0.3, 0.86]} w={0.5}><meshPhysicalMaterial color="#9fd0f0" roughness={0.05} transparent opacity={0.6} /></Pane>
      {/* front wing + end plates */}
      <Box size={[0.45, 0.04, 1.9]} pos={[2.15, 0.16, 0]} color={color} rough={0.3} />
      {[-0.95, 0.95].map((z) => <Box key={z} size={[0.42, 0.2, 0.03]} pos={[2.15, 0.22, z]} color="#1e1e24" rough={0.5} bevel={false} />)}
      {/* rear wing on twin pylons + big end plates */}
      <Box size={[0.5, 0.05, 1.15]} pos={[-2.0, 1.12, 0]} color={color} rough={0.3} ink />
      <Box size={[0.36, 0.04, 1.1]} pos={[-1.88, 1.2, 0]} color="#1e1e24" rough={0.4} />
      {[-0.58, 0.58].map((z) => <Box key={z} size={[0.6, 0.55, 0.03]} pos={[-2.0, 1.0, z]} color="#1e1e24" rough={0.5} bevel={false} />)}
      {[-0.12, 0.12].map((z) => <Box key={"p" + z} size={[0.06, 0.4, 0.04]} pos={[-1.9, 0.82, z]} color="#2a2a30" bevel={false} />)}
      {/* exposed turbo + exhaust at the back */}
      <Cyl r={0.08} h={0.5} pos={[-1.95, 0.5, 0.18]} rot={[0, 0, Math.PI / 2]} color="#8a5a3a" rough={0.4} />
      <mesh position={[-1.75, 0.6, 0.2]} scale={0.14}><sphereGeometry args={[1, 14, 10]} /><Metal c="#b4462a" glow={0.5} /></mesh>
      {/* tyres: narrow fronts, fat rears */}
      {[[1.55, 0.32, 0.28, 0.9], [-1.5, 0.4, 0.46, 0.85]].flatMap(([x, r, w, z]) => [-1, 1].map((sd) => (
        <group key={x + ":" + sd} position={[x, r, sd * z]} rotation={[0, sd < 0 ? Math.PI : 0, 0]}><CarWheel r={r} w={w} spin={t * 20} spokes={6} rim="#d8dde4" /></group>
      )))}
      {/* smoke puffs (the "teapot") */}
      {Array.from({ length: 12 }).map((_, i) => {
        const u = (t * 0.7 + i / 12) % 1;
        return k > 0.02 ? <mesh key={i} position={[-2.3 - u * 3.4, 0.7 + u * 1.8, (hash(i) - 0.5) * 0.9]} scale={(0.25 + u * 1.2) * k} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#eceef3" transparent opacity={0.65 * (1 - u)} /></mesh> : null;
      })}
    </group>
  );
};

// ======================================================================================
// AIRCRAFT (axis +X = nose)
// ======================================================================================
const latheX = (prof: P2[], seg = 40) => { // prof: [x, radius] from tail to nose
  const g = new THREE.LatheGeometry(prof.map(([x, r]) => new THREE.Vector2(Math.max(0.001, r), x)), seg);
  g.rotateZ(-Math.PI / 2);
  return g;
};
const planform = (pts: P2[], thick: number) => { // wing planform in the X–Z plane (x = chord, z = span), extruded in Y
  const g = extrude(pts, thick, Math.min(0.03, thick * 0.4));
  g.rotateX(Math.PI / 2);
  return g;
};
const Prop: React.FC<{ r: number; n?: number; spin: number }> = ({ r, n = 3, spin }) => (
  <group rotation={[spin, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[r * 0.14, r * 0.35, 16]} /><Chrome /></mesh>
    {Array.from({ length: n }).map((_, i) => (
      <group key={i} rotation={[(i / n) * TAU, 0, 0]}><mesh position={[0, r * 0.5, 0]} rotation={[0.3, 0, 0]}><boxGeometry args={[0.04, r, r * 0.16]} /><meshStandardMaterial color="#25252c" /></mesh></group>
    ))}
  </group>
);
export const Plane: React.FC<{ pos?: V3; rot?: V3; s?: number; kind?: "bomber" | "fighter" | "biplane"; color?: string; turbo?: N; xray?: boolean }> = ({
  pos = [0, 0, 0], rot = [0, 0, 0], s = 1, kind = "bomber", color = "#a8b0ba", turbo = 0, xray = false,
}) => {
  const t = useT();
  const g = clamp(num(turbo, t));
  const spin = t * 50;
  const geo = useMemo(() => {
    if (kind === "bomber") return {
      // B-17 (22.7 m long, 31.6 m span) at 1:2.6 → 8.7 m, 12 m span
      fus: latheX([[-4.6, 0.02], [-4.2, 0.18], [-3.0, 0.42], [-1.0, 0.62], [1.0, 0.66], [3.0, 0.6], [3.9, 0.46], [4.3, 0.24], [4.4, 0.02]]),
      wing: planform([[1.3, 0], [-0.9, 0], [-0.5, 6.0], [0.55, 6.0]], 0.16),
      tail: planform([[-3.4, 0], [-4.4, 0], [-4.35, 2.1], [-3.8, 2.1]], 0.08),
      fin: extrude([[-4.5, 0.3], [-2.0, 0.6], [-3.3, 2.3], [-4.3, 2.5], [-4.6, 0.6]], 0.08, 0.03),
    };
    if (kind === "fighter") return {
      // P-47 Thunderbolt (11 m, 12.4 m span) at 1:2.2 → 5 m
      fus: latheX([[-2.6, 0.04], [-2.2, 0.2], [-1.0, 0.5], [0.4, 0.66], [1.6, 0.68], [2.3, 0.62], [2.45, 0.4], [2.5, 0.05]]),
      wing: planform([[1.0, 0], [-0.3, 0], [-0.05, 2.8], [0.55, 2.95], [0.85, 2.6]], 0.12),
      tail: planform([[-1.9, 0], [-2.6, 0], [-2.5, 1.0], [-2.1, 1.05]], 0.06),
      fin: extrude([[-2.65, 0.3], [-1.6, 0.5], [-2.2, 1.35], [-2.6, 1.4]], 0.06, 0.02),
    };
    return { // LUSAC-11 biplane (7.9 m) at 1:1.9
      fus: latheX([[-2.2, 0.06], [-1.4, 0.26], [0.2, 0.42], [1.6, 0.46], [2.0, 0.4], [2.1, 0.05]], 6),
      wing: planform([[0.7, 0], [-0.3, 0], [-0.3, 3.8], [0.7, 3.8]], 0.08),
      tail: planform([[-1.6, 0], [-2.2, 0], [-2.15, 1.2], [-1.75, 1.2]], 0.05),
      fin: extrude([[-2.25, 0.3], [-1.7, 0.4], [-2.05, 1.1], [-2.3, 1.1]], 0.05, 0.02),
    };
  }, [kind]);
  const mat = <Paint c={color} />;
  const wingL = (y: number, k = "w") => <>
    <mesh key={k + "r"} geometry={geo.wing} position={[0, y, 0]} castShadow>{mat}</mesh>
    <mesh key={k + "l"} geometry={geo.wing} position={[0, y, 0]} scale={[1, 1, -1]} castShadow><Paint c={color} side={THREE.DoubleSide} /></mesh>
  </>;
  return (
    <group position={pos} rotation={rot} scale={s}>
      <mesh geometry={geo.fus} castShadow>{mat}</mesh>
      {wingL(kind === "biplane" ? 0.55 : kind === "fighter" ? -0.35 : -0.1)}
      {kind === "biplane" ? wingL(-0.4, "b") : null}
      <mesh geometry={geo.tail} position={[0, kind === "bomber" ? 0.25 : 0.1, 0]} castShadow>{mat}</mesh>
      <mesh geometry={geo.tail} position={[0, kind === "bomber" ? 0.25 : 0.1, 0]} scale={[1, 1, -1]}><Paint c={color} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.fin} castShadow>{mat}</mesh>
      {kind === "bomber" ? <>
        {/* glazed nose, cockpit, top + ball turrets */}
        <mesh position={[4.15, 0.1, 0]} scale={[0.5, 0.42, 0.42]}><sphereGeometry args={[1, 20, 14]} /><meshPhysicalMaterial color="#9fd0f0" roughness={0.05} transparent opacity={0.7} /></mesh>
        <mesh position={[2.9, 0.55, 0]} scale={[0.6, 0.25, 0.42]}><sphereGeometry args={[1, 18, 12]} /><GlassM /></mesh>
        <mesh position={[1.8, 0.66, 0]} scale={0.3}><sphereGeometry args={[1, 16, 12]} /><GlassM /></mesh>
        <mesh position={[0.2, -0.66, 0]} scale={0.28}><sphereGeometry args={[1, 16, 12]} /><GlassM /></mesh>
        {[-3.4, -1.75, 1.75, 3.4].map((z) => (
          <group key={z} position={[0.9 - Math.abs(z) * 0.05, -0.15, z]}>
            <mesh rotation={[0, 0, -Math.PI / 2]} castShadow><cylinderGeometry args={[0.34, 0.4, 1.6, 24]} /><Paint c={color} /></mesh>
            <mesh position={[0.82, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.36, 0.06, 10, 28]} /><meshStandardMaterial color="#3a3f4a" /></mesh>
            <group position={[0.95, 0, 0]}><Prop r={1.1} spin={spin + z} /></group>
            {/* GE turbo-supercharger under the nacelle (glows when highlighted) */}
            <mesh position={[-0.4, -0.38, 0]} scale={0.17} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color={HOT} toneMapped={false} transparent opacity={0.25 + 0.75 * g} /></mesh>
          </group>
        ))}
      </> : null}
      {kind === "fighter" ? <>
        <mesh position={[0.5, 0.62, 0]} scale={[0.75, 0.32, 0.3]}><sphereGeometry args={[1, 20, 14]} /><meshPhysicalMaterial color="#9fd0f0" roughness={0.05} transparent opacity={0.75} /></mesh>
        <mesh position={[2.42, -0.1, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.52, 0.08, 10, 30]} /><meshStandardMaterial color="#3a3f4a" /></mesh>
        <group position={[2.55, 0, 0]}><Prop r={1.3} n={4} spin={spin} /></group>
        {/* the turbo in the rear fuselage + the long ducts to the engine */}
        <mesh position={[-1.4, -0.3, 0]} scale={0.24} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color={HOT} toneMapped={false} transparent opacity={0.2 + 0.8 * g} /></mesh>
        {[-0.18, 0.18].map((z) => <mesh key={z} position={[0.5, -0.3, z]} rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}><cylinderGeometry args={[0.07, 0.07, 3.8, 8]} /><meshBasicMaterial color={z < 0 ? AIR : GAS} toneMapped={false} transparent opacity={(xray ? 0.25 : 0) + 0.75 * g} /></mesh>)}
      </> : null}
      {kind === "biplane" ? <>
        {[-2.6, -1.2, 1.2, 2.6].map((z) => [0.1, 0.5].map((x) => <Cyl key={z + ":" + x} r={0.025} h={0.95} pos={[x, 0.07, z]} color="#5a4a3a" />))}
        <Box size={[0.3, 0.5, 0.6]} pos={[1.9, 0.05, 0]} color="#3a3f4a" rough={0.6} />
        <group position={[2.15, 0, 0]}><Prop r={1.0} n={2} spin={spin} /></group>
        <mesh position={[0.6, 0.0, 0.32]} scale={0.18} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color={HOT} toneMapped={false} transparent opacity={0.2 + 0.8 * g} /></mesh>
        <mesh position={[-0.2, 0.45, 0]} scale={[0.3, 0.2, 0.25]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#2a2a30" /></mesh>
      </> : null}
    </group>
  );
};

// ======================================================================================
// 1918: Liberty V12 + truck
// ======================================================================================
export const LibertyV12: React.FC<{ pos?: V3; s?: number; turbo?: boolean; heat?: N }> = ({ pos = [0, 0, 0], s = 1, turbo = true, heat = 0.6 }) => (
  <group position={pos} scale={s}>
    <Box size={[2.2, 0.45, 0.62]} pos={[0, 0.25, 0]} color="#8a8f98" rough={0.4} ink />
    <Box size={[1.9, 0.22, 0.5]} pos={[0, 0.0, 0]} color="#6a707a" rough={0.5} />
    {[-1, 1].map((sd) => (
      <group key={sd} position={[0, 0.48, sd * 0.16]} rotation={[sd * 0.39, 0, 0]}>
        {Array.from({ length: 6 }).map((_, i) => (
          <group key={i} position={[-0.85 + i * 0.34, 0.25, 0]}>
            <Cyl r={0.13} h={0.5} color="#a8aeb8" rough={0.35} />
            {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, -0.18 + k * 0.1, 0]}><torusGeometry args={[0.135, 0.012, 6, 20]} /><meshStandardMaterial color="#7a808a" /></mesh>)}
          </group>
        ))}
        <Box size={[2.1, 0.12, 0.24]} pos={[0, 0.56, 0]} color="#3a3f4a" rough={0.4} />
        <Box size={[2.1, 0.05, 0.08]} pos={[0, 0.65, 0]} color="#c9a24a" rough={0.3} />
      </group>
    ))}
    <Cyl r={0.18} h={0.2} pos={[1.2, 0.3, 0]} rot={[0, 0, Math.PI / 2]} color="#5a5f68" />
    {turbo ? <Turbo pos={[-1.45, 0.8, 0]} s={0.32} rotY={Math.PI / 2} heat={heat} spin={20} flow={0.9} /> : null}
  </group>
);
const SpokeWheel: React.FC<{ r?: number; w?: number }> = ({ r = 0.48, w = 0.14 }) => (
  <group rotation={[Math.PI / 2, 0, 0]}>
    {/* tyre + felloe: tori are built in XY, so pre-rotate them into XZ; the group then stands the whole wheel up (axle = Z) */}
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[r - 0.05, 0.06, 10, 30]} /><Rubber /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[r - 0.12, 0.03, 8, 30]} /><meshStandardMaterial color="#5a3a26" userData={{ surf: "wood" }} /></mesh>
    {Array.from({ length: 12 }).map((_, i) => <mesh key={i} rotation={[0, (i / 12) * TAU, 0]} position={[0, 0, 0]}><boxGeometry args={[r * 1.7, 0.03, 0.05]} /><meshStandardMaterial color="#6a4a2e" userData={{ surf: "wood" }} /></mesh>)}
    <mesh><cylinderGeometry args={[0.09, 0.09, w, 16]} /><meshStandardMaterial color="#3a3f4a" /></mesh>
  </group>
);
// ---------- vintage truck body parts (cached) ----------
const truckCache: Record<string, THREE.BufferGeometry> = {};
// a thin pressed-steel strip following a side-view centreline (x,y), extruded across Z (width): wings + running boards
const stripGeo = (key: string, pts: [number, number][], th: number, width: number) => {
  if (truckCache[key]) return truckCache[key];
  const P = pts.map(([x, y]) => new THREE.Vector2(x, y));
  const nrm = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; const d = b.clone().sub(a).normalize(); return new THREE.Vector2(-d.y, d.x); });
  const sh = new THREE.Shape();
  P.forEach((p, i) => { const q = p.clone().addScaledVector(nrm[i], th / 2); if (i) sh.lineTo(q.x, q.y); else sh.moveTo(q.x, q.y); });
  for (let i = P.length - 1; i >= 0; i--) { const q = P[i].clone().addScaledVector(nrm[i], -th / 2); sh.lineTo(q.x, q.y); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -width / 2);
  g.computeVertexNormals();
  return (truckCache[key] = g);
};
const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number, n = 18): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * (i / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
// bonnet cross-section (front view): flat sides, generously rounded top; extruded along X
const bonnetGeo = (len: number, w: number, h: number, r: number) => {
  const k = ["bonnet", len, w, h, r].join(":");
  if (truckCache[k]) return truckCache[k];
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2, h - r); sh.quadraticCurveTo(-w / 2, h, -w / 2 + r, h); sh.lineTo(w / 2 - r, h); sh.quadraticCurveTo(w / 2, h, w / 2, h - r); sh.lineTo(w / 2, 0); sh.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals();
  return (truckCache[k] = g);
};
const RivetedCorner: React.FC<{ p: V3; sx: number; sz: number }> = ({ p, sx, sz }) => (
  <group position={p}>
    <mesh position={[sx * 0.06, 0, 0]}><boxGeometry args={[0.14, 0.32, 0.012]} /><meshPhysicalMaterial color="#2a2a30" roughness={0.45} metalness={0.85} /></mesh>
    <mesh position={[0, 0, -sz * 0.06]} rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[0.14, 0.32, 0.012]} /><meshPhysicalMaterial color="#2a2a30" roughness={0.45} metalness={0.85} /></mesh>
    {[-0.1, 0, 0.1].flatMap((y) => [<mesh key={"a" + y} position={[sx * 0.08, y, sz * 0.008]} rotation={[Math.PI / 2, 0, 0]}><sphereGeometry args={[0.014, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#9aa1aa" roughness={0.3} metalness={1} /></mesh>,
      <mesh key={"b" + y} position={[sx * 0.008, y, -sz * 0.08]} rotation={[0, 0, -sx * Math.PI / 2]}><sphereGeometry args={[0.014, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#9aa1aa" roughness={0.3} metalness={1} /></mesh>])}
  </group>
);
export const Truck: React.FC<{ pos?: V3; rotY?: number; turbo?: boolean; heat?: N; smoke?: N }> = ({ pos = [0, 0, 0], rotY = 0, turbo = true, heat = 0.6, smoke = 0 }) => {
  const t = useT();
  const k = clamp(num(smoke, t));
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* ladder chassis + flatbed */}
      {[-0.7, 0.7].map((z) => <group key={z} position={[0, 0.72, z]}>
        <mesh castShadow><boxGeometry args={[5.6, 0.2, 0.018]} /><meshPhysicalMaterial color="#26272c" roughness={0.5} metalness={0.8} /></mesh>
        {[-0.09, 0.09].map((y) => <mesh key={y} position={[0, y, -Math.sign(z) * 0.04]}><boxGeometry args={[5.6, 0.018, 0.09]} /><meshPhysicalMaterial color="#26272c" roughness={0.5} metalness={0.8} /></mesh>)}
        {Array.from({ length: 14 }).map((_, i) => <mesh key={"rv" + i} position={[-2.6 + i * 0.4, 0, Math.sign(z) * 0.012]} rotation={[Math.PI / 2, 0, 0]}><sphereGeometry args={[0.016, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#5a5e66" roughness={0.4} metalness={0.9} /></mesh>)}
      </group>)}
      {/* bed corner brackets with rivets */}
      {[[-2.65, 1], [-2.65, -1], [0.35, 1], [0.35, -1]].map(([x, sd]) => <RivetedCorner key={x + ":" + sd} p={[x, 1.03, sd * 1.09]} sx={x < 0 ? -1 : 1} sz={sd} />)}
      {/* flatbed: oak planks with gaps + side boards of three slats, iron corner brackets, stake pockets and carriage bolts */}
      {Array.from({ length: 7 }).map((_, i) => <Box key={"pl" + i} size={[3.0, 0.08, 0.285]} pos={[-1.15, 0.86, -1.05 + 0.15 + i * 0.3]} color={["#8a6440", "#7a5636", "#94704a", "#80603c"][i % 4]} rough={0.8} surf="wood" />)}
      {[-1, 1].map((sd) => <group key={sd}>
        {[0, 1, 2].map((k2) => <Box key={k2} size={[3.0, 0.09, 0.05]} pos={[-1.15, 0.95 + k2 * 0.1, sd * 1.05]} color={k2 % 2 ? "#6a4a2e" : "#7a5634"} rough={0.8} surf="wood" />)}
        {[-2.6, -1.15, 0.3].map((x) => <group key={x}>
          <Box size={[0.07, 0.34, 0.03]} pos={[x, 1.03, sd * 1.085]} color="#2a2a30" rough={0.45} surf="metal" />
          {[0.92, 1.14].map((y) => <mesh key={y} position={[x, y, sd * 1.1]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.018, 0.018, 0.02, 8]} /><meshPhysicalMaterial color="#8d949d" roughness={0.35} metalness={1} /></mesh>)}
        </group>)}
      </group>)}
      {/* leaf springs over each axle (stacked arched leaves + shackles) */}
      {[-2.0, -0.9, 2.3].flatMap((x) => [-0.7, 0.7].map((z) => <group key={"ls" + x + z} position={[x, 0.6, z]}>
        {[0.95, 0.78, 0.6, 0.42].map((L, k2) => <Box key={k2} size={[L, 0.022, 0.07]} pos={[0, -k2 * 0.024, 0]} color="#2e3036" rough={0.5} surf="metal" bevel={false} />)}
        {[-0.48, 0.48].map((sx) => <Box key={sx} size={[0.04, 0.1, 0.09]} pos={[sx, 0.05, 0]} color="#1e1e24" bevel={false} />)}
      </group>))}
      {/* curved steel mudguards over the wheels */}
      {[[-1.45, 0.48, 1.55]].flatMap(([x, r, len]) => [-1, 1].map((sd) => <mesh key={"mg" + x + sd} position={[x, r, sd * 0.95]} rotation={[-Math.PI / 2, 0, 0]} scale={[Math.max(1, len / (2 * (r + 0.1))), 1, 1]} castShadow>
        <cylinderGeometry args={[r + 0.1, r + 0.1, 0.32, 32, 1, true, -Math.PI / 2, Math.PI]} /><meshPhysicalMaterial color="#3a4630" roughness={0.45} metalness={0.4} clearcoat={0.4} side={THREE.DoubleSide} />
      </mesh>))}
      {/* front wings sweeping down into the running boards (one continuous pressed-steel strip per side) */}
      {[-1, 1].map((sd) => <mesh key={"wing" + sd} geometry={stripGeo("wing", [[3.02, 0.52], ...arcPts(2.3, 0.45, 0.62, 0.12, Math.PI - 0.32), [1.55, 0.7], [1.3, 0.66], [-0.2, 0.66], [-0.38, 0.72]], 0.03, 0.36)} position={[0, 0, sd * 0.97]} castShadow receiveShadow><Paint c="#2f3b26" /></mesh>)}
      {[-1, 1].map((sd) => <group key={"rbd" + sd}>
        {Array.from({ length: 6 }).map((_, i) => <mesh key={i} position={[0.95 - i * 0.22, 0.69, sd * 0.97]}><boxGeometry args={[0.16, 0.012, 0.3]} /><meshStandardMaterial color="#1e1e22" roughness={0.9} /></mesh>)}
      </group>)}
      {/* rounded bonnet (two halves, centre hinge), pressed louvres both sides, polished hinge strip */}
      <mesh geometry={bonnetGeo(1.15, 1.0, 0.72, 0.28)} position={[2.3, 0.86, 0]} castShadow receiveShadow><Paint c="#3d4b31" /></mesh>
      <mesh position={[2.3, 1.615, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 1.2, 10]} /><meshPhysicalMaterial color="#d8b25a" roughness={0.2} metalness={1} /></mesh>
      {[-1, 1].map((sd) => Array.from({ length: 7 }).map((_, i) => <mesh key={"lv" + sd + i} position={[1.95 + i * 0.12, 1.22, sd * 0.535]} rotation={[0, 0, 0.0]}><capsuleGeometry args={[0.018, 0.32, 4, 8]} /><meshPhysicalMaterial color="#33402a" roughness={0.45} metalness={0.3} clearcoat={0.5} /></mesh>))}
      {/* scuttle / cowl tapering into the cab */}
      <mesh position={[1.62, 1.2, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1.32]} castShadow><cylinderGeometry args={[0.42, 0.5, 0.22, 24, 1, false, -Math.PI / 2, Math.PI]} /><Paint c="#3d4b31" /></mesh>
      {/* brass radiator: polished shell, dark honeycomb core behind vertical brass bars, filler cap */}
      <Box size={[0.14, 1.0, 1.3]} pos={[3.0, 1.25, 0]} color="#c9a24a" rough={0.22} surf="metal" />
      <Box size={[0.04, 0.8, 1.1]} pos={[3.06, 1.25, 0]} color="#16161a" bevel={false} />
      {Array.from({ length: 13 }).map((_, i) => <mesh key={"rb" + i} position={[3.085, 1.25, -0.51 + i * 0.085]}><boxGeometry args={[0.02, 0.8, 0.018]} /><meshPhysicalMaterial color="#d8b25a" roughness={0.2} metalness={1} /></mesh>)}
      <mesh position={[3.0, 1.82, 0]}><cylinderGeometry args={[0.07, 0.08, 0.12, 16]} /><meshPhysicalMaterial color="#d8b25a" roughness={0.18} metalness={1} /></mesh>
      {/* round chrome headlamps on forked stalks */}
      {[-0.78, 0.78].map((z) => <group key={"hl" + z} position={[3.12, 1.6, z]}>
        <mesh position={[-0.06, -0.2, 0]}><cylinderGeometry args={[0.02, 0.02, 0.32, 8]} /><meshPhysicalMaterial color="#2a2a30" roughness={0.4} metalness={0.8} /></mesh>
        <mesh rotation={[0, 0, -Math.PI / 2]} scale={[1, 0.8, 1]}><sphereGeometry args={[0.16, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#eef1f5" roughness={0.06} metalness={1} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0.005, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.155, 0.018, 8, 28]} /><meshPhysicalMaterial color="#f4f6f8" roughness={0.05} metalness={1} /></mesh>
        <mesh position={[0.008, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.14, 28]} /><meshPhysicalMaterial color="#fff4d6" emissive="#fff0c8" emissiveIntensity={0.5} roughness={0.05} clearcoat={1} transparent opacity={0.9} userData={{ surf: "none" }} /></mesh>
      </group>)}
      {/* cab: rounded body tub with door shut-lines + handle, thin pillars, framed windscreen, gently domed roof, bench seat */}
      <mesh geometry={rbox(1.0, 0.62, 1.62, 0.12)} position={[1.05, 1.13, 0]} castShadow receiveShadow><Paint c="#3d4b31" /></mesh>
      {[-1, 1].map((sd) => <group key={"door" + sd}>
        {[[0.72, 1.13, 0.012, 0.52], [1.32, 1.13, 0.012, 0.52]].map(([x, y, w, h], i) => <mesh key={i} position={[x, y, sd * 0.812]}><boxGeometry args={[w, h, 0.004]} /><meshStandardMaterial color="#1b2116" /></mesh>)}
        <mesh position={[1.24, 1.3, sd * 0.82]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.012, 0.012, 0.1, 8]} /><meshPhysicalMaterial color="#d8b25a" roughness={0.2} metalness={1} /></mesh>
      </group>)}
      {[[1.52, -0.76], [1.52, 0.76], [0.6, -0.76], [0.6, 0.76]].map(([x, z]) => <mesh key={"pil" + x + z} position={[x, 1.92, z]} castShadow><cylinderGeometry args={[0.028, 0.032, 0.95, 10]} /><meshPhysicalMaterial color="#24261f" roughness={0.45} metalness={0.6} /></mesh>)}
      <group position={[1.55, 1.82, 0]}>
        {[[0, 0.36, 1.5, 0.04], [0, -0.32, 1.5, 0.04]].map(([y0, y, w, h], i) => <mesh key={i} position={[0, y, 0]}><boxGeometry args={[0.04, h, w]} /><meshPhysicalMaterial color="#c9a24a" roughness={0.22} metalness={1} /></mesh>)}
        {[-0.73, 0, 0.73].map((z) => <mesh key={z} position={[0, 0.02, z]}><boxGeometry args={[0.04, 0.68, 0.035]} /><meshPhysicalMaterial color="#c9a24a" roughness={0.22} metalness={1} /></mesh>)}
        <mesh position={[0.01, 0.02, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.44, 0.66]} /><meshPhysicalMaterial color="#cfe0ee" roughness={0.04} metalness={0.1} transparent opacity={0.28} clearcoat={1} envMapIntensity={2} side={THREE.DoubleSide} depthWrite={false} userData={{ surf: "none" }} /></mesh>
      </group>
      <mesh position={[1.06, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow><cylinderGeometry args={[2.2, 2.2, 1.18, 48, 1, true, Math.PI / 2 - 0.4, 0.8]} /><meshPhysicalMaterial color="#8a7a5a" roughness={0.9} side={THREE.DoubleSide} userData={{ surf: "fabric" }} /></mesh>
      <mesh geometry={rbox(0.3, 0.42, 1.3, 0.08)} position={[0.72, 1.6, 0]}><meshPhysicalMaterial color="#5a3424" roughness={0.6} clearcoat={0.3} userData={{ surf: "fabric" }} /></mesh>
      {/* artillery wheels */}
      {[[-2.0, 0.48], [-0.9, 0.48], [2.3, 0.45]].flatMap(([x, r]) => [-1, 1].map((sd) => <group key={x + ":" + sd} position={[x, r, sd * 0.95]}><SpokeWheel r={r} /></group>))}
      {/* the Liberty V12 on its test stand */}
      <LibertyV12 pos={[-1.1, 1.0, 0]} s={0.9} turbo={turbo} heat={heat} />
      {Array.from({ length: 6 }).map((_, i) => {
        const u = (t * 0.5 + i / 6) % 1;
        return k > 0.02 ? <mesh key={"p" + i} position={[-2.6 - u * 1.5, 2.2 + u * 2, 0]} scale={(0.3 + u * 0.8) * k} layers={LAYER_FX}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#c9ccd6" transparent opacity={0.6 * (1 - u)} /></mesh> : null;
      })}
    </group>
  );
};

// ======================================================================================
// 1926 liner (two funnels)
// ======================================================================================
export const Liner: React.FC<{ pos?: V3; s?: number; smoke?: N }> = ({ pos = [0, 0, 0], s = 1, smoke = 1 }) => {
  const t = useT();
  const bob = Math.sin(t * 1.2) * 0.06;
  const k = clamp(num(smoke, t));
  const hull = useMemo(() => { // planform (x along the ship, z across) extruded up
    const g = extrude([[-6, -1.1], [-6.3, -0.6], [-6.35, 0.6], [-6, 1.1], [4.0, 1.25], [5.6, 0.7], [6.6, 0], [5.6, -0.7], [4.0, -1.25]], 2.0, 0.08);
    g.rotateX(-Math.PI / 2); g.translate(0, -0.3, 0); return g;
  }, []);
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]} rotation={[0, 0, Math.sin(t * 0.8) * 0.012]} scale={s}>
      <mesh geometry={hull} castShadow receiveShadow><Paint c="#1f2a3a" /></mesh>
      <mesh position={[0.2, -0.1, 0]} scale={[1.0, 1, 1]}><boxGeometry args={[12.6, 0.3, 2.5]} /><meshStandardMaterial color="#b8392f" /></mesh>
      <Box size={[9.4, 0.12, 2.3]} pos={[-0.4, 1.0, 0]} color="#b89a6a" rough={0.8} />
      {[[8.0, 0.8, 1.3], [6.4, 0.7, 2.1], [4.2, 0.6, 2.8]].map(([w, h, y], i) => (
        <group key={i}>
          <Box size={[w, h, 2.1 - i * 0.25]} pos={[-0.8, y, 0]} color="#f2f0ea" rough={0.5} ink />
          {Array.from({ length: Math.round(w * 2.4) }).map((_, j) => [-1, 1].map((sd) => <Box key={j + ":" + sd} size={[0.16, 0.16, 0.02]} pos={[-0.8 - w / 2 + 0.3 + j * 0.42, y + 0.05, sd * (1.06 - i * 0.125)]} color="#2a3a5c" rough={0.2} bevel={false} />))}
        </group>
      ))}
      {Array.from({ length: 18 }).map((_, j) => [-1, 1].map((sd) => <mesh key={"p" + j + sd} position={[-5.4 + j * 0.6, 0.45, sd * 1.27]}><circleGeometry args={[0.07, 12]} /><meshStandardMaterial color="#e6ecf4" side={THREE.DoubleSide} /></mesh>))}
      {[-3.6, -1.2, 1.2].map((x) => [-1, 1].map((sd) => <Box key={"lb" + x + sd} size={[0.9, 0.22, 0.3]} pos={[x, 2.75, sd * 0.85]} color="#f2f0ea" rough={0.5} />))}
      {[-1.8, 0.8].map((x) => (
        <group key={x}>
          <mesh position={[x, 4.1, 0]} castShadow><cylinderGeometry args={[0.46, 0.52, 2.2, 24]} /><meshPhysicalMaterial color="#e0a83a" roughness={0.4} clearcoat={0.4} /></mesh>
          <mesh position={[x, 5.0, 0]}><cylinderGeometry args={[0.47, 0.47, 0.4, 24]} /><meshStandardMaterial color="#1f1f26" /></mesh>
          <mesh position={[x, 4.3, 0]}><cylinderGeometry args={[0.47, 0.47, 0.12, 24]} /><meshStandardMaterial color="#f2f0ea" /></mesh>
          {Array.from({ length: 6 }).map((_, i) => {
            const u = (t * 0.4 + i / 6) % 1;
            return k > 0.02 ? <mesh key={i} position={[x - u * 2.6, 5.4 + u * 1.9, 0]} scale={(0.35 + u * 0.95) * k} layers={LAYER_FX}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#9a9ca8" transparent opacity={0.55 * (1 - u)} /></mesh> : null;
          })}
        </group>
      ))}
      {[-5.2, 4.6].map((x) => <Cyl key={x} r={0.05} h={4.2} pos={[x, 3.0, 0]} color="#6a5a4a" />)}
    </group>
  );
};

// ======================================================================================
// cut-away inline-4 on the bench (crank, conrods, pistons, valves, plugs, exhaust header → turbo)
// ======================================================================================
// ---------- engine parts (cached geometry) ----------
const rbCache: Record<string, THREE.BufferGeometry> = {};
const rbox = (w: number, h: number, d: number, r = 0.06) => { const k = [w, h, d, r].join(":"); return rbCache[k] ?? (rbCache[k] = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3))); };
const springGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => g ?? (g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 80 }, (_, i) => { const a = (i / 79) * TAU * 5.5; return new THREE.Vector3(Math.cos(a) * 0.065, (i / 79) * 0.3 - 0.15, Math.sin(a) * 0.065); })), 220, 0.011, 6, false)); })();
const tubeCache: Record<string, THREE.BufferGeometry> = {};
const tubeAlong = (key: string, pts: V3[], r: number) => tubeCache[key] ?? (tubeCache[key] = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 48, r, 14, false));
// H-section forged conrod along +Y (length L): two flanges + web, big-end eye with cap bolts, small-end eye
const HRod: React.FC<{ L: number }> = ({ L }) => (
  <group>
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.045, 0, 0]} castShadow><boxGeometry args={[0.025, L * 0.78, 0.09]} /><Metal c="#9aa2ad" rough={0.35} metal={0.9} /></mesh>)}
    <mesh castShadow><boxGeometry args={[0.07, L * 0.78, 0.03]} /><Metal c="#8a929d" rough={0.4} metal={0.9} /></mesh>
    <mesh position={[0, -L / 2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.13, 0.13, 0.1, 24]} /><Metal c="#9aa2ad" rough={0.35} metal={0.9} /></mesh>
    <mesh position={[0, -L / 2, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.075, 0.075, 0.104, 20]} /><Metal c="#e2e6ec" rough={0.15} metal={1} /></mesh>
    {[-1, 1].map((sd) => <mesh key={"b" + sd} position={[sd * 0.1, -L / 2 - 0.08, 0]}><cylinderGeometry args={[0.022, 0.022, 0.08, 6]} /><Metal c="#c9ced6" rough={0.25} /></mesh>)}
    <mesh position={[0, L / 2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.075, 0.075, 0.09, 20]} /><Metal c="#9aa2ad" rough={0.35} metal={0.9} /></mesh>
  </group>
);
export const Engine: React.FC<{ pos?: V3; s?: number; rpm?: number; boost?: N; turbo?: boolean; heat?: N; spark?: boolean }> = ({
  pos = [0, 0, 0], s = 1, rpm = 2.2, boost = 0, turbo = false, heat = 0.6, spark = true,
}) => {
  const t = useT();
  const b = clamp(num(boost, t)), h = clamp(num(heat, t));
  const crank = 0.36, rod = 1.0, crankY = 0.75;
  const xs = [-1.65, -0.55, 0.55, 1.65];
  const phase = [0, Math.PI, Math.PI, 0];
  const base = t * rpm * TAU;
  return (
    <group position={pos} scale={s}>
      {/* LOWER BLOCK (back half, sectioned): dark cast iron, bevelled, with vertical stiffening ribs and a cut face */}
      <mesh geometry={rbox(4.6, 2.0, 0.9, 0.08)} position={[0, 1.65, -0.6]} castShadow receiveShadow><Metal c="#3d424b" rough={0.72} metal={0.8} surf="cast" /></mesh>
      {Array.from({ length: 6 }).map((_, i) => <mesh key={"rib" + i} geometry={rbox(0.14, 1.8, 0.16, 0.04)} position={[-2.0 + i * 0.8, 1.6, -1.1]} castShadow><Metal c="#3a3f48" rough={0.72} metal={0.8} surf="cast" /></mesh>)}
      <mesh position={[0, 1.65, -0.14]}><boxGeometry args={[4.5, 1.9, 0.01]} /><Metal c="#5c626c" rough={0.5} metal={0.85} /></mesh>
      {/* SUMP: pressed pan with a flange lip, a row of flange bolts and a drain plug */}
      <mesh geometry={rbox(4.0, 0.5, 1.4, 0.12)} position={[0, 0.28, -0.2]} castShadow receiveShadow><Metal c="#2f343c" rough={0.55} metal={0.85} surf="cast" /></mesh>
      <mesh geometry={rbox(4.3, 0.06, 1.6, 0.02)} position={[0, 0.55, -0.2]} castShadow><Metal c="#3a3f48" rough={0.5} metal={0.85} /></mesh>
      {Array.from({ length: 12 }).map((_, i) => <mesh key={"sb" + i} position={[-2.0 + i * (4.0 / 11), 0.6, 0.58]}><cylinderGeometry args={[0.03, 0.03, 0.04, 6]} /><Metal c="#c9ced6" rough={0.25} /></mesh>)}
      <mesh position={[1.4, 0.05, 0.3]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.05, 6]} /><Metal c="#c9a24a" rough={0.3} /></mesh>
      {/* HEAD: brushed aluminium, gasket line, then the bevelled rocker cover with fins, perimeter bolts and oil filler cap */}
      <mesh geometry={rbox(4.7, 0.5, 1.7, 0.05)} position={[0, 2.9, -0.2]} castShadow receiveShadow><Metal c="#c4cad3" rough={0.32} metal={0.95} surf="metal" /></mesh>
      <mesh position={[0, 2.64, -0.2]}><boxGeometry args={[4.72, 0.03, 1.72]} /><meshStandardMaterial color="#1e1e24" roughness={0.8} /></mesh>
      <mesh geometry={rbox(4.5, 0.34, 1.2, 0.14)} position={[0, 3.32, -0.2]} castShadow receiveShadow><Metal c="#d6dbe2" rough={0.22} metal={0.95} surf="metal" /></mesh>
      {Array.from({ length: 9 }).map((_, i) => <mesh key={"fin" + i} geometry={rbox(0.07, 0.07, 0.9, 0.03)} position={[-2.0 + i * 0.5, 3.5, -0.2]}><Metal c="#b9bfc7" rough={0.25} metal={0.95} surf="metal" /></mesh>)}
      {Array.from({ length: 10 }).map((_, i) => <mesh key={"cb" + i} position={[-2.1 + i * (4.2 / 9), 3.2, 0.42]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.04, 6]} /><Metal c="#9aa1aa" rough={0.3} /></mesh>)}
      <mesh position={[1.6, 3.55, -0.2]}><cylinderGeometry args={[0.13, 0.13, 0.08, 24]} /><meshPhysicalMaterial color="#1a1a1e" roughness={0.5} /></mesh>
      {/* FRONT DRIVE: crank pulley + cam pulley with toothed belt (front end, -X) */}
      <group position={[-2.5, 0, 0]}>
        {[[crankY, 0.3], [2.95, 0.42]].map(([y, r], i) => (
          <group key={"pl" + i} position={[0, y, 0.0]} rotation={[t * rpm * TAU * (i ? 0.5 : 1), 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[r, r, 0.14, 40]} /><Metal c="#7a828e" rough={0.35} metal={0.9} /></mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[-0.075, 0, 0]}><cylinderGeometry args={[r * 0.35, r * 0.35, 0.02, 20]} /><Metal c="#c9ced6" rough={0.2} /></mesh>
            {[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[-0.075, Math.cos((k / 5) * TAU) * r * 0.62, Math.sin((k / 5) * TAU) * r * 0.62]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r * 0.12, r * 0.12, 0.022, 14]} /><meshStandardMaterial color="#2a2d33" /></mesh>)}
          </group>
        ))}
        {/* belt: two straight runs + wraps, black rubber with moulded teeth */}
        {[-1, 1].map((sd) => {
          const r0 = 0.3 + 0.02, r1 = 0.42 + 0.02, y0 = crankY, y1 = 2.95;
          const z0 = sd * r0, z1 = sd * r1, L = Math.hypot(y1 - y0, z1 - z0), ang = Math.atan2(z1 - z0, y1 - y0);
          return <group key={"belt" + sd} position={[0, (y0 + y1) / 2, (z0 + z1) / 2]} rotation={[ang, 0, 0]}>
            <mesh><boxGeometry args={[0.12, L, 0.03]} /><meshStandardMaterial color="#17181c" roughness={0.85} /></mesh>
            {Array.from({ length: 18 }).map((_, k) => <mesh key={k} position={[0, -L / 2 + ((k + (t * rpm * 3) % 1) / 18) * L, -sd * 0.02]}><boxGeometry args={[0.12, 0.03, 0.015]} /><meshStandardMaterial color="#222328" roughness={0.9} /></mesh>)}
          </group>;
        })}
        {[[crankY, 0.32, Math.PI], [2.95, 0.44, 0]].map(([y, r, a0], i) => <mesh key={"wrap" + i} position={[0, y, 0]} rotation={[a0 + Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.016, 6, 32, Math.PI]} /><meshStandardMaterial color="#17181c" roughness={0.85} /></mesh>)}
      </group>
      {/* crankshaft along X with throws and counterweights */}
      <mesh position={[0, crankY, 0.25]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, 4.6, 14]} /><Metal c="#c9ced6" /></mesh>
      {xs.map((x, i) => {
        const a = base + phase[i];
        const px = Math.sin(a) * crank, py = Math.cos(a) * crank;
        const yPin = crankY + py;
        const yPiston = crankY + py + Math.sqrt(rod * rod - px * px);
        const ang = Math.atan2(px, yPiston - yPin);
        const fire = spark && Math.cos(a) > 0.95;
        const intake = Math.max(0, Math.sin(a * 0.5 + 0.3));
        return (
          <group key={x} position={[x, 0, 0.25]}>
            {/* glass cylinder liner (front half cut away) */}
            <mesh position={[0, 2.0, 0]}><cylinderGeometry args={[0.42, 0.42, 1.3, 36, 1, true, Math.PI / 2, Math.PI]} /><meshPhysicalMaterial color="#aab3be" roughness={0.18} metalness={1} side={THREE.DoubleSide} envMapIntensity={1.3} userData={{ surf: "metal" }} /></mesh>
            <mesh position={[0, 2.0, 0]}><cylinderGeometry args={[0.46, 0.46, 1.3, 36, 1, true, Math.PI / 2, Math.PI]} /><meshPhysicalMaterial color="#6a717c" roughness={0.4} metalness={0.9} side={THREE.DoubleSide} /></mesh>
            {[2.65, 1.35].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[0, Math.PI / 2, 0]}><ringGeometry args={[0.42, 0.46, 36, 1, 0, Math.PI]} /><meshPhysicalMaterial color="#c4cad3" roughness={0.2} metalness={1} side={THREE.DoubleSide} /></mesh>)}
            {/* throw + counterweight */}
            <group position={[0, crankY, 0]} rotation={[0, 0, -a]}>
              <mesh position={[0, crank / 2, 0]} castShadow receiveShadow><boxGeometry args={[0.12, crank + 0.2, 0.22]} /><Metal c="#aeb6c2" rough={0.34} metal={0.85} /></mesh>
              <mesh position={[0, -0.18, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.12, 20, 1, false, Math.PI * 0.6, Math.PI * 0.8]} /><Metal c="#8e96a3" /></mesh>
            </group>
            {/* conrod pin → piston */}
            <group position={[px / 2, (yPin + yPiston) / 2, 0.02]} rotation={[0, 0, -ang]}><HRod L={rod} /></group>
            {/* piston: crown + ring land, slimmer skirt, wrist pin bosses */}
            <mesh position={[0, yPiston + 0.18, 0]} castShadow><cylinderGeometry args={[0.38, 0.38, 0.24, 36]} /><Metal c="#e4e8ed" rough={0.16} metal={1} /></mesh>
            <mesh position={[0, yPiston - 0.04, 0]} castShadow><cylinderGeometry args={[0.37, 0.355, 0.22, 36, 1, true]} /><Metal c="#d6dbe2" rough={0.22} metal={1} side={THREE.DoubleSide} /></mesh>
            <mesh position={[0, yPiston, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.06, 0.06, 0.6, 14]} /><Metal c="#f2f4f7" rough={0.1} metal={1} /></mesh>
            {[0, 1].map((k) => <mesh key={k} position={[0, yPiston + 0.2 + k * 0.08, 0]}><torusGeometry args={[0.385, 0.012, 6, 28]} /><meshStandardMaterial color="#5a5f68" /></mesh>)}
            {/* air charge (blue, denser with boost) + combustion flash */}
            <mesh position={[0, 2.35, 0]} scale={[0.36, 0.14 + 0.18 * b + 0.1 * intake, 0.36]} layers={LAYER_FX}><sphereGeometry args={[1, 14, 10]} /><meshBasicMaterial color={AIR} transparent opacity={0.22 + 0.5 * b} toneMapped={false} /></mesh>
            {fire ? <mesh position={[0, 2.45, 0]} scale={0.3 + 0.2 * b} layers={LAYER_FX}><sphereGeometry args={[1, 14, 10]} /><meshBasicMaterial color="#ffd36a" toneMapped={false} /></mesh> : null}
            {/* valves + spark plug */}
            {[-0.16, 0.16].map((vz, k) => { const vy = 2.78 - 0.06 * (k ? intake : 1 - intake), vx = k ? 0.14 : -0.14; return <group key={k}>
              <Cyl r={0.025} h={0.4} pos={[vx, vy, vz - 0.2]} color="#e8ecf0" />
              <mesh position={[vx, vy - 0.2, vz - 0.2]}><cylinderGeometry args={[0.09, 0.03, 0.04, 20]} /><meshPhysicalMaterial color="#c9a24a" roughness={0.25} metalness={1} /></mesh>
              <mesh geometry={springGeo()} position={[vx, vy + 0.08, vz - 0.2]} scale={[1, 0.6 + 0.4 * (k ? 1 - intake : intake), 1]}><meshPhysicalMaterial color="#3a6fbf" roughness={0.35} metalness={0.8} /></mesh>
              <mesh position={[vx, vy + 0.2, vz - 0.2]}><cylinderGeometry args={[0.075, 0.075, 0.025, 16]} /><Metal c="#c9ced6" rough={0.25} /></mesh>
            </group>; })}
            <Cyl r={0.05} h={0.35} pos={[0, 3.25, 0.1]} color="#f2f0ea" />
          </group>
        );
      })}
      {/* exhaust header (4 into 1) glowing with heat → collector */}
      {/* tubular exhaust manifold: each runner leaves its port, bends down and sweeps into the 4-into-1 collector */}
      {xs.map((x, i) => <mesh key={"h" + x} geometry={tubeAlong("ex" + i, [[x, 2.85, 0.55], [x, 2.85, 0.95], [x + 0.2, 2.45, 1.1], [(x + 2.6) / 2 + 0.2, 2.25, 1.05], [2.45, 2.3, 0.9], [2.75, 2.35, 0.85]], 0.085)} castShadow><Metal c={mix("#5a5660", "#8a4a32", h)} glow={0.25 * h} rough={0.55} metal={0.85} surf="cast" /></mesh>)}
      {xs.map((x) => <mesh key={"hf" + x} position={[x, 2.85, 0.56]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.05, 6]} /><Metal c="#6a6e76" rough={0.5} /></mesh>)}
      <mesh position={[2.8, 2.35, 0.85]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.14, 0.3, 24]} /><Metal c={mix("#5a5660", "#8a4a32", h)} glow={0.3 * h} rough={0.55} metal={0.85} surf="cast" /></mesh>
      {/* intake runners on the back */}
      {xs.map((x) => <mesh key={"i" + x} position={[x, 2.95, -1.2]} rotation={[0.6, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.9, 12]} /><Metal c="#c9ced6" /></mesh>)}
      <mesh position={[0, 3.35, -1.5]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 4.0, 18]} /><Metal c="#c9ced6" /></mesh>
      {turbo ? <Turbo pos={[3.6, 2.2, 0.4]} s={0.55} rotY={0} heat={heat} spin={22} flow={1} air={0.6 + 0.4 * b} /> : null}
    </group>
  );
};

// ---------- an A4 sheet with a tiny 3-cylinder block on it ----------
export const SheetEngine: React.FC<{ pos?: V3 }> = ({ pos = [0, 1, 0] }) => (
  <group position={pos}>
    <Box size={[2.1, 0.02, 2.97]} pos={[0, 0, 0]} color="#f6f6f2" rough={0.9} bevel={false} />
    <Box size={[1.5, 1.0, 1.9]} pos={[0, 0.52, 0]} color="#7a8294" rough={0.45} ink />
    <Box size={[1.4, 0.2, 1.8]} pos={[0, 1.1, 0]} color="#b8392f" rough={0.35} ink />
    {[-0.55, 0, 0.55].map((z) => <Cyl key={z} r={0.06} h={0.2} pos={[0, 1.28, z]} color="#f2f0ea" />)}
    <Turbo pos={[0.95, 0.75, 0]} s={0.22} rotY={Math.PI / 2} heat={0.3} spin={20} flow={0.6} />
  </group>
);
