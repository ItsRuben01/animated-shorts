// ep17 — the servo motor. One world: the maker workshop, a giant micro servo (SG90-like, "9 g") on the front bench.
// Display frame of the servo: lying on its side, the output shaft points at the camera (+z) and the horn turns in the
// x-y plane like a clock hand. Horn angle in servo degrees: 0° = pointing right, 90° = up, 180° = left.
// In-world labels: numbers, units and symbols only (shared by any language version).
import React, { useMemo } from "react";
import * as THREE from "three";
import { CBox, CCyl, WorkshopEnv, TechStage } from "../engine/kit2";
import { ContactShadow } from "../engine/kit";
import type { V3 } from "../engine/Stage";
import { LAYER_FX } from "../engine/Stage";
import { useT } from "../ep6/sets";
import { ramp, ease } from "./world";

export { useT };
type N = number | ((t: number) => number);
const num = (v: N, t: number) => (typeof v === "function" ? v(t) : v);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const rad = (deg: number) => (deg * Math.PI) / 180;

export const BLUE = "#2f6fd8";
export const NYLON = "#f3f0e8";
export const COPPER = "#c87a3a";

// ---------- geometry helpers ----------
const gearCache = new Map<string, THREE.ExtrudeGeometry>();
export const gearGeo = (r: number, teeth: number, th: number, hole = 0.06) => {
  const key = `${r}:${teeth}:${th}:${hole}`;
  if (gearCache.has(key)) return gearCache.get(key)!;
  const sh = new THREE.Shape();
  const td = Math.min(0.09, r * 0.16);
  const steps = teeth * 4;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const q = i % 4;
    const rr = q === 1 || q === 2 ? r : r - td;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
  }
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); sh.holes.push(h);
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -th / 2);
  gearCache.set(key, g);
  return g;
};

/** a nylon spur gear, axis = z */
export const Gear: React.FC<{ r: number; teeth: number; th?: number; pos?: V3; spin?: number; c?: string; pinion?: { r: number; teeth: number } }> = ({ r, teeth, th = 0.12, pos = [0, 0, 0], spin = 0, c = NYLON, pinion }) => (
  <group position={pos} rotation={[0, 0, spin]}>
    <mesh geometry={gearGeo(r, teeth, th)} castShadow receiveShadow>
      <meshStandardMaterial color={c} roughness={0.42} />
    </mesh>
    {pinion ? (
      <mesh geometry={gearGeo(pinion.r, pinion.teeth, th * 1.1)} position={[0, 0, th * 1.05]} castShadow>
        <meshStandardMaterial color={c} roughness={0.42} />
      </mesh>
    ) : null}
  </group>
);

// horn shape: a hub + one tapered arm with 6 holes, along +x
const hornGeo = (() => {
  const L = 1.4, r0 = 0.24, r1 = 0.12;
  const sh = new THREE.Shape();
  const a0 = Math.asin((r0 - r1) / L);
  sh.absarc(0, 0, r0, Math.PI / 2 + a0, Math.PI * 1.5 - a0, false);
  sh.absarc(L, 0, r1, -Math.PI / 2 - a0, Math.PI / 2 + a0, false);
  sh.closePath();
  for (let i = 0; i < 6; i++) { const p = new THREE.Path(); p.absarc(0.42 + i * 0.17, 0, 0.035, 0, Math.PI * 2, true); sh.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 18 });
  g.translate(0, 0, -0.06);
  return g;
})();
export const HORN_LEN = 1.4;

export const Horn: React.FC<{ angle: number; ghost?: boolean; glow?: number }> = ({ angle, ghost = false, glow = 0 }) => (
  <group rotation={[0, 0, rad(angle)]}>
    <mesh geometry={hornGeo} castShadow={!ghost} layers={ghost ? LAYER_FX : 0}>
      {ghost
        ? <meshBasicMaterial color="#ff9a3a" transparent opacity={0.45} depthWrite={false} toneMapped={false} />
        : <meshStandardMaterial color={NYLON} roughness={0.38} emissive="#ff3a2a" emissiveIntensity={glow * 0.9} />}
    </mesh>
    {!ghost ? <CCyl r={0.09} h={0.08} p={[0, 0, 0.1]} rot={[Math.PI / 2, 0, 0]} c="#b8bec8" metal={0.9} rough={0.3} /> : null}
  </group>
);

