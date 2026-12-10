// ep19 — detailed mechanical parts, modelled in code (maquette PBR materials; the world outline pass draws their ink):
// RealWheel (rounded tyre, concave 5-double-spoke alloy rim, lug nuts, drilled disc + red caliper),
// MotorPro (finned cast housing, bolted cover, laminated poles wound with copper turns, N|S rotor, electronics box
// with PCB, inductors, capacitors and 3 glowing copper leads), GearTrain (3-stage reduction on a steel bench with
// ball bearings), Bicycle (two-tone frame, spoked wheels, drivetrain, anchored LED headlight + brass horn) and the
// ChargePort + ChargeGun (Type 2 socket with LED ring, gun inserted, braided cable).
import React, { useMemo } from "react";
import * as THREE from "three";
import { CBox, CCyl, Cel, Glow, GlowBulb } from "../engine/kit2";
import type { V3 } from "../engine/Stage";
import { LAYER_FX } from "../engine/Stage";
import { useT } from "../ep6/sets";

type N = number | ((t: number) => number);
const num = (v: N, t: number) => (typeof v === "function" ? v(t) : v);
const TAU = Math.PI * 2;

// ---------- shared materials ----------
const mat = (o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(o); m.userData.surf = "none"; return m; };
const M = {
  rubber: () => mat({ color: "#1b1c20", roughness: 0.72, metalness: 0 }),
  rubberDark: () => mat({ color: "#121316", roughness: 0.8 }),
  alloy: () => mat({ color: "#d7dbe2", roughness: 0.28, metalness: 0.85 }),
  chrome: () => mat({ color: "#eef1f5", roughness: 0.12, metalness: 1 }),
  steel: () => mat({ color: "#8d96a3", roughness: 0.35, metalness: 0.75 }),
  darkSteel: () => mat({ color: "#4a515c", roughness: 0.38, metalness: 0.8 }),
  bronze: () => mat({ color: "#b8783a", roughness: 0.3, metalness: 0.85 }),
  copper: () => mat({ color: "#c8722e", roughness: 0.25, metalness: 0.85 }),
  redPaint: () => mat({ color: "#d6342c", roughness: 0.35, metalness: 0.2 }),
};
const useMats = () => useMemo(() => Object.fromEntries(Object.entries(M).map(([k, f]) => [k, f()])) as Record<keyof typeof M, THREE.MeshStandardMaterial>, []);

// ---------- gear geometry (bevelled teeth, optional lightening holes) ----------
const gearCache = new Map<string, THREE.ExtrudeGeometry>();
export const gearGeo = (r: number, teeth: number, th: number, holes = 0, hub = 0.12) => {
  const key = `${r}:${teeth}:${th}:${holes}:${hub}`;
  if (gearCache.has(key)) return gearCache.get(key)!;
  const sh = new THREE.Shape();
  const td = r * 0.1 + 0.02, steps = teeth * 8;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU, q = (i % 8) / 8;
    // trapezoid tooth: rise, flat top, fall, root (reads as an involute tooth at this size)
    const k = q < 0.15 ? q / 0.15 : q < 0.45 ? 1 : q < 0.6 ? 1 - (q - 0.45) / 0.15 : 0;
    const rr = r - td + td * k;
    if (i === 0) sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const hp = new THREE.Path(); hp.absarc(0, 0, r * hub, 0, TAU, true); sh.holes.push(hp);
  for (let i = 0; i < holes; i++) { const a = (i / holes) * TAU + 0.3; const h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.15, 0, TAU, true); sh.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: Math.min(0.02, r * 0.03), bevelThickness: 0.02, bevelSegments: 2, curveSegments: 12 });
  g.translate(0, 0, -th / 2); gearCache.set(key, g); return g;
};