// sticker on the top (+y) face: "9 g"
const stickerTex = () => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1d4fae"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#eaf2ff"; g.fillRect(16, 16, 480, 224);
  g.fillStyle = "#1d4fae"; g.fillRect(16, 16, 480, 56);
  g.fillStyle = "#eaf2ff"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("MICRO SERVO", 256, 60);
  g.fillStyle = "#1d4fae"; g.font = "bold 130px sans-serif"; g.fillText("9 g", 256, 210);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};

/**
 * The giant micro servo. pos = body centre. angle = horn angle (deg). xray 0..1 = case goes see-through and the
 * insides light up. explode 0..1 = lid and parts slide out. spin = motor turns (rad). potGlow / pcbGlow highlight parts.
 * ghost = target angle (orange translucent horn). push = red strain glow on the horn.
 */
export const Servo: React.FC<{
  pos?: V3; s?: number; rotY?: number; angle?: N; xray?: N; explode?: N; spin?: N; potGlow?: N; pcbGlow?: N; ghost?: N | null; strain?: N; cable?: boolean; pulses?: N; pulseW?: N; cableTo?: V3;
}> = ({ pos = [0, 0, 0], s = 1, rotY = 0, angle = 90, xray = 0, explode = 0, spin, potGlow = 0, pcbGlow = 0, ghost = null, strain = 0, cable = true, pulses = 0, pulseW = 0.5, cableTo = [-3.6, -0.55, -0.2] }) => {
  const t = useT();
  const a = num(angle, t);
  const x = clamp(num(xray, t));
  const ex = ease(clamp(num(explode, t)));
  const sp = spin === undefined ? 0 : num(spin, t);
  const pg = clamp(num(potGlow, t));
  const cg = clamp(num(pcbGlow, t));
  const st = clamp(num(strain, t));
  const gh = ghost === null ? null : num(ghost, t);
  const sticker = useMemo(stickerTex, []);
  const op = 0.94 - x * 0.72;
  const shaftX = 0.55;
  const inside = x > 0.05 || ex > 0.01;
  // output gear angle follows the horn
  const outA = rad(a);
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      {/* case (lid + body) */}
      <group position={[0, ex * 1.6, ex * 0.6]}>
        <mesh castShadow receiveShadow renderOrder={3} position={[0, 0, 0.7]}>
          <boxGeometry args={[2.3, 1.22, 0.85]} />
          <meshPhysicalMaterial color={BLUE} roughness={0.22} transparent opacity={op * (1 - ex * 0.3)} depthWrite={op > 0.8} clearcoat={0.6} />
        </mesh>
        {/* gear-cover dome + shaft boss on top (+z) */}
        <CCyl r={0.5} h={0.18} p={[shaftX, 0, 1.2]} rot={[Math.PI / 2, 0, 0]} c="#2a63c8" rough={0.25} />
        <CCyl r={0.3} h={0.14} p={[-0.1, 0, 1.17]} rot={[Math.PI / 2, 0, 0]} c="#2a63c8" rough={0.25} />
        {/* mounting tabs */}
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 1.38, 0, 0.45]}>
            <mesh castShadow><boxGeometry args={[0.48, 1.22, 0.22]} /><meshPhysicalMaterial color={BLUE} roughness={0.22} transparent opacity={op} clearcoat={0.5} /></mesh>
            <mesh position={[sd * 0.06, 0, 0.115]} layers={LAYER_FX}><circleGeometry args={[0.09, 18]} /><meshBasicMaterial color="#10224a" /></mesh>
          </group>
        ))}
      </group>
      <mesh castShadow receiveShadow renderOrder={3} position={[0, 0, -0.42]}>
        <boxGeometry args={[2.3, 1.22, 1.4]} />
        <meshPhysicalMaterial color={BLUE} roughness={0.22} transparent opacity={op} depthWrite={op > 0.8} clearcoat={0.6} />
      </mesh>
      {/* sticker on the top face (+y) */}
      <mesh position={[0, 0.612 + ex * 1.6, 0.05 + ex * 0.6]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
        <planeGeometry args={[1.9, 0.95]} />
        <meshStandardMaterial map={sticker} roughness={0.5} transparent opacity={Math.max(0.15, 1 - x * 0.85)} userData={{ surf: "none" }} />
      </mesh>

      {/* insides (visible when x-ray / exploded) */}
      {inside ? (
        <group>
          {/* motor: silver can, axis z */}
          <group position={[-0.55, 0, -0.1 - ex * 0.2]}>
            <CCyl r={0.42} h={1.2} rot={[Math.PI / 2, 0, 0]} c="#c4cad2" metal={0.85} rough={0.28} />
            <CCyl r={0.3} h={0.06} p={[0, 0, -0.62]} rot={[Math.PI / 2, 0, 0]} c="#2a2f3a" />
            <group position={[0, 0, 0.62 + ex * 0.9]}>
              <Gear r={0.12} teeth={10} th={0.12} spin={sp} c="#d8b04a" />
            </group>
          </group>
          {/* gear train */}
          <group position={[0, ex * 0.3, 0.72 + ex * 1.0]}>
            <Gear r={0.46} teeth={36} th={0.1} pos={[-0.18, 0.12, -0.05]} spin={-sp / 3.6} pinion={{ r: 0.16, teeth: 12 }} />
            <Gear r={0.4} teeth={30} th={0.1} pos={[0.55, -0.22, -0.2]} spin={sp / 10} pinion={{ r: 0.14, teeth: 10 }} />
            <Gear r={0.5} teeth={40} th={0.12} pos={[shaftX, 0, 0.12]} spin={outA} />
          </group>
          {/* potentiometer under the output shaft: green body + a wiper that turns with the horn */}
          <group position={[shaftX + ex * 0.9, -0.05 - ex * 0.4, -0.15]}>
            <CCyl r={0.32} h={0.36} rot={[Math.PI / 2, 0, 0]} c="#3f8a4a" rough={0.5} e="#7dff9a" ei={pg * 1.4} />
            <group rotation={[0, 0, outA]} position={[0, 0, 0.2]}>
              <CBox s={[0.3, 0.07, 0.05]} p={[0.13, 0, 0]} c="#e8c050" metal={0.8} rough={0.3} e="#ffd84a" ei={pg} />
            </group>
            {pg > 0 ? <mesh position={[0, 0, 0.25]} layers={LAYER_FX}><ringGeometry args={[0.36, 0.44, 40]} /><meshBasicMaterial color="#8cff9a" transparent opacity={pg * 0.85} toneMapped={false} /></mesh> : null}
          </group>
          {/* control board at the back */}
          <group position={[0, -0.3 * ex, -0.95 - ex * 1.0]}>
            <CBox s={[2.0, 1.0, 0.06]} c="#2c7a48" rough={0.5} e="#58ff9a" ei={cg * 0.8} />
            <CBox s={[0.5, 0.36, 0.1]} p={[-0.3, 0.1, 0.08]} c="#1e1e24" />
            {[0.4, 0.7].map((xx) => <CCyl key={xx} r={0.08} h={0.2} p={[xx, -0.2, 0.12]} rot={[Math.PI / 2, 0, 0]} c="#c8a050" />)}
            {cg > 0 ? <mesh position={[-0.3, 0.1, 0.2]} layers={LAYER_FX}><circleGeometry args={[0.28 + 0.04 * Math.sin(t * 14), 24]} /><meshBasicMaterial color="#7dffb0" transparent opacity={cg * 0.5} toneMapped={false} depthWrite={false} /></mesh> : null}
          </group>
        </group>
      ) : null}

      {/* output shaft + horn (in front, rides on the lid when exploded) */}
      <group position={[shaftX, ex * 1.6, 1.38 + ex * 1.4]}>
        <CCyl r={0.13} h={0.2} rot={[Math.PI / 2, 0, 0]} c="#e8e4dc" />
        <group position={[0, 0, 0.16]}>
          <Horn angle={a} glow={st} />
        </group>
        {gh !== null ? <group position={[0, 0, 0.3]}><Horn angle={gh} ghost /></group> : null}
        {st > 0 ? (
          <mesh position={[0, 0, 0.32]} layers={LAYER_FX} scale={1 + 0.06 * Math.sin(t * 40)}>
            <ringGeometry args={[0.55, 0.62, 48]} />
            <meshBasicMaterial color="#ff4a3a" transparent opacity={st * 0.8} toneMapped={false} depthWrite={false} />
          </mesh>
        ) : null}
      </group>

      {/* cable: brown / red / orange, out of the left end */}
      {cable ? <Cable from={[-1.15, 0, -0.85]} to={cableTo} pulses={pulses} width={pulseW} /> : null}
    </group>
  );
};

/** world position of the horn tip for a servo at pos (no rotY), scale s */
export const hornTip = (pos: V3, angle: number, s = 1, len = HORN_LEN * 0.92): V3 => [
  pos[0] + (0.55 + Math.cos(rad(angle)) * len) * s, pos[1] + Math.sin(rad(angle)) * len * s, pos[2] + 1.54 * s,
];
export const shaftPos = (pos: V3, s = 1): V3 => [pos[0] + 0.55 * s, pos[1], pos[2] + 1.54 * s];

// three-wire ribbon
export const Cable: React.FC<{ from: V3; to: V3; pulses?: N; width?: N }> = ({ from, to, pulses = 0, width = 0.5 }) => {
  const t = useT();
  const p = clamp(num(pulses, t));
  const w = num(width, t);
  const curves = useMemo(() => [-1, 0, 1].map((k) => new THREE.CatmullRomCurve3([
    new THREE.Vector3(from[0], from[1] + k * 0.08, from[2]),
    new THREE.Vector3(from[0] - 0.6, from[1] + k * 0.08 - 0.2, from[2] + 0.1),
    new THREE.Vector3((from[0] + to[0]) / 2, to[1] + k * 0.08 + 0.05, (from[2] + to[2]) / 2 + 0.3),
    new THREE.Vector3(to[0], to[1] + k * 0.08, to[2]),
  ])), [from, to]);
  const geos = useMemo(() => curves.map((c) => new THREE.TubeGeometry(c, 48, 0.045, 8, false)), [curves]);
  const cols = ["#6a3a22", "#d0322a", "#f29a2a"];
  return (
    <group>
      {geos.map((g, i) => <mesh key={i} geometry={g} castShadow><meshStandardMaterial color={cols[i]} roughness={0.5} /></mesh>)}
      {p > 0 ? Array.from({ length: 5 }).map((_, i) => {
        const u = 1 - (((t * 0.55) + i / 5) % 1);
        const pt = curves[2].getPointAt(u);
        return (
          <mesh key={"p" + i} position={pt} layers={LAYER_FX} scale={[0.09 + w * 0.14, 0.09, 0.09]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#ffe27a" transparent opacity={p} toneMapped={false} />
          </mesh>
        );
      }) : null}
    </group>
  );
};

// ---------- the workshop: WorkshopEnv + the front bench ----------
export const Bench: React.FC<{ pos?: V3; w?: number; d?: number; h?: number }> = ({ pos = [0, 0, 0], w = 7, d = 3, h = 0.9 }) => (
  <group position={pos}>
    <CBox s={[w, 0.16, d]} p={[0, h, 0]} c="#9a6a40" k="wood" />
    {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <CBox key={sx + ":" + sz} s={[0.14, h, 0.14]} p={[sx * (w / 2 - 0.2), h / 2, sz * (d / 2 - 0.2)]} c="#3a4250" />))}
    <CBox s={[w - 0.4, 0.08, d - 0.4]} p={[0, 0.25, 0]} c="#7a5434" k="wood" />
    {/* cutting mat */}
    <CBox s={[w * 0.7, 0.02, d * 0.75]} p={[0, h + 0.09, 0]} c="#2f6a4a" k="rubber" />
    {Array.from({ length: 9 }).map((_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-w * 0.35 + (i + 0.5) * (w * 0.7) / 9, h + 0.101, 0]} layers={LAYER_FX}><planeGeometry args={[0.012, d * 0.75]} /><meshBasicMaterial color="#5f9a7a" /></mesh>)}
  </group>
);
export const BENCH_Y = 1.0; // top of the cutting mat