// ================= RealWheel =================
const lathe = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** car wheel, axle along local +z (outer face towards +z). spin = rotation angle (rad); heat 0..1 makes the disc glow */
export const RealWheel: React.FC<{ r?: number; w?: number; spin?: number; heat?: number; caliper?: string }> = ({ r = 0.355, w = 0.24, spin = 0, heat = 0, caliper = "#d6342c" }) => {
  const m = useMats();
  const geo = useMemo(() => {
    const ri = r * 0.68, hw = w / 2;
    // tyre: rounded flanks (half-ellipse section) — never a sharp cylinder
    const tyrePts: [number, number][] = [];
    for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + (i / 24) * Math.PI; tyrePts.push([ri + (r - ri) * (0.5 + 0.5 * Math.cos(a)) * 0.98 + (r - ri) * 0.02, hw * Math.sin(a)]); }
    const tyre = lathe([[ri, -hw * 0.9], ...tyrePts, [ri, hw * 0.9]], 64);
    // rim barrel: concave dish from the lip to the hub face
    const rim = lathe([[ri * 0.98, -hw * 0.85], [ri * 1.02, -hw * 0.9], [ri * 1.04, hw * 0.92], [ri * 0.98, hw * 0.95], [ri * 0.93, hw * 0.75], [ri * 0.9, -hw * 0.6]], 48);
    const disc = new THREE.CylinderGeometry(ri * 0.82, ri * 0.82, 0.03, 40);
    return { ri, hw, tyre, rim, disc };
  }, [r, w]);
  const glow = heat > 0.02 ? new THREE.Color("#5a5f68").lerp(new THREE.Color("#ff5a1a"), heat) : null;
  const discMat = useMemo(() => mat({ color: "#a7adb6", roughness: 0.35, metalness: 0.85 }), []);
  discMat.emissive = glow ?? new THREE.Color("#000000"); discMat.emissiveIntensity = heat * 1.6;
  const caliperMat = useMemo(() => mat({ color: caliper, roughness: 0.35, metalness: 0.2 }), [caliper]);
  const { ri, hw } = geo;
  return (
    <group>
      {/* fixed parts: caliper (does not spin), hugging the disc at the top-rear */}
      <group position={[-ri * 0.55, ri * 0.55, -hw * 0.15]} rotation={[0, 0, Math.PI / 4]}>
        <mesh material={caliperMat} castShadow><boxGeometry args={[ri * 0.5, ri * 0.22, 0.09]} /></mesh>
        <mesh material={caliperMat} position={[0, ri * 0.12, 0]}><boxGeometry args={[ri * 0.38, ri * 0.06, 0.1]} /></mesh>
      </group>
      <group rotation={[0, 0, spin]}>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <mesh geometry={geo.tyre} material={m.rubber} castShadow receiveShadow />
          {/* tread ribs */}
          {[-0.55, -0.18, 0.18, 0.55].map((k) => <mesh key={k} position={[0, k * hw, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.rubberDark}><torusGeometry args={[r * 0.995, 0.006, 4, 64]} /></mesh>)}
          <mesh geometry={geo.rim} material={m.alloy} castShadow />
          <mesh position={[0, hw * 0.92, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.chrome}><torusGeometry args={[ri * 1.0, 0.012, 8, 48]} /></mesh>
          {/* drilled, vented disc behind the spokes */}
          <mesh geometry={geo.disc} material={discMat} position={[0, -hw * 0.15, 0]} />
          {Array.from({ length: 18 }).map((_, i) => <mesh key={i} position={[Math.cos((i / 18) * TAU) * ri * 0.62, -hw * 0.15 + 0.016, Math.sin((i / 18) * TAU) * ri * 0.62]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.009, 8]} /><meshBasicMaterial color="#2a2c32" /></mesh>)}
          <mesh position={[0, -hw * 0.15, 0]} material={m.darkSteel}><cylinderGeometry args={[ri * 0.34, ri * 0.34, 0.05, 24]} /></mesh>
        </group>
        {/* 5 double spokes, sculpted towards the hub (concave face) */}
        {Array.from({ length: 5 }).map((_, i) => [-0.09, 0.09].map((d) => {
          const a = (i / 5) * TAU + d;
          return <group key={i + ":" + d} rotation={[0, 0, a]}>
            <mesh material={m.alloy} position={[ri * 0.52, 0, hw * 0.78]} rotation={[0, -0.22, 0]} castShadow><boxGeometry args={[ri * 0.82, ri * 0.075, 0.03]} /></mesh>
          </group>;
        }))}
        {/* hub, centre cap with emblem, 5 chrome lug nuts */}
        <mesh material={m.alloy} position={[0, 0, hw * 0.86]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[ri * 0.24, ri * 0.28, 0.05, 24]} /></mesh>
        <mesh material={m.chrome} position={[0, 0, hw * 0.92]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[ri * 0.11, ri * 0.11, 0.02, 20]} /></mesh>
        <mesh position={[0, 0, hw * 0.935]}><circleGeometry args={[ri * 0.06, 16]} /><meshStandardMaterial color="#d6342c" metalness={0.4} roughness={0.3} /></mesh>
        {Array.from({ length: 5 }).map((_, i) => { const a = (i / 5) * TAU + Math.PI / 5; return <mesh key={i} material={m.chrome} position={[Math.cos(a) * ri * 0.18, Math.sin(a) * ri * 0.18, hw * 0.91]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.013, 0.013, 0.03, 6]} /></mesh>; })}
      </group>
    </group>
  );
};