export const Workshop: React.FC<{ bench?: boolean; clutter?: boolean }> = ({ bench = true, clutter = true }) => (
  <group>
    <WorkshopEnv back={-9} clearCentre tidy />
    {bench ? <Bench pos={[0, 0, 0]} /> : null}
    {bench && clutter ? <BenchClutter /> : null}
  </group>
);

// small props that live on the bench: a parts tray, a soldering iron stand, a spool of solder, screws
export const BenchClutter: React.FC = () => (
  <group>
    <group position={[2.7, BENCH_Y, -0.9]}>
      <CBox s={[1.0, 0.14, 0.7]} p={[0, 0.07, 0]} c="#d0322a" />
      {Array.from({ length: 6 }).map((_, i) => <CCyl key={i} r={0.05} h={0.08} p={[-0.35 + (i % 3) * 0.35, 0.17, -0.15 + Math.floor(i / 3) * 0.3]} c="#b8bec8" metal={0.9} />)}
    </group>
    <group position={[-2.9, BENCH_Y, -0.9]}>
      <CCyl r={0.28} h={0.12} p={[0, 0.06, 0]} c="#2a2f3a" />
      <CCyl r={0.05} h={1.0} p={[0.1, 0.5, 0]} rot={[0, 0, -0.5]} c="#c8c8c8" metal={0.8} />
      <CCyl r={0.08} h={0.45} p={[0.34, 0.95, 0]} rot={[0, 0, -0.5]} c="#1e6fd0" />
    </group>
    <group position={[2.0, BENCH_Y, 1.0]}>
      <CCyl r={0.22} h={0.2} p={[0, 0.1, 0]} c="#c8ccd2" metal={0.9} rough={0.25} />
      <CCyl r={0.1} h={0.22} p={[0, 0.1, 0]} c="#2a2f3a" />
    </group>
  </group>
);

// ---------- a "normal" DC motor (spins, has no idea where it points) ----------
export const DCMotor: React.FC<{ pos?: V3; s?: number; spin?: N }> = ({ pos = [0, 0, 0], s = 1, spin = 0 }) => {
  const t = useT();
  const sp = num(spin, t);
  return (
    <group position={pos} scale={s}>
      <CCyl r={0.5} h={1.3} rot={[Math.PI / 2, 0, 0]} c="#c4cad2" metal={0.85} rough={0.28} />
      <CCyl r={0.2} h={0.1} p={[0, 0, 0.7]} rot={[Math.PI / 2, 0, 0]} c="#9aa2ae" metal={0.8} />
      <group position={[0, 0, 0.75]} rotation={[0, 0, sp]}>
        <CCyl r={0.05} h={0.5} p={[0, 0, 0.2]} rot={[Math.PI / 2, 0, 0]} c="#e0e4ea" metal={0.9} rough={0.2} />
        {/* a little flag so the spin reads */}
        <CBox s={[0.7, 0.14, 0.06]} p={[0.3, 0, 0.42]} c="#f2c230" />
      </group>
      {[-0.25, 0.25].map((y) => <CCyl key={y} r={0.04} h={0.2} p={[0, y, -0.72]} rot={[Math.PI / 2, 0, 0]} c="#c87a3a" metal={0.8} />)}
      <ContactShadow pos={[0, -0.5, 0]} size={1.4} opacity={0.4} />
    </group>
  );
};