// ================= MotorPro =================
/** turns of enamelled copper wire wound around one laminated pole (radial along local +x) */
const Coil: React.FC<{ lit: number; color: string; copper: THREE.Material; core: THREE.Material }> = ({ lit, color, copper, core }) => {
  const litMat = useMemo(() => mat({ color: "#c8722e", roughness: 0.25, metalness: 0.85 }), []);
  litMat.emissive = new THREE.Color(color); litMat.emissiveIntensity = lit * 2.4;
  const wire = lit > 0.05 ? litMat : copper;
  return <group>
    {/* laminated core: stacked steel sheets */}
    {Array.from({ length: 7 }).map((_, i) => <mesh key={i} material={core} position={[0, 0, -0.21 + i * 0.07]}><boxGeometry args={[0.46, 0.17, 0.05]} /></mesh>)}
    <mesh material={core} position={[0.25, 0, 0]}><boxGeometry args={[0.06, 0.36, 0.5]} /></mesh>
    {/* the winding: rectangular turns side by side along the pole */}
    {Array.from({ length: 9 }).map((_, i) => <mesh key={"w" + i} material={wire} position={[-0.17 + i * 0.042, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1.45, 1, 1]}><torusGeometry args={[0.15, 0.022, 6, 20]} /></mesh>)}
  </group>;
};
export const MotorPro: React.FC<{ pos?: V3; s?: number; rot?: N; phase?: N; glow?: N; regen?: boolean; rotY?: number; box?: boolean }> = ({
  pos = [0, 0, 0], s = 1, rot = 0, phase = -1, glow = 0, regen = false, rotY = 0, box = true,
}) => {
  const t = useT();
  const m = useMats();
  const r = num(rot, t), ph = num(phase, t), gl = Math.max(0, Math.min(1, num(glow, t)));
  const n = 6;
  const finGeo = useMemo(() => new THREE.BoxGeometry(0.09, 0.2, 1.3), []);
  const leadMat = useMemo(() => { const x = mat({ color: "#ff9a40", roughness: 0.2, metalness: 0.4, transparent: true, opacity: 0.85 }); return x; }, []);
  leadMat.emissive = new THREE.Color(regen ? "#38bdf8" : "#ffb347"); leadMat.emissiveIntensity = 0.4 + gl * 2.2;
  const leads = useMemo(() => [-0.35, 0, 0.35].map((x) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(x * 0.6, 1.12, 0.12), new THREE.Vector3(x * 0.75, 1.5, 0.22), new THREE.Vector3(x, 1.82, -0.05),
  ]), 20, 0.05, 8, false)), []);
  return (
    <group position={pos} scale={s} rotation={[0, rotY, 0]}>
      {/* cast housing: cylinder behind the open front, longitudinal cooling fins, bolted front cover, feet */}
      <mesh material={m.steel} position={[0, 0, -0.75]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[1.5, 1.5, 1.35, 48, 1, true]} /></mesh>
      <mesh material={m.darkSteel} position={[0, 0, -1.43]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.5, 1.5, 0.08, 48]} /></mesh>
      {Array.from({ length: 28 }).map((_, i) => { const a = (i / 28) * TAU; if (Math.abs(Math.sin(a) + 1) < 0.15) return null;
        return <mesh key={i} geometry={finGeo} material={m.steel} position={[Math.cos(a) * 1.58, Math.sin(a) * 1.58, -0.75]} rotation={[0, 0, a]} castShadow />; })}
      <mesh material={m.steel} rotation={[0, 0, 0]} castShadow><torusGeometry args={[1.47, 0.12, 12, 64]} /></mesh>
      {Array.from({ length: 12 }).map((_, i) => { const a = (i / 12) * TAU; return <mesh key={"b" + i} material={m.chrome} position={[Math.cos(a) * 1.47, Math.sin(a) * 1.47, 0.12]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.055, 0.05, 6]} /></mesh>; })}
      {[-1, 1].map((sd) => <group key={sd} position={[sd * 0.9, -1.55, -0.75]}><CBox s={[0.5, 0.35, 1.2]} c="#59616d" metal={0.6} /><CBox s={[0.75, 0.1, 1.35]} p={[0, -0.2, 0]} c="#4a515c" metal={0.6} /></group>)}
      {/* stator: 6 laminated poles wound with copper */}
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * TAU + Math.PI / 2;
        const d = ph < 0 ? 0 : Math.max(0, 1 - Math.abs(((((ph - i) % n) + n + n / 2) % n) - n / 2) * 1.1);
        const lit = Math.max(gl * 0.3, d * gl);
        return <group key={i} position={[Math.cos(a) * 1.08, Math.sin(a) * 1.08, -0.1]} rotation={[0, 0, a + Math.PI]}>
          <Coil lit={lit} color={regen ? "#7fd8ff" : "#ffbe44"} copper={m.copper} core={m.darkSteel} />
          {lit > 0.3 ? <GlowBulb p={[0.1, 0, 0.35]} r={0.01} c={regen ? "#38bdf8" : "#ffbe44"} intensity={3.5 * lit} dist={2.2} halo={0.3 * lit} /> : null}
        </group>;
      })}
      {/* rotor N | S with a chamfered polished shaft */}
      <group rotation={[0, 0, r + Math.PI / 2]}>
        <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.66, 0.66, 0.3, 40, 1, false, 0, Math.PI]} /><Cel c="#e6483d" /></mesh>
        <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.66, 0.66, 0.3, 40, 1, false, Math.PI, Math.PI]} /><Cel c="#3b9eff" /></mesh>
        <RotorLetters />
      </group>
      <mesh material={m.chrome} position={[0, 0, 0.45]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.7, 24]} /></mesh>
      <mesh material={m.chrome} position={[0, 0, 0.83]} rotation={[-Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.11, 0.06, 24]} /></mesh>
      {box ? <>
        {/* cable glands on top of the housing + 3 thick glowing copper leads up to the electronics box */}
        {[-0.35, 0, 0.35].map((x) => <CCyl key={x} r={0.09} h={0.12} p={[x * 0.6, 1.12, 0.12]} c="#c9ced8" metal={0.7} />)}
        {leads.map((g, i) => <mesh key={i} geometry={g} material={leadMat} />)}
        <group position={[0, 1.74, -0.35]}>
          {/* saddle bracket on the housing + open box: base + low walls */}
          {[-0.7, 0.7].map((x) => <CBox key={"br" + x} s={[0.12, 0.2, 0.9]} p={[x, -0.12, 0]} c="#59616d" metal={0.6} />)}
          <CBox s={[2.0, 0.08, 1.1]} c="#c9ced8" metal={0.6} />
          {[-1, 1].map((sd) => <CBox key={sd} s={[2.0, 0.32, 0.06]} p={[0, 0.16, sd * 0.53]} c="#d8dce4" metal={0.6} />)}
          {[-1, 1].map((sd) => <CBox key={"e" + sd} s={[0.06, 0.32, 1.1]} p={[sd * 0.97, 0.16, 0]} c="#d8dce4" metal={0.6} />)}
          <CBox s={[1.84, 0.04, 0.96]} p={[0, 0.07, 0]} c="#2f8f4a" />
          {/* 6 inductors (black, yellow core) in front, 3 blue electrolytic capacitors behind */}
          {Array.from({ length: 6 }).map((_, i) => <group key={i} position={[-0.75 + i * 0.3, 0.2, 0.2]}>
            <CBox s={[0.2, 0.2, 0.2]} c="#1c1d22" /><CBox s={[0.21, 0.06, 0.21]} p={[0, 0.02, 0]} c="#f2c230" />
          </group>)}
          {[-0.45, 0, 0.45].map((x) => <group key={x} position={[x, 0.27, -0.25]}><CCyl r={0.12} h={0.4} c="#2f6fd8" /><CCyl r={0.122} h={0.04} p={[0, 0.2, 0]} c="#c9ced8" metal={0.7} /></group>)}
        </group>
      </> : null}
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
  return <mesh position={[0, 0, 0.18]} rotation={[0, 0, -Math.PI / 2]}><planeGeometry args={[1.3, 1.3]} /><meshBasicMaterial map={tex} transparent toneMapped={false} /></mesh>;
};

// ================= GearTrain =================
const ArcArrow: React.FC<{ r: number; a0: number; a1: number; color: string; th?: number }> = ({ r, a0, a1, color, th = 0.05 }) => {
  const dir = Math.sign(a1 - a0);
  return <group>
    <mesh rotation={[0, 0, Math.min(a0, a1)]} layers={LAYER_FX}><torusGeometry args={[r, th, 8, 40, Math.abs(a1 - a0)]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
    <mesh position={[Math.cos(a1) * r, Math.sin(a1) * r, 0]} rotation={[0, 0, a1 + (dir > 0 ? 0 : Math.PI)]} layers={LAYER_FX}><coneGeometry args={[th * 2.6, th * 5, 14]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
  </group>;
};
/** ball bearing in a pillow block, axle along z */
const Bearing: React.FC<{ p: V3; r?: number; m: Record<string, THREE.Material> }> = ({ p, r = 0.16, m }) => (
  <group position={p}>
    <CBox s={[r * 3, r * 1.4, 0.16]} p={[0, -r * 0.55, 0]} c="#4a515c" metal={0.7} />
    <mesh material={m.darkSteel}><torusGeometry args={[r * 1.05, r * 0.28, 10, 28]} /></mesh>
    <mesh material={m.steel}><torusGeometry args={[r * 0.55, r * 0.12, 8, 24]} /></mesh>
    {Array.from({ length: 10 }).map((_, i) => <mesh key={i} material={m.chrome} position={[Math.cos((i / 10) * TAU) * r * 0.8, Math.sin((i / 10) * TAU) * r * 0.8, 0]}><sphereGeometry args={[r * 0.17, 10, 8]} /></mesh>)}
  </group>
);
const Gear: React.FC<{ r: number; teeth: number; th: number; m: THREE.Material; ribs?: boolean; bolts?: boolean; holes?: number }> = ({ r, teeth, th, m: gm, ribs = false, bolts = false, holes = 0 }) => {
  const mm = useMats();
  return <group>
    <mesh geometry={gearGeo(r, teeth, th, holes, ribs ? 0.16 : 0.14)} material={gm} castShadow receiveShadow />
    {ribs ? <>
      {/* thick outer rim + radial ribs + hub */}
      {Array.from({ length: 6 }).map((_, i) => <mesh key={i} material={gm} rotation={[0, 0, (i / 6) * TAU]} position={[0, 0, 0]}><boxGeometry args={[r * 1.6, r * 0.08, th * 1.25]} /></mesh>)}
    </> : null}
    <mesh material={gm} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r * 0.24, r * 0.24, th * 1.5, 24]} /></mesh>
    {/* keyway notch */}
    <mesh material={mm.rubberDark} position={[0, r * 0.13, th * 0.76]}><boxGeometry args={[r * 0.05, r * 0.07, 0.01]} /></mesh>
    {bolts ? Array.from({ length: 4 }).map((_, i) => { const a = (i / 4) * TAU + Math.PI / 4; return <group key={i} position={[Math.cos(a) * r * 0.17, Math.sin(a) * r * 0.17, th * 0.76]}>
      <mesh material={mm.darkSteel} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r * 0.035, r * 0.035, 0.02, 16]} /></mesh>
      <mesh position={[0, 0, 0.012]}><circleGeometry args={[r * 0.016, 6]} /><meshBasicMaterial color="#15161a" /></mesh>
    </group>; }) : null}
  </group>;
};
/** 3-stage reduction: fast steel pinion → bronze idler (with its own small steel gear) → big bronze output wheel.
 *  rot(t) = pinion angle. Laid out in the x-y plane, shafts along z, on a steel bench with ball bearings. */