// ---------- milk carton (1 L) hanging from a string ----------
const cartonTex = () => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f6f8fb"; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "#3d8fe0"; g.beginPath(); g.moveTo(0, 330); g.bezierCurveTo(80, 290, 170, 370, 256, 320); g.lineTo(256, 512); g.lineTo(0, 512); g.fill();
  g.fillStyle = "#4fb85a"; g.beginPath(); g.moveTo(0, 400); g.bezierCurveTo(90, 370, 170, 430, 256, 395); g.lineTo(256, 512); g.lineTo(0, 512); g.fill();
  g.fillStyle = "#1f4fa0"; g.font = "bold 120px sans-serif"; g.textAlign = "center"; g.fillText("1 L", 128, 230);
  g.fillStyle = "#3d8fe0"; g.beginPath(); g.moveTo(128, 40); g.bezierCurveTo(170, 100, 170, 130, 128, 140); g.bezierCurveTo(86, 130, 86, 100, 128, 40); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
export const MilkCarton: React.FC<{ pos?: V3; s?: number; swing?: number }> = ({ pos = [0, 0, 0], s = 1, swing = 0 }) => {
  const tex = useMemo(cartonTex, []);
  return (
    <group position={pos} scale={s} rotation={[0, 0.35, swing]}>
      <mesh castShadow receiveShadow position={[0, 0.6, 0]}>
        <boxGeometry args={[0.6, 1.2, 0.6]} />
        <meshStandardMaterial map={tex} roughness={0.55} userData={{ surf: "none" }} />
      </mesh>
      {/* gable top */}
      <mesh castShadow position={[0, 1.32, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1]}>
        <boxGeometry args={[0.43, 0.43, 0.6]} />
        <meshStandardMaterial color="#f6f8fb" roughness={0.55} />
      </mesh>
      <CBox s={[0.06, 0.16, 0.6]} p={[0, 1.62, 0]} c="#f0f2f6" />
    </group>
  );
};

// ---------- vintage radio with a volume knob that turns ----------
export const Radio: React.FC<{ pos?: V3; s?: number; knob?: N; rotY?: number }> = ({ pos = [0, 0, 0], s = 1, knob = 0, rotY = 0 }) => {
  const t = useT();
  const k = num(knob, t);
  return (
    <group position={pos} scale={s} rotation={[0, rotY, 0]}>
      <CBox s={[2.0, 1.3, 0.9]} p={[0, 0.65, 0]} c="#8a5a34" k="wood" />
      <CBox s={[1.0, 0.95, 0.05]} p={[-0.38, 0.68, 0.46]} c="#d8c49a" k="fabric" />
      {Array.from({ length: 7 }).map((_, i) => <CBox key={i} s={[0.05, 0.9, 0.04]} p={[-0.8 + i * 0.14, 0.68, 0.5]} c="#6a4224" />)}
      <CBox s={[0.65, 0.3, 0.05]} p={[0.58, 0.95, 0.46]} c="#f4e2b0" e="#ffd890" ei={0.6} />
      <group position={[0.58, 0.45, 0.48]}>
        <CCyl r={0.2} h={0.14} rot={[Math.PI / 2, 0, 0]} c="#e8dcc0" />
        <group rotation={[0, 0, k]}><CBox s={[0.04, 0.16, 0.04]} p={[0, 0.1, 0.09]} c="#3a2a1a" /></group>
      </group>
      {Array.from({ length: 9 }).map((_, i) => {
        const a = rad(225 - i * 33.75);
        return <mesh key={i} position={[0.58 + Math.cos(a) * 0.27, 0.45 + Math.sin(a) * 0.27, 0.47]} layers={LAYER_FX}><circleGeometry args={[0.018, 8]} /><meshBasicMaterial color="#3a2a1a" /></mesh>;
      })}
      <ContactShadow pos={[0, 0.01, 0]} size={2.2} opacity={0.4} />
    </group>
  );
};