export const GearTrain: React.FC<{ pos?: V3; s?: number; rot?: N; arrows?: boolean }> = ({ pos = [0, 0, 0], s = 1, rot = 0, arrows = true }) => {
  const t = useT();
  const m = useMats();
  const a = num(rot, t);
  const rp = 0.26, ri = 0.62, rs = 0.26, ro = 0.95;           // pinion, idler, idler-small, output radii
  const zP = 12, zI = 30, zS = 12, zO = 44;
  const Pp: V3 = [0.95, 0.95, 0], Pi: V3 = [0.95 - (rp + ri) * 0.96, 0.95, 0];
  const ang = -0.95;                                              // output wheel below-left of the idler
  const Po: V3 = [Pi[0] + Math.cos(ang + Math.PI) * (rs + ro) * 0.96 * 0.55, Pi[1] - (rs + ro) * 0.96 * 0.83, 0];
  const aI = -a * (zP / zI), aO = -aI * (zS / zO);
  return (
    <group position={pos} scale={s}>
      {/* bench: steel base plate + rear upright carrying the bearings */}
      <CBox s={[3.4, 0.14, 1.2]} p={[-0.25, -0.65, 0]} c="#59616d" metal={0.65} />
      <CBox s={[2.6, 1.7, 0.1]} p={[-0.15, 0.3, -0.45]} c="#4f5662" metal={0.7} />
      {[Pp, Pi, Po].map((p, i) => <group key={i}>
        <Bearing p={[p[0], p[1], -0.32]} r={i === 2 ? 0.2 : 0.15} m={m} />
        <mesh material={m.chrome} position={[p[0], p[1], 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[i === 2 ? 0.08 : 0.055, i === 2 ? 0.08 : 0.055, 0.9, 20]} /></mesh>
      </group>)}
      <group position={Pp} rotation={[0, 0, a]}><Gear r={rp} teeth={zP} th={0.22} m={m.darkSteel} /></group>
      <group position={Pi} rotation={[0, 0, aI]}>
        <Gear r={ri} teeth={zI} th={0.18} m={m.bronze} holes={5} bolts />
        <group position={[0, 0, 0.2]}><Gear r={rs} teeth={zS} th={0.16} m={m.steel} /></group>
      </group>
      <group position={[Po[0], Po[1], 0.2]} rotation={[0, 0, aO]}><Gear r={ro} teeth={zO} th={0.22} m={m.bronze} ribs bolts /></group>
      {arrows ? <>
        <group position={[Pp[0], Pp[1], 0.3]}><ArcArrow r={rp * 1.55} a0={-0.4} a1={-Math.PI * 1.1} color="#f2c230" th={0.035} /></group>
        <group position={[Po[0], Po[1], 0.42]}><ArcArrow r={ro * 1.12} a0={Math.PI * 0.55} a1={Math.PI * 0.95} color="#3ab4f2" th={0.05} /></group>
      </> : null}
    </group>
  );
};

// ================= Bicycle =================
const tubeBetween = (a: V3, b: V3) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const mid = va.clone().add(vb).multiplyScalar(0.5), len = va.distanceTo(vb);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return { mid, len, q };
};
const Tube: React.FC<{ a: V3; b: V3; r?: number; m: THREE.Material }> = ({ a, b, r = 0.022, m }) => {
  const { mid, len, q } = useMemo(() => tubeBetween(a, b), [a[0], a[1], a[2], b[0], b[1], b[2]]);
  return <mesh position={mid} quaternion={q} material={m} castShadow><cylinderGeometry args={[r, r, len, 12]} /></mesh>;
};
const BikeWheel: React.FC<{ r?: number; spin?: number; m: Record<string, THREE.Material> }> = ({ r = 0.34, spin = 0, m }) => (
  <group rotation={[0, 0, spin]}>
    <mesh material={m.rubber} castShadow><torusGeometry args={[r, 0.028, 12, 48]} /></mesh>
    <mesh material={m.alloy}><torusGeometry args={[r - 0.035, 0.012, 8, 48]} /></mesh>
    <mesh material={m.alloy}><torusGeometry args={[r - 0.05, 0.006, 6, 48]} /></mesh>
    {/* 32 crossed spokes from the two hub flanges */}
    {Array.from({ length: 32 }).map((_, i) => {
      const a = (i / 32) * TAU, side = i % 2 ? 1 : -1, off = side * 0.35;
      const p0: V3 = [Math.cos(a + off) * 0.03, Math.sin(a + off) * 0.03, side * 0.03];
      const p1: V3 = [Math.cos(a) * (r - 0.05), Math.sin(a) * (r - 0.05), 0];
      return <Tube key={i} a={p0} b={p1} r={0.0035} m={m.chrome} />;
    })}
    <mesh material={m.chrome} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.09, 16]} /></mesh>
  </group>
);
/** a proper bicycle (front = +x, wheels in the x-y plane): two-tone frame, spoked wheels, drivetrain, anchored
 *  LED headlight on the stem and a brass horn clamped on the bar. light(t) 0..1 lights the headlight (dynamo) */
export const Bicycle: React.FC<{ pos?: V3; s?: number; spin?: N; light?: N; frame?: string }> = ({ pos = [0, 0, 0], s = 1, spin = 0, light = 0, frame = "#2a5fd0" }) => {
  const t = useT();
  const m = useMats();
  const sp = num(spin, t), li = Math.max(0, Math.min(1, num(light, t)));
  const paint = useMemo(() => mat({ color: frame, roughness: 0.3, metalness: 0.55 }), [frame]);
  const white = useMemo(() => mat({ color: "#f2f2ee", roughness: 0.35, metalness: 0.2 }), []);
  const brass = useMemo(() => mat({ color: "#d4a640", roughness: 0.25, metalness: 0.9 }), []);
  const R = 0.34, rear: V3 = [-0.52, R, 0], front: V3 = [0.55, R, 0], bb: V3 = [-0.02, 0.3, 0];
  const seatTop: V3 = [-0.16, 0.86, 0], headTop: V3 = [0.4, 0.86, 0], headBot: V3 = [0.44, 0.7, 0];
  const chain = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(bb[0], bb[1] + 0.1, 0.06), new THREE.Vector3(rear[0], rear[1] + 0.045, 0.06),
      new THREE.Vector3(rear[0] - 0.045, rear[1], 0.06), new THREE.Vector3(rear[0], rear[1] - 0.045, 0.06), new THREE.Vector3(bb[0], bb[1] - 0.1, 0.06),
      new THREE.Vector3(bb[0] + 0.1, bb[1], 0.06)], true);
    return new THREE.TubeGeometry(c, 60, 0.007, 6, true);
  }, []);
  return (
    <group position={pos} scale={s}>
      <group position={rear}><BikeWheel r={R} spin={sp} m={m} /></group>
      <group position={front}><BikeWheel r={R} spin={sp} m={m} /></group>
      {/* frame: top tube, down tube, seat tube, chain stays, seat stays (cobalt), fork (white) */}
      <Tube a={seatTop} b={headTop} r={0.024} m={paint} />
      <Tube a={headBot} b={bb} r={0.028} m={paint} />
      <Tube a={seatTop} b={bb} r={0.024} m={paint} />
      {[-1, 1].map((sd) => <group key={sd}>
        <Tube a={[bb[0], bb[1], sd * 0.04]} b={[rear[0], rear[1], sd * 0.045]} r={0.014} m={paint} />
        <Tube a={[seatTop[0] + 0.02, seatTop[1] - 0.04, sd * 0.02]} b={[rear[0], rear[1], sd * 0.045]} r={0.012} m={paint} />
        <Tube a={[headBot[0], headBot[1], sd * 0.02]} b={[front[0], front[1], sd * 0.045]} r={0.016} m={white} />
      </group>)}
      <Tube a={headBot} b={headTop} r={0.032} m={white} />
      {/* seat post + saddle */}
      <Tube a={seatTop} b={[seatTop[0] - 0.03, seatTop[1] + 0.12, 0]} r={0.014} m={m.chrome} />
      <mesh position={[seatTop[0] - 0.04, seatTop[1] + 0.15, 0]} scale={[1.6, 0.35, 0.75]} material={m.rubberDark} castShadow><sphereGeometry args={[0.09, 16, 10]} /></mesh>
      {/* stem + handlebar with grips */}
      <Tube a={headTop} b={[headTop[0] + 0.02, headTop[1] + 0.1, 0]} r={0.016} m={m.chrome} />
      <Tube a={[headTop[0] + 0.02, headTop[1] + 0.1, 0]} b={[headTop[0] + 0.1, headTop[1] + 0.11, 0]} r={0.014} m={m.chrome} />
      <Tube a={[headTop[0] + 0.1, headTop[1] + 0.11, -0.26]} b={[headTop[0] + 0.1, headTop[1] + 0.11, 0.26]} r={0.013} m={m.chrome} />
      {[-1, 1].map((sd) => <mesh key={sd} material={m.rubberDark} position={[headTop[0] + 0.1, headTop[1] + 0.11, sd * 0.24]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.019, 0.019, 0.1, 12]} /></mesh>)}
      {/* LED headlight bolted to the stem with a metal bracket */}
      <group position={[headTop[0] + 0.06, headTop[1] + 0.02, 0]}>
        <CBox s={[0.08, 0.02, 0.03]} p={[0.03, 0, 0]} c="#c9ced8" metal={0.8} />
        <group position={[0.1, 0, 0]}>
          <mesh material={m.rubberDark} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.03, 0.08, 16]} /></mesh>
          <mesh material={m.chrome} position={[0.042, 0, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.034, 0.006, 6, 20]} /></mesh>
          <mesh position={[0.043, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.03, 20]} />{li > 0.05 ? <Glow c="#fff6c8" opacity={0.6 + 0.4 * li} /> : <meshStandardMaterial color="#e8eaee" roughness={0.1} />}</mesh>
          {li > 0.2 ? <GlowBulb p={[0.12, 0, 0]} r={0.01} c="#fff2b0" intensity={8 * li} dist={5} halo={0.5 * li} /> : null}
        </group>
      </group>
      {/* brass horn with a black rubber bulb, clamped on the bar */}
      <group position={[headTop[0] + 0.1, headTop[1] + 0.11, -0.14]}>
        <mesh material={m.chrome}><torusGeometry args={[0.018, 0.005, 6, 16]} /></mesh>
        <mesh material={brass} position={[0.07, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.03, 0.1, 16, 1, true]} /></mesh>
        <mesh material={brass} position={[0.01, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.008, 0.008, 0.06, 8]} /></mesh>
        <mesh material={m.rubberDark} position={[-0.04, 0.02, 0]}><sphereGeometry args={[0.03, 14, 10]} /></mesh>
      </group>
      {/* drivetrain: chainring, rear cog, chain, cranks, pedals */}
      <group position={[bb[0], bb[1], 0.06]} rotation={[0, 0, -sp * 0.6]}>
        <mesh geometry={gearGeo(0.1, 32, 0.008, 5, 0.2)} material={m.chrome} />
        {[0, Math.PI].map((a, i) => <group key={i} rotation={[0, 0, a]}>
          <CBox s={[0.17, 0.025, 0.015]} p={[0.085, 0, (i ? -1 : 1) * 0.04]} c="#1c1d22" />
          <CBox s={[0.08, 0.02, 0.09]} p={[0.17, 0, (i ? -1 : 1) * 0.08]} c="#1c1d22" />
        </group>)}
      </group>
      <group position={[rear[0], rear[1], 0.06]} rotation={[0, 0, -sp]}><mesh geometry={gearGeo(0.045, 14, 0.006, 0, 0.3)} material={m.chrome} /></group>
      <mesh geometry={chain} material={m.darkSteel} />
      {/* bottle dynamo on the rear seat stay, its roller on the tyre */}
      <group position={[rear[0] + 0.12, rear[1] + 0.25, 0.05]} rotation={[0, 0, -0.5]}>
        <CCyl r={0.02} h={0.1} c="#c9ced8" metal={0.8} /><CCyl r={0.012} h={0.03} p={[0, -0.065, 0]} c="#2a2c34" />
      </group>
    </group>
  );
};