// ---------- controller board (blue dev board) + oscilloscope screen that draws the pulse ----------
export const Controller: React.FC<{ pos?: V3; s?: number; blink?: N }> = ({ pos = [0, 0, 0], s = 1, blink = 0 }) => {
  const t = useT();
  const b = clamp(num(blink, t));
  return (
    <group position={pos} scale={s}>
      <CBox s={[1.4, 0.08, 1.0]} p={[0, 0.06, 0]} c="#1f6fb0" />
      <CBox s={[0.5, 0.1, 0.3]} p={[-0.2, 0.15, 0]} c="#1e1e24" />
      <CBox s={[0.3, 0.2, 0.3]} p={[-0.6, 0.2, -0.3]} c="#c8ccd2" metal={0.8} />
      {Array.from({ length: 10 }).map((_, i) => <CBox key={i} s={[0.08, 0.12, 0.08]} p={[-0.55 + i * 0.12, 0.16, 0.42]} c="#1e1e24" />)}
      <mesh position={[0.45, 0.16, -0.25]} layers={LAYER_FX}><sphereGeometry args={[0.05, 10, 8]} /><meshBasicMaterial color={b > 0.5 && Math.sin(t * 30) > 0 ? "#7dff9a" : "#2a5a3a"} toneMapped={false} /></mesh>
    </group>
  );
};

const drawScope = (g: CanvasRenderingContext2D, W: number, H: number, width: number, phase: number) => {
  g.fillStyle = "#0b1a14"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#1f4a36"; g.lineWidth = 2;
  for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo((i * W) / 10, 0); g.lineTo((i * W) / 10, H); g.stroke(); }
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, (i * H) / 6); g.lineTo(W, (i * H) / 6); g.stroke(); }
  // two periods of the pulse: high for `width` of a 0.4-wide window
  g.strokeStyle = "#7dffb0"; g.lineWidth = 9; g.shadowColor = "#7dffb0"; g.shadowBlur = 18;
  g.beginPath();
  const lo = H * 0.72, hi = H * 0.28, per = W / 2;
  let x0 = -((phase % 1) * per);
  g.moveTo(0, lo);
  for (let k = 0; k < 4; k++) {
    const s0 = x0 + per * 0.15, s1 = s0 + per * 0.08 + width * per * 0.35;
    g.lineTo(s0, lo); g.lineTo(s0, hi); g.lineTo(s1, hi); g.lineTo(s1, lo);
    x0 += per;
  }
  g.lineTo(W, lo); g.stroke(); g.shadowBlur = 0;
};
/** width 0 = short pulse (1 ms), 1 = long (2 ms) */
export const Scope: React.FC<{ pos?: V3; s?: number; width?: N; rotY?: number }> = ({ pos = [0, 0, 0], s = 1, width = 0.5, rotY = 0 }) => {
  const t = useT();
  const w = clamp(num(width, t));
  const { c, tex } = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 640; cv.height = 400;
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    return { c: cv, tex: tx };
  }, []);
  drawScope(c.getContext("2d")!, c.width, c.height, w, t * 0.5);
  tex.needsUpdate = true;
  return (
    <group position={pos} scale={s} rotation={[0, rotY, 0]}>
      <CBox s={[2.2, 1.5, 0.9]} p={[0, 0.75, 0]} c="#d8d2c4" />
      <mesh position={[-0.2, 0.8, 0.46]}>
        <planeGeometry args={[1.5, 0.95]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {[0.25, 0.55, 0.85, 1.15].map((y) => <CCyl key={y} r={0.07} h={0.08} p={[0.82, y + 0.1, 0.46]} rot={[Math.PI / 2, 0, 0]} c="#3a3f4a" />)}
      <ContactShadow pos={[0, 0.01, 0]} size={2.4} opacity={0.4} />
    </group>
  );
};

// ---------- a robot arm built from servos (applications shot) ----------
export const RobotArm: React.FC<{ pos?: V3; s?: number; a1?: N; a2?: N; a3?: N }> = ({ pos = [0, 0, 0], s = 1, a1 = 0, a2 = 0, a3 = 0 }) => {
  const t = useT();
  const A1 = num(a1, t), A2 = num(a2, t), A3 = num(a3, t);
  return (
    <group position={pos} scale={s}>
      <CCyl r={0.7} h={0.3} p={[0, 0.15, 0]} c="#3a4250" />
      <group position={[0, 0.3, 0]} rotation={[0, A1, 0]}>
        <CBox s={[0.6, 0.6, 0.5]} p={[0, 0.3, 0]} c={BLUE} rough={0.25} />
        <group position={[0, 0.6, 0]} rotation={[0, 0, A2]}>
          <CBox s={[0.26, 1.6, 0.3]} p={[0, 0.8, 0]} c="#f2c230" />
          <group position={[0, 1.6, 0]}>
            <CBox s={[0.5, 0.5, 0.45]} c={BLUE} rough={0.25} />
            <group rotation={[0, 0, A3]}>
              <CBox s={[0.22, 1.3, 0.26]} p={[0, 0.65, 0]} c="#f2c230" />
              <group position={[0, 1.3, 0]}>
                <CBox s={[0.4, 0.3, 0.35]} c={BLUE} rough={0.25} />
                {[-1, 1].map((sd) => <CBox key={sd} s={[0.07, 0.35, 0.18]} p={[sd * (0.1 + 0.06 * (1 + Math.sin(t * 3))), 0.3, 0]} c="#3a3f4a" />)}
              </group>
            </group>
          </group>
        </group>
      </group>
      <ContactShadow pos={[0, 0.01, 0]} size={1.8} opacity={0.45} />
    </group>
  );
};

// ---------- an RC plane hanging from the ceiling: the ailerons flap ----------
export const RCPlane: React.FC<{ pos?: V3; s?: number; rot?: V3; flap?: N }> = ({ pos = [0, 0, 0], s = 1, rot = [0, 0, 0], flap = 0 }) => {
  const t = useT();
  const f = num(flap, t);
  return (
    <group position={pos} scale={s} rotation={rot}>
      <mesh castShadow rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.22, 2.4, 6, 14]} /><meshStandardMaterial color="#d0322a" roughness={0.4} /></mesh>
      <CBox s={[0.9, 0.06, 3.4]} p={[0.2, 0.05, 0]} c="#f4efe2" />
      {[-1, 1].map((sd) => (
        <group key={sd} position={[-0.25, 0.05, sd * 1.15]} rotation={[0, 0, sd * f]}>
          <CBox s={[0.25, 0.05, 1.0]} p={[-0.12, 0, 0]} c="#d0322a" />
        </group>
      ))}
      <CBox s={[0.5, 0.05, 1.2]} p={[-1.3, 0.1, 0]} c="#f4efe2" />
      <CBox s={[0.5, 0.6, 0.05]} p={[-1.3, 0.35, 0]} c="#d0322a" />
      <CCyl r={0.04} h={0.6} p={[1.45, 0, 0]} rot={[0, 0, Math.PI / 2]} c="#2a2f3a" />
      <group position={[1.75, 0, 0]} rotation={[t * 30, 0, 0]}><CBox s={[0.04, 0.9, 0.1]} c="#2a2f3a" /></group>
      {[-0.6, 0.6].map((z) => <mesh key={z} position={[0.2, 2.5, z]} layers={LAYER_FX}><cylinderGeometry args={[0.006, 0.006, 5, 4]} /><meshBasicMaterial color="#8a8a8a" /></mesh>)}
    </group>
  );
};

// ---------- the series sign: "#17" ----------
export const SeriesSign: React.FC<{ pos?: V3; s?: number; rotY?: number }> = ({ pos = [0, 0, 0], s = 1, rotY = 0 }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#1e293b"; g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#f2c14e"; g.font = "bold 160px sans-serif"; g.textAlign = "center"; g.fillText("#17", 256, 190);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <group position={pos} scale={s} rotation={[0, rotY, 0]}>
      <CBox s={[1.3, 0.7, 0.06]} c="#0f172a" />
      <mesh position={[0, 0, 0.035]}><planeGeometry args={[1.2, 0.6]} /><meshStandardMaterial map={tex} roughness={0.5} userData={{ surf: "none" }} /></mesh>
      <CBox s={[0.06, 0.6, 0.06]} p={[0, -0.6, -0.05]} c="#3a4250" />
      <CBox s={[0.5, 0.05, 0.3]} p={[0, -0.9, -0.05]} c="#3a4250" />
    </group>
  );
};

export { TechStage, ramp, ease, clamp, rad };