// ================= Charge port + gun =================
/** in the car frame (front = +x): socket on the rear fender of the camera side, flap open, gun inserted.
 *  Returns the cable start (rear of the gun) for the braided cable. */
export const CHARGE_PORT: V3 = [-1.78, 0.84, 0.94];
export const ChargePortGun: React.FC<{ led?: number }> = ({ led = 1 }) => {
  const m = useMats();
  const ledMat = useMemo(() => mat({ color: "#3fdc8a" }), []);
  ledMat.emissive = new THREE.Color("#3fdc8a"); ledMat.emissiveIntensity = 1.5 * led;
  return <group position={CHARGE_PORT}>
    {/* recess + Type 2 socket with pins and an LED ring */}
    <mesh position={[0, 0, 0.005]}><circleGeometry args={[0.085, 28]} /><meshStandardMaterial color="#121316" roughness={0.6} /></mesh>
    <mesh material={ledMat} position={[0, 0, 0.012]}><torusGeometry args={[0.075, 0.006, 6, 28]} /></mesh>
    {[[0, 0.03], [-0.026, 0.012], [0.026, 0.012], [-0.016, -0.02], [0.016, -0.02]].map(([x, y], i) => <mesh key={i} material={m.chrome} position={[x, y, 0.02]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.006, 0.006, 0.02, 8]} /></mesh>)}
    {/* open flap hinged on the front edge */}
    <group position={[0.09, 0, 0.01]} rotation={[0, -1.1, 0]}><mesh position={[0.07, 0, 0]} material={m.redPaint}><boxGeometry args={[0.15, 0.17, 0.012]} /></mesh></group>
    {/* the gun, pushed all the way in: rubber collar, body, top button, grip angled down */}
    <group position={[0, 0, 0.02]}>
      <mesh material={m.rubberDark} position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.05, 24]} /></mesh>
      <mesh material={m.rubber} position={[0, 0.01, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.065, 0.075, 0.18, 24]} /></mesh>
      <mesh position={[0, 0.07, 0.13]}><boxGeometry args={[0.04, 0.02, 0.05]} /><meshStandardMaterial color="#3fdc8a" emissive="#3fdc8a" emissiveIntensity={0.6} /></mesh>
      <mesh material={m.rubber} position={[0, -0.09, 0.23]} rotation={[0.45, 0, 0]} castShadow><boxGeometry args={[0.07, 0.2, 0.08]} /></mesh>
    </group>
  </group>;
};
export const GUN_TAIL: V3 = [CHARGE_PORT[0], CHARGE_PORT[1] - 0.17, CHARGE_PORT[2] + 0.3];
