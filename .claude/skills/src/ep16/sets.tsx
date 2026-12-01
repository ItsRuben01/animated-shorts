// ep16 (turbo long documentary) — the pieces of the world. In-world labels: numbers, units, years and symbols only
// (the same sets render ES and EN; decimals follow `lang`).
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Cyl } from "../engine/kit";
import { painted, brushed, signTex } from "../engine/tex";
import type { V3 } from "../engine/Stage";
import { LAYER_FX, LAYER_INK } from "../engine/Stage";
import { useT } from "../ep6/sets";
import { ramp, ease } from "./world";

export { useT };
export type N = number | ((t: number) => number);
export const num = (v: N, t: number) => (typeof v === "function" ? v(t) : v);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();

export const STEEL = "#8e96a3";
export const CAST = "#55525a";
export const ALU = "#c9ced6";
export const HOT = "#ff5a1e";
export const AIR = "#7fc8ff";
export const GAS = "#ff8a3a";

// ---------- a flat plaque with big text (year, number, unit) ----------
export const Plaque: React.FC<{ text: string | string[]; pos: V3; w?: number; h?: number; rotY?: number; bg?: string; fg?: string; pop?: N; mirror?: boolean }> = ({
  text, pos, w = 2.2, h = 1.0, rotY = 0, bg = "#1c2340", fg = "#f2c14e", pop = 1, mirror = false,
}) => {
  const t = useT();
  const k = ease(clamp(num(pop, t)));
  const lines = Array.isArray(text) ? text : [text];
  const tex = useMemo(() => signTex(lines, bg, fg), [lines.join("|"), bg, fg]);
  if (k <= 0.01) return null;
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={[0.01 + 0.99 * k, 0.01 + 0.99 * k, 1]}>
      <Box size={[w + 0.14, h + 0.14, 0.1]} color="#2a2f44" rough={0.5} ink />
      <mesh position={[0, 0, 0.056]} scale={[mirror ? -1 : 1, 1, 1]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

// ---------- the workshop hangar (chapter hub) ----------
export const Hangar: React.FC<{ z?: number; bench?: boolean }> = ({ z = -8, bench = true }) => {
  const floor = useMemo(() => painted("#5d6178", [6, 6], 1400), []);
  const wall = useMemo(() => painted("#4c5180", [4, 2], 900), []);
  return (
    <group>
      <Box size={[70, 0.4, 60]} pos={[0, -0.2, 0]} map={floor} rough={0.8} bevel={false} />
      <Box size={[70, 22, 0.4]} pos={[0, 11, z]} map={wall} rough={0.9} bevel={false} />
      {/* tall windows: soft warm light strips */}
      {[-12, -6, 0, 6, 12].map((x) => (
        <mesh key={x} position={[x, 7, z + 0.25]} layers={LAYER_FX}>
          <planeGeometry args={[3.2, 7]} />
          <meshBasicMaterial color="#ffe7c2" toneMapped={false} fog={false} />
        </mesh>
      ))}
      {[-15, -9, -3, 3, 9, 15].map((x) => <Box key={x} size={[0.5, 16, 0.5]} pos={[x, 8, z + 0.5]} color="#3a3f66" rough={0.6} />)}
      <Box size={[70, 0.6, 0.6]} pos={[0, 14.5, z + 0.6]} color="#3a3f66" rough={0.6} bevel={false} />
      {bench ? (
        <group position={[-7.5, 0, z + 2.2]}>
          <Box size={[4.2, 0.18, 1.4]} pos={[0, 1.0, 0]} color="#8a5a3a" rough={0.7} />
          {[-1.9, 1.9].map((x) => <Box key={x} size={[0.14, 1.0, 1.2]} pos={[x, 0.5, 0]} color="#3a3f4a" rough={0.6} />)}
          <Box size={[4.2, 2.2, 0.08]} pos={[0, 2.4, -0.66]} color="#2f3b2f" rough={0.9} />
          {[-1.4, -0.6, 0.2, 1.0].map((x, i) => <Box key={x} size={[0.12, 0.7 + i * 0.1, 0.06]} pos={[x, 2.4, -0.6]} color={i % 2 ? "#c9ced6" : "#b8392f"} rough={0.4} />)}
        </group>
      ) : null}
      <pointLight position={[0, 9, 4]} intensity={30} distance={30} decay={1.6} color="#ffe0bc" />
    </group>
  );
};

// ---------- a bladed wheel (turbine or compressor), axis = +X ----------
export const Wheel: React.FC<{ r?: number; blades?: number; color?: string; glow?: number; angle?: number; depth?: number }> = ({
  r = 0.55, blades = 11, color = ALU, glow = 0, angle = 0, depth = 0.42,
}) => (
  <group rotation={[angle, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow layers={LAYER_INK}>
      <cylinderGeometry args={[r * 0.28, r * 0.42, depth, 20]} />
      <meshPhysicalMaterial color={color} roughness={0.32} clearcoat={0.4} emissive={HOT} emissiveIntensity={glow * 1.6} />
    </mesh>
    {Array.from({ length: blades }).map((_, i) => {
      const a = (i / blades) * Math.PI * 2;
      return (
        <group key={i} rotation={[a, 0, 0]}>
          <mesh position={[0, r * 0.62, 0]} rotation={[0.45, 0, 0]} castShadow layers={LAYER_INK}>
            <boxGeometry args={[depth * 0.9, r * 0.72, 0.035]} />
            <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.4} emissive={HOT} emissiveIntensity={glow * 1.8} />
          </mesh>
        </group>
      );
    })}
  </group>
);

// ---------- a snail-shaped housing (volute) around the X axis; `open` 0..1 removes the front half ----------
// axis = X. `side` = -1 for the turbine (outer face at -X), +1 for the compressor (outer face at +X).
// The ring leaves a hole of R − r = 0.67 for the wheel; `open` 0..1 removes the outer cover so the wheel shows.
const Volute: React.FC<{ color: string; glow?: number; open?: number; side: 1 | -1; R?: number; r?: number }> = ({ color, glow = 0, open = 0, side, R = 0.95, r = 0.28 }) => {
  const c = 1 - clamp(open);
  const mat = (k = 1) => <meshPhysicalMaterial color={color} roughness={0.5} clearcoat={0.2} emissive={HOT} emissiveIntensity={glow * k} />;
  return (
    <group>
      {/* the snail: a ring whose tube is fatter on one side (two overlapping tori) */}
      <mesh rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow layers={LAYER_INK}><torusGeometry args={[R, r, 14, 48]} />{mat(0.8)}</mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[0, -0.08, 0.06]} castShadow layers={LAYER_INK}><torusGeometry args={[R + 0.08, r * 1.12, 14, 48, Math.PI]} />{mat(0.9)}</mesh>
      {/* inner plate (towards the bearing) */}
      <mesh position={[-side * 0.26, 0, 0]} rotation={[0, 0, Math.PI / 2]} receiveShadow>
        <cylinderGeometry args={[R + r, R + r, 0.08, 40]} />
        <meshPhysicalMaterial color={mix(color, "#000000", 0.25)} roughness={0.6} emissive={HOT} emissiveIntensity={glow * 0.5} />
      </mesh>
      {/* outer cover (removed when open) */}
      {c > 0.02 ? (
        <mesh position={[side * 0.3, 0, 0]} rotation={[0, 0, side * Math.PI / 2]} scale={[c, c, c]} castShadow layers={LAYER_INK}>
          <cylinderGeometry args={[0.42, R + r * 0.7, 0.45, 40]} />{mat(0.6)}
        </mesh>
      ) : null}
    </group>
  );
};

// a stream of small spheres along a path p(u) (u 0..1), flowing at `speed`
export const Stream: React.FC<{ path: (u: number) => V3; n?: number; color?: string; size?: number; speed?: number; on?: N; glow?: boolean }> = ({
  path, n = 26, color = AIR, size = 0.07, speed = 0.6, on = 1, glow = true,
}) => {
  const t = useT();
  const k = clamp(num(on, t));
  if (k <= 0.01) return null;
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const u = (t * speed + i / n + hash(i) * 0.03) % 1;
        const p = path(u);
        const j = (hash(i + 7) - 0.5) * 0.12;
        return (
          <mesh key={i} position={[p[0] + j, p[1] + (hash(i + 3) - 0.5) * 0.12, p[2] + j]} scale={size * (0.7 + hash(i + 1) * 0.6) * k} layers={LAYER_FX}>
            <sphereGeometry args={[1, 10, 8]} />
            {glow ? <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.9} /> : <meshStandardMaterial color={color} transparent opacity={0.85} />}
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- THE TURBO: turbine side at -X (exhaust, red hot), compressor side at +X (air, aluminium) ----------
export const Turbo: React.FC<{ pos?: V3; s?: number; rotY?: number; spin?: N; heat?: N; open?: N; flow?: N; air?: N }> = ({
  pos = [0, 2, 0], s = 1, rotY = 0, spin = 18, heat = 0.6, open = 0, flow = 1, air,
}) => {
  const t = useT();
  const w = num(spin, t);
  const h = clamp(num(heat, t));
  const o = clamp(num(open, t));
  const f = clamp(num(flow, t));
  const a = clamp(num(air ?? flow, t));
  const ang = t * w;
  const hotCol = mix(CAST, "#a8402a", h);
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      {/* centre bearing housing + shaft */}
      <Cyl r={0.34} h={0.9} rot={[0, 0, Math.PI / 2]} color={STEEL} rough={0.45} ink />
      <mesh rotation={[ang, 0, Math.PI / 2]} layers={LAYER_INK}>
        <cylinderGeometry args={[0.07, 0.07, 2.6, 12]} />
        <meshPhysicalMaterial color="#e6e9ee" roughness={0.2} clearcoat={0.8} emissive={HOT} emissiveIntensity={h * 0.4} />
      </mesh>
      {/* turbine (exhaust) */}
      <group position={[-1.05, 0, 0]}>
        <Volute color={hotCol} glow={h * 0.9} open={o} side={-1} />
        <Wheel r={0.58} blades={11} color={mix(STEEL, "#ff7a3a", h)} glow={h} angle={ang} />
        {/* exhaust inlet: a tangential pipe coming up from below */}
        <Cyl r={0.26} h={1.1} pos={[0, -1.35, 0.35]} color={hotCol} rough={0.5} emissive={HOT} emissiveIntensity={h * 0.6} />
        {h > 0.05 ? <pointLight position={[-1.4, 0, 0.6]} intensity={16 * h} distance={6} decay={1.6} color="#ff6a2a" /> : null}
      </group>
      {/* compressor (fresh air) */}
      <group position={[1.05, 0, 0]}>
        <Volute color={ALU} open={o} side={1} />
        <Wheel r={0.58} blades={12} color="#dfe4ea" angle={-ang} />
        {/* compressed-air outlet going up */}
        <Cyl r={0.24} h={1.2} pos={[0, 1.4, 0.35]} color={ALU} rough={0.35} />
      </group>
      {/* flows: orange gas spirals into the turbine, blue air is sucked into the compressor and pushed out the top */}
      <Stream on={f} color={GAS} speed={0.9} n={30} size={0.08}
        path={(u) => u < 0.4 ? [-1.05, -2.4 + u * 4.0, 0.35] : u < 0.7 ? [-1.05, Math.cos((u - 0.4) * 18) * 0.85, Math.sin((u - 0.4) * 18) * 0.85] : [-1.05 - (u - 0.7) * 8, Math.sin(u * 30) * 0.25, Math.cos(u * 30) * 0.25]} />
      <Stream on={a} color={AIR} speed={0.7} n={30} size={0.075}
        path={(u) => u < 0.4 ? [3.6 - u * 6.4, Math.sin(u * 24) * 0.3, Math.cos(u * 24) * 0.3] : u < 0.7 ? [1.05, Math.cos((u - 0.4) * 18) * 0.85, Math.sin((u - 0.4) * 18) * 0.85] : [1.05, 0.85 + (u - 0.7) * 6, 0.35]} />
    </group>
  );
};

// ---------- an engine block cut open: 4 cylinders, the front one shows the piston ----------
export const Engine: React.FC<{ pos?: V3; s?: number; rpm?: number; boost?: N; turbo?: boolean; heat?: N; spark?: boolean }> = ({
  pos = [0, 0, 0], s = 1, rpm = 2.2, boost = 0, turbo = false, heat = 0.6, spark = true,
}) => {
  const t = useT();
  const b = clamp(num(boost, t));
  return (
    <group position={pos} scale={s}>
      <Box size={[4.6, 2.2, 1.8]} pos={[0, 1.6, -0.2]} color="#6a7286" rough={0.5} ink />
      <Box size={[4.8, 0.5, 2.0]} pos={[0, 2.95, -0.2]} color="#b8392f" rough={0.45} ink />
      <Box size={[4.4, 0.6, 1.6]} pos={[0, 0.3, -0.2]} color="#454a5c" rough={0.6} />
      {[-1.65, -0.55, 0.55, 1.65].map((x, i) => {
        const ph = t * rpm * Math.PI * 2 + i * Math.PI * (i % 2 ? 1 : 0.5);
        const y = 1.55 + Math.cos(ph) * 0.42;
        const fire = spark && Math.cos(ph) > 0.93;
        return (
          <group key={x} position={[x, 0, 0.72]}>
            <Box size={[0.86, 1.9, 0.06]} pos={[0, 1.65, 0]} color="#22263a" rough={0.9} bevel={false} shadow={false} />
            <Box size={[0.78, 0.42, 0.1]} pos={[0, y, 0.04]} color="#c9ced6" rough={0.3} ink />
            <Box size={[0.12, 0.9, 0.08]} pos={[0, y - 0.6, 0.05]} color="#8e96a3" rough={0.4} />
            {/* air (blue, more with boost) and the flash */}
            <mesh position={[0, 2.25, 0.06]} scale={[0.36, 0.22 + 0.2 * b, 0.05]} layers={LAYER_FX}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshBasicMaterial color={AIR} transparent opacity={0.25 + 0.5 * b} toneMapped={false} />
            </mesh>
            {fire ? (
              <mesh position={[0, 2.3, 0.08]} scale={0.32 + 0.2 * b} layers={LAYER_FX}>
                <sphereGeometry args={[1, 12, 8]} />
                <meshBasicMaterial color="#ffd36a" toneMapped={false} />
              </mesh>
            ) : null}
          </group>
        );
      })}
      {/* exhaust manifold → (optional) turbo on the right */}
      <Box size={[4.2, 0.36, 0.4]} pos={[0, 2.55, 0.95]} color={mix(CAST, "#a8402a", num(heat, t))} rough={0.5} emissive={HOT} emissiveIntensity={0.3 * num(heat, t)} />
      {turbo ? <Turbo pos={[3.6, 2.2, 0.4]} s={0.55} rotY={0} heat={heat} spin={22} flow={1} air={0.6 + 0.4 * b} /> : null}
    </group>
  );
};

// ---------- a balance: air (blue cubes) vs fuel (one amber drop) ----------
export const Balance: React.FC<{ pos?: V3; air?: N; label?: string }> = ({ pos = [0, 0, 0], air = 1, label = "14,7 : 1" }) => {
  const t = useT();
  const k = clamp(num(air, t));
  const n = Math.round(15 * k);
  const tilt = -0.12 * k;
  return (
    <group position={pos}>
      <Cyl r={0.6} r2={0.4} h={0.2} pos={[0, 0.1, 0]} color="#3a3f66" rough={0.5} />
      <Cyl r={0.08} h={2.4} pos={[0, 1.3, 0]} color="#c9a24a" rough={0.3} />
      <group position={[0, 2.5, 0]} rotation={[0, 0, tilt]}>
        <Box size={[4.6, 0.12, 0.14]} color="#c9a24a" rough={0.3} ink />
        <group position={[-2.1, -0.6, 0]} rotation={[0, 0, -tilt]}>
          <Cyl r={0.9} h={0.08} color="#d8dce4" rough={0.3} />
          {Array.from({ length: n }).map((_, i) => (
            <Box key={i} size={[0.3, 0.3, 0.3]} pos={[-0.55 + (i % 4) * 0.36, 0.2 + Math.floor(i / 4) * 0.32, (hash(i) - 0.5) * 0.3]} color={AIR} rough={0.25} />
          ))}
        </group>
        <group position={[2.1, -0.6, 0]} rotation={[0, 0, -tilt]}>
          <Cyl r={0.9} h={0.08} color="#d8dce4" rough={0.3} />
          <mesh position={[0, 0.3, 0]} scale={[0.22, 0.3, 0.22]} castShadow layers={LAYER_INK}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshPhysicalMaterial color="#e8a83a" roughness={0.15} clearcoat={1} />
          </mesh>
        </group>
      </group>
      <Plaque text={label} pos={[0, 4.0, 0]} w={2.4} h={0.8} pop={(tt) => ramp(tt, 0.4, 0.9)} />
    </group>
  );
};

// ---------- a round gauge (boost / rpm), needle 0..1 ----------
export const Gauge: React.FC<{ pos?: V3; s?: number; value?: N; ticks?: string[] }> = ({ pos = [0, 2, 0], s = 1, value = 0, ticks = ["0", "1", "2"] }) => {
  const t = useT();
  const v = clamp(num(value, t));
  const a = Math.PI * 0.75 - v * Math.PI * 1.5;
  return (
    <group position={pos} scale={s}>
      <Cyl r={1.1} h={0.2} rot={[Math.PI / 2, 0, 0]} color="#22263a" rough={0.4} ink />
      <mesh position={[0, 0, 0.11]}><circleGeometry args={[0.98, 40]} /><meshStandardMaterial color="#f4efe2" roughness={0.6} /></mesh>
      {Array.from({ length: 11 }).map((_, i) => {
        const aa = Math.PI * 0.75 - (i / 10) * Math.PI * 1.5;
        return <Box key={i} size={[0.03, i % 5 ? 0.1 : 0.2, 0.02]} pos={[Math.cos(aa) * 0.82, Math.sin(aa) * 0.82, 0.12]} rot={[0, 0, aa - Math.PI / 2]} color={i > 8 ? "#c0392b" : "#22263a"} bevel={false} />;
      })}
      <group rotation={[0, 0, a]} position={[0, 0, 0.16]}>
        <Box size={[0.8, 0.05, 0.03]} pos={[0.38, 0, 0]} color="#e0442a" bevel={false} />
      </group>
      <Cyl r={0.08} h={0.06} pos={[0, 0, 0.18]} rot={[Math.PI / 2, 0, 0]} color="#22263a" />
    </group>
  );
};

// ---------- the 1905 patent: a sheet with a schematic drawn on it ----------
const patentTex = () => {
  const c = document.createElement("canvas"); c.width = 768; c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = "#efe2c4"; g.fillRect(0, 0, 768, 1024);
  g.strokeStyle = "#3a2c22"; g.lineWidth = 6;
  g.strokeRect(30, 30, 708, 964);
  g.font = "700 64px Georgia, serif"; g.fillStyle = "#3a2c22"; g.textAlign = "center"; g.fillText("1905", 384, 130);
  g.lineWidth = 5;
  // engine block + piston
  g.strokeRect(120, 300, 260, 360); g.strokeRect(170, 440, 160, 80);
  // exhaust pipe → turbine circle → shaft → compressor circle → intake pipe back into the engine
  g.beginPath(); g.moveTo(380, 340); g.lineTo(470, 340); g.stroke();
  g.beginPath(); g.arc(520, 360, 60, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(520, 420); g.lineTo(520, 560); g.stroke();
  g.beginPath(); g.arc(520, 620, 60, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(460, 620); g.lineTo(380, 620); g.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(520, 360); g.lineTo(520 + Math.cos(a) * 50, 360 + Math.sin(a) * 50); g.stroke(); g.beginPath(); g.moveTo(520, 620); g.lineTo(520 + Math.cos(a) * 50, 620 + Math.sin(a) * 50); g.stroke(); }
  g.lineWidth = 2; for (let y = 760; y < 960; y += 26) { g.beginPath(); g.moveTo(90, y); g.lineTo(680 - (y % 3) * 40, y); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
};
export const Patent: React.FC<{ pos?: V3; rot?: V3; s?: number }> = ({ pos = [0, 1, 0], rot = [-0.25, 0, 0], s = 1 }) => {
  const tex = useMemo(patentTex, []);
  return (
    <group position={pos} rotation={rot} scale={s}>
      <Box size={[3.2, 4.2, 0.08]} pos={[0, 0, -0.06]} color="#5a3a26" rough={0.7} />
      <mesh castShadow layers={LAYER_INK}><planeGeometry args={[2.9, 3.86]} /><meshStandardMaterial map={tex} roughness={0.8} /></mesh>
    </group>
  );
};

// ---------- mountain (Pikes Peak) + a 1918 truck carrying an aircraft engine ----------
export const Mountain: React.FC = () => (
  <group>
    <Box size={[220, 0.4, 220]} pos={[0, -0.2, 0]} color="#7a6a5a" rough={0.95} bevel={false} />
    {[[-18, -30, 26, 30], [10, -40, 34, 36], [36, -26, 18, 22], [-40, -20, 16, 18]].map(([x, z, h, r], i) => (
      <group key={i} position={[x, 0, z]}>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow><coneGeometry args={[r, h, 7]} /><meshStandardMaterial color="#6e6070" roughness={0.95} /></mesh>
        <mesh position={[0, h * 0.82, 0]}><coneGeometry args={[r * 0.36, h * 0.36, 7]} /><meshStandardMaterial color="#f4f6fa" roughness={0.8} /></mesh>
      </group>
    ))}
    {Array.from({ length: 14 }).map((_, i) => (
      <mesh key={i} position={[(hash(i) - 0.5) * 30, 0.3, -2 - hash(i + 4) * 12]} scale={[0.6 + hash(i + 1), 0.4 + hash(i + 2) * 0.5, 0.6]}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#8a7c70" roughness={1} /></mesh>
    ))}
    {Array.from({ length: 10 }).map((_, i) => (
      <mesh key={"s" + i} position={[(hash(i + 20) - 0.5) * 26, 0.05, -1 - hash(i + 30) * 10]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.8 + hash(i) * 1.2, 10]} /><meshStandardMaterial color="#f4f6fa" roughness={0.9} /></mesh>
    ))}
  </group>
);
export const Truck: React.FC<{ pos?: V3; rotY?: number; turbo?: boolean; heat?: N; smoke?: N }> = ({ pos = [0, 0, 0], rotY = 0, turbo = true, heat = 0.6, smoke = 0 }) => {
  const t = useT();
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Box size={[5.4, 0.3, 2.2]} pos={[0, 0.9, 0]} color="#4a5a3a" rough={0.7} ink />
      <Box size={[1.6, 1.6, 2.0]} pos={[2.3, 1.85, 0]} color="#4a5a3a" rough={0.7} ink />
      <Box size={[1.2, 0.7, 1.9]} pos={[3.3, 1.4, 0]} color="#3a4a2e" rough={0.7} />
      {[-1.8, 0, 2.4].map((x) => [-1.05, 1.05].map((z) => <Cyl key={x + ":" + z} r={0.48} h={0.32} pos={[x, 0.48, z]} rot={[Math.PI / 2, 0, 0]} color="#22222a" rough={0.9} />))}
      {/* the Liberty V12 on a test stand */}
      <group position={[-0.8, 1.05, 0]}>
        <Box size={[2.6, 0.9, 1.0]} pos={[0, 0.5, 0]} color="#5a5f6e" rough={0.45} ink />
        {Array.from({ length: 6 }).map((_, i) => [-0.32, 0.32].map((z) => <Cyl key={i + ":" + z} r={0.16} h={0.5} pos={[-1.0 + i * 0.4, 1.15, z]} rot={[z > 0 ? -0.5 : 0.5, 0, 0]} color="#8e96a3" rough={0.4} />))}
        {turbo ? <Turbo pos={[1.7, 1.0, 0]} s={0.42} rotY={Math.PI / 2} heat={heat} spin={20} flow={0.9} /> : null}
        <Cyl r={0.9} h={0.06} pos={[-1.45, 0.6, 0]} rot={[0, 0, Math.PI / 2]} color="#6a4a2a" rough={0.6} />
      </group>
      {/* exhaust smoke puffs */}
      {Array.from({ length: 6 }).map((_, i) => {
        const k = clamp(num(smoke, t));
        const u = (t * 0.5 + i / 6) % 1;
        return k > 0.02 ? <mesh key={"p" + i} position={[-2.5 - u * 1.5, 2.2 + u * 2, 0]} scale={(0.3 + u * 0.8) * k} layers={LAYER_FX}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#c9ccd6" transparent opacity={0.6 * (1 - u)} /></mesh> : null;
      })}
    </group>
  );
};

// ---------- a 1920s passenger liner (two funnels) on the open sea ----------
export const Sea: React.FC = () => {
  const t = useT();
  return (
    <group>
      <Box size={[240, 0.4, 240]} pos={[0, -0.3, 0]} color="#3f7fb8" rough={0.3} bevel={false} />
      {Array.from({ length: 20 }).map((_, i) => (
        <Box key={i} size={[1.2, 0.04, 0.12]} pos={[(hash(i) - 0.5) * 34 + Math.sin(t + i) * 0.3, -0.08, -2 - hash(i + 3) * 18]} color="#d8ecf8" rough={0.4} bevel={false} shadow={false} />
      ))}
      <Box size={[240, 40, 0.4]} pos={[0, 18, -60]} color="#a9d0ee" rough={1} bevel={false} shadow={false} />
    </group>
  );
};
export const Liner: React.FC<{ pos?: V3; s?: number; smoke?: N }> = ({ pos = [0, 0, 0], s = 1, smoke = 1 }) => {
  const t = useT();
  const bob = Math.sin(t * 1.2) * 0.06;
  const k = clamp(num(smoke, t));
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]} rotation={[0, 0, Math.sin(t * 0.8) * 0.012]} scale={s}>
      <Box size={[12, 1.6, 2.6]} pos={[0, 0.6, 0]} color="#1f2a3a" rough={0.5} ink />
      <Box size={[12.02, 0.36, 2.62]} pos={[0, -0.1, 0]} color="#b8392f" rough={0.5} bevel={false} />
      <mesh position={[6, 0.6, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow><coneGeometry args={[1.3, 1.6, 4]} /><meshPhysicalMaterial color="#1f2a3a" roughness={0.5} /></mesh>
      <Box size={[8, 0.9, 2.3]} pos={[-0.6, 1.85, 0]} color="#f2f0ea" rough={0.5} ink />
      <Box size={[5, 0.7, 2.1]} pos={[-0.6, 2.65, 0]} color="#f2f0ea" rough={0.5} />
      {Array.from({ length: 14 }).map((_, i) => <Box key={i} size={[0.22, 0.22, 0.02]} pos={[-4.2 + i * 0.55, 1.9, 1.16]} color="#2a3a5c" rough={0.2} bevel={false} />)}
      {[-1.8, 0.8].map((x) => (
        <group key={x}>
          <Cyl r={0.42} h={1.8} pos={[x, 3.8, 0]} color="#e0a83a" rough={0.5} ink />
          <Cyl r={0.44} h={0.35} pos={[x, 4.6, 0]} color="#1f1f26" rough={0.6} />
          {Array.from({ length: 5 }).map((_, i) => {
            const u = (t * 0.4 + i / 5) % 1;
            return k > 0.02 ? <mesh key={i} position={[x - u * 2.4, 5.0 + u * 1.8, 0]} scale={(0.35 + u * 0.9) * k} layers={LAYER_FX}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#9a9ca8" transparent opacity={0.55 * (1 - u)} /></mesh> : null;
          })}
        </group>
      ))}
    </group>
  );
};

// ---------- sky: clouds + generic WWII-style aircraft ----------
export const Clouds: React.FC<{ y?: number; n?: number; drift?: number }> = ({ y = -6, n = 22, drift = 2 }) => {
  const t = useT();
  return (
    <group>
      <Box size={[300, 60, 0.4]} pos={[0, 10, -90]} color="#bcd8f4" rough={1} bevel={false} shadow={false} />
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} position={[((hash(i) - 0.5) * 80 + t * drift + 40) % 80 - 40, y + hash(i + 2) * 3, -6 - hash(i + 5) * 40]}>
          {[0, 1, 2].map((j) => <mesh key={j} position={[j * 1.6 - 1.6, (j % 2) * 0.5, 0]} scale={[2.2, 1.2, 1.6]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#ffffff" roughness={1} /></mesh>)}
        </group>
      ))}
    </group>
  );
};
export const Plane: React.FC<{ pos?: V3; rot?: V3; s?: number; kind?: "bomber" | "fighter" | "biplane"; color?: string; turbo?: N; xray?: boolean }> = ({
  pos = [0, 0, 0], rot = [0, 0, 0], s = 1, kind = "bomber", color = "#9aa3ae", turbo = 0, xray = false,
}) => {
  const t = useT();
  const g = clamp(num(turbo, t));
  const prop = (x: number, y: number, z: number, k: string) => (
    <group key={k} position={[x, y, z]} rotation={[t * 40, 0, 0]}>
      {[0, 1, 2].map((i) => <Box key={i} size={[0.05, 1.3, 0.14]} rot={[(i * Math.PI * 2) / 3, 0, 0]} color="#2a2a30" bevel={false} />)}
    </group>
  );
  if (kind === "biplane") return (
    <group position={pos} rotation={rot} scale={s}>
      <Box size={[4.2, 0.6, 0.7]} pos={[0, 0, 0]} color={color} rough={0.6} ink />
      <Box size={[1.0, 0.06, 7.0]} pos={[0.6, 0.55, 0]} color={color} rough={0.6} ink />
      <Box size={[1.0, 0.06, 6.4]} pos={[0.6, -0.35, 0]} color={color} rough={0.6} />
      <Box size={[0.7, 0.9, 0.06]} pos={[-1.9, 0.4, 0]} color={color} rough={0.6} />
      {prop(2.2, 0, 0, "p")}
    </group>
  );
  if (kind === "fighter") return (
    <group position={pos} rotation={rot} scale={s}>
      <mesh rotation={[0, 0, -Math.PI / 2]} castShadow layers={LAYER_INK}><capsuleGeometry args={[0.55, 5.2, 8, 16]} /><meshPhysicalMaterial color={color} roughness={0.4} clearcoat={0.4} /></mesh>
      <Box size={[1.6, 0.12, 8.2]} pos={[0.6, -0.25, 0]} color={color} rough={0.45} ink />
      <Box size={[0.8, 0.08, 2.8]} pos={[-2.6, 0.1, 0]} color={color} rough={0.45} />
      <Box size={[0.8, 1.2, 0.08]} pos={[-2.7, 0.6, 0]} color={color} rough={0.45} />
      <mesh position={[0.6, 0.55, 0]} scale={[0.9, 0.45, 0.45]}><sphereGeometry args={[1, 14, 10]} /><meshPhysicalMaterial color="#9fd0f0" roughness={0.05} transmission={0.3} /></mesh>
      {prop(3.3, 0, 0, "p")}
      {/* the turbo in the tail + the long duct to the engine (glows when highlighted) */}
      <group position={[-2.0, -0.2, 0]}>
        <mesh scale={0.32} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color={HOT} toneMapped={false} transparent opacity={0.25 + 0.75 * g} /></mesh>
      </group>
      <mesh position={[0.6, -0.3, 0]} rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}><cylinderGeometry args={[0.09, 0.09, 5.2, 8]} /><meshBasicMaterial color={AIR} toneMapped={false} transparent opacity={(xray ? 0.3 : 0) + 0.7 * g} /></mesh>
    </group>
  );
  return (
    <group position={pos} rotation={rot} scale={s}>
      <mesh rotation={[0, 0, -Math.PI / 2]} castShadow layers={LAYER_INK}><capsuleGeometry args={[0.75, 8.5, 8, 16]} /><meshPhysicalMaterial color={color} roughness={0.4} clearcoat={0.4} /></mesh>
      <Box size={[2.4, 0.16, 15]} pos={[0.8, 0, 0]} color={color} rough={0.45} ink />
      <Box size={[1.2, 0.1, 4.2]} pos={[-4.4, 0.3, 0]} color={color} rough={0.45} />
      <Box size={[1.4, 2.0, 0.1]} pos={[-4.5, 1.2, 0]} color={color} rough={0.45} />
      <mesh position={[4.3, 0.2, 0]} scale={[0.8, 0.6, 0.66]}><sphereGeometry args={[1, 14, 10]} /><meshPhysicalMaterial color="#9fd0f0" roughness={0.05} /></mesh>
      {[-5.2, -2.6, 2.6, 5.2].map((z) => (
        <group key={z}>
          <Cyl r={0.42} h={1.6} pos={[1.6, -0.1, z]} rot={[0, 0, Math.PI / 2]} color="#6a727e" rough={0.45} />
          {prop(2.45, -0.1, z, "p" + z)}
          {/* turbo under each nacelle */}
          <mesh position={[0.6, -0.55, z]} scale={0.22} layers={LAYER_FX}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color={HOT} toneMapped={false} transparent opacity={0.2 + 0.8 * g} /></mesh>
        </group>
      ))}
    </group>
  );
};

// ---------- cars ----------
const Wheels: React.FC<{ xs: number[]; z: number; r?: number; y?: number; spin?: number }> = ({ xs, z, r = 0.38, y, spin = 0 }) => {
  const t = useT();
  return <>{xs.map((x) => [-z, z].map((zz) => (
    <group key={x + ":" + zz} position={[x, y ?? r, zz]} rotation={[Math.PI / 2, t * spin, 0]}>
      <Cyl r={r} h={0.26} color="#1e1e24" rough={0.9} />
      <Cyl r={r * 0.55} h={0.28} color="#c9ced6" rough={0.3} />
    </group>
  )))}</>;
};
// a 60s/70s coupé (Jetfire / 2002 / 911 silhouettes are generic boxes, no badges)
export const OldCar: React.FC<{ pos?: V3; rotY?: number; color?: string; spoiler?: boolean; s?: number; jolt?: N; tank?: boolean }> = ({
  pos = [0, 0, 0], rotY = 0, color = "#e8e4da", spoiler = false, s = 1, jolt = 0, tank = false,
}) => {
  const t = useT();
  const j = num(jolt, t);
  return (
    <group position={pos} rotation={[0, rotY, -0.05 * j]} scale={s}>
      <Box size={[4.2, 0.75, 1.8]} pos={[0, 0.75, 0]} color={color} rough={0.35} clearcoat={0.6} ink />
      <Box size={[2.2, 0.65, 1.6]} pos={[-0.3, 1.45, 0]} color={color} rough={0.35} clearcoat={0.6} ink />
      <Box size={[2.0, 0.5, 1.62]} pos={[-0.3, 1.47, 0]} color="#2a3a5c" rough={0.1} bevel={false} />
      <Box size={[0.08, 0.22, 1.5]} pos={[2.12, 0.75, 0]} color="#c9ced6" rough={0.25} />
      {[-0.6, 0.6].map((z) => <mesh key={z} position={[2.13, 0.85, z]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.16, 16]} /><meshBasicMaterial color="#fff6d8" toneMapped={false} /></mesh>)}
      <Wheels xs={[-1.35, 1.35]} z={0.85} />
      {/* front spoiler with the word written backwards (readable in the mirror of the car ahead) */}
      {spoiler ? (
        <group position={[2.2, 0.32, 0]} rotation={[0, Math.PI / 2, 0]}>
          <Box size={[1.9, 0.26, 0.12]} color="#1e1e24" rough={0.5} />
          <Plaque text="turbo" pos={[0, 0, 0.08]} w={1.4} h={0.22} bg="#1e1e24" fg="#f2c14e" mirror />
        </group>
      ) : null}
      {tank ? <Cyl r={0.2} h={0.5} pos={[1.4, 1.25, 0.55]} color="#7fc8ff" rough={0.2} /> : null}
    </group>
  );
};
// an F1 car of the turbo era: low wedge, big rear wing; `smoke` makes it the "teapot"
export const F1Car: React.FC<{ pos?: V3; rotY?: number; color?: string; smoke?: N; s?: number }> = ({ pos = [0, 0, 0], rotY = 0, color = "#f2c230", smoke = 0, s = 1 }) => {
  const t = useT();
  const k = clamp(num(smoke, t));
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <Box size={[4.6, 0.45, 0.9]} pos={[0, 0.5, 0]} color={color} rough={0.3} clearcoat={0.7} ink />
      <Box size={[1.6, 0.5, 1.9]} pos={[-0.4, 0.55, 0]} color={color} rough={0.3} clearcoat={0.7} ink />
      <Box size={[0.9, 0.4, 0.7]} pos={[0.2, 0.95, 0]} color="#1e1e24" rough={0.5} />
      <Box size={[0.3, 0.06, 1.9]} pos={[2.3, 0.3, 0]} color={color} rough={0.3} />
      <Box size={[0.5, 0.08, 2.0]} pos={[-2.2, 1.45, 0]} color={color} rough={0.3} ink />
      {[-0.95, 0.95].map((z) => <Box key={z} size={[0.5, 0.8, 0.06]} pos={[-2.2, 1.05, z]} color="#1e1e24" rough={0.5} />)}
      <Wheels xs={[-1.5, 1.6]} z={1.0} r={0.42} spin={20} />
      {Array.from({ length: 10 }).map((_, i) => {
        const u = (t * 0.7 + i / 10) % 1;
        return k > 0.02 ? <mesh key={i} position={[-2.6 - u * 3, 0.8 + u * 1.6, (hash(i) - 0.5) * 0.8]} scale={(0.3 + u * 1.1) * k} layers={LAYER_FX}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#e6e8ee" transparent opacity={0.7 * (1 - u)} /></mesh> : null;
      })}
    </group>
  );
};
// a modern hatchback; `badge` is shown on the tailgate (letters only, e.g. "TSI")
export const Hatch: React.FC<{ pos?: V3; rotY?: number; color?: string; badge?: string; s?: number }> = ({ pos = [0, 0, 0], rotY = 0, color = "#3f6fae", badge, s = 1 }) => (
  <group position={pos} rotation={[0, rotY, 0]} scale={s}>
    <Box size={[3.9, 0.85, 1.75]} pos={[0, 0.8, 0]} color={color} rough={0.3} clearcoat={0.7} ink />
    <Box size={[2.4, 0.75, 1.62]} pos={[-0.4, 1.55, 0]} color={color} rough={0.3} clearcoat={0.7} ink />
    <Box size={[2.2, 0.6, 1.64]} pos={[-0.35, 1.57, 0]} color="#1e2a40" rough={0.08} bevel={false} />
    <Box size={[0.06, 0.6, 1.4]} pos={[-1.62, 1.55, 0]} color="#1e2a40" rough={0.08} bevel={false} />
    {[-0.62, 0.62].map((z) => <Box key={z} size={[0.06, 0.18, 0.36]} pos={[-1.96, 1.0, z]} color="#d0302a" emissive="#ff2a1a" emissiveIntensity={0.5} bevel={false} />)}
    <Wheels xs={[-1.25, 1.3]} z={0.82} r={0.36} />
    {badge ? <Plaque text={badge} pos={[-1.99, 0.82, 0]} rotY={-Math.PI / 2} w={1.0} h={0.34} bg="#d8dce4" fg="#1e1e24" /> : null}
  </group>
);

// ---------- street of today ----------
export const Street: React.FC = () => {
  const road = useMemo(() => painted("#4a4e5e", [6, 2], 900), []);
  return (
    <group>
      <Box size={[90, 0.4, 14]} pos={[0, -0.2, 0]} map={road} rough={0.85} bevel={false} />
      <Box size={[90, 0.5, 6]} pos={[0, -0.05, -9]} color="#b8b4ac" rough={0.9} bevel={false} />
      {Array.from({ length: 12 }).map((_, i) => <Box key={i} size={[2, 0.02, 0.2]} pos={[-30 + i * 5.5, 0.01, 0]} color="#f2f0ea" bevel={false} shadow={false} />)}
      {Array.from({ length: 8 }).map((_, i) => (
        <Box key={"b" + i} size={[6, 8 + hash(i) * 8, 6]} pos={[-24 + i * 7, 4 + hash(i) * 4, -15]} color={["#c9a88a", "#9aa8c0", "#d8c8a8", "#a8b89a"][i % 4]} rough={0.9} />
      ))}
      {Array.from({ length: 6 }).map((_, i) => <Cyl key={"l" + i} r={0.08} h={4} pos={[-20 + i * 8, 2, -6.6]} color="#3a3f4a" />)}
    </group>
  );
};

// ---------- the shaft in its bearing, floating on an oil film (close-up) ----------
export const Bearing: React.FC<{ pos?: V3; s?: number; heat?: N; oil?: N; burnt?: N }> = ({ pos = [0, 2, 0], s = 1, heat = 0.4, oil = 1, burnt = 0 }) => {
  const t = useT();
  const h = clamp(num(heat, t)), o = clamp(num(oil, t)), b = clamp(num(burnt, t));
  // axis = X; the housing is cut in half (back half only) so the camera at +Z sees shaft + oil film
  return (
    <group position={pos} scale={s}>
      <mesh rotation={[0, 0, Math.PI / 2]} receiveShadow><cylinderGeometry args={[1.3, 1.3, 2.6, 40, 1, true, Math.PI / 2, Math.PI]} /><meshPhysicalMaterial color={STEEL} roughness={0.4} side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.55, 1.55, 2.6, 40, 1, true, Math.PI / 2, Math.PI]} /><meshPhysicalMaterial color={CAST} roughness={0.6} side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[t * 30, 0, Math.PI / 2]} castShadow layers={LAYER_INK}><cylinderGeometry args={[0.85, 0.85, 4.2, 28]} /><meshPhysicalMaterial color="#e6e9ee" roughness={0.15} clearcoat={1} emissive={HOT} emissiveIntensity={h * 0.7} /></mesh>
      {/* the oil film: a thin glowing amber sleeve between shaft and housing (darkens when it cooks) */}
      <mesh rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}><cylinderGeometry args={[1.08, 1.08, 2.5, 40, 1, true]} /><meshBasicMaterial color={mix("#f2b23a", "#2a1a10", b)} transparent opacity={0.55 * o} side={THREE.DoubleSide} toneMapped={false} /></mesh>
      {Array.from({ length: 10 }).map((_, i) => { const a = t * 3 + i * 0.63; return (
        <mesh key={i} position={[-1.1 + (i % 5) * 0.55, Math.sin(a) * 0.98, Math.cos(a) * 0.98]} scale={0.06} layers={LAYER_FX}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color={mix("#ffd36a", "#3a2a1e", b)} toneMapped={false} transparent opacity={o} /></mesh>); })}
    </group>
  );
};

// ---------- an A4 sheet with a tiny 3-cylinder block on it ----------
export const SheetEngine: React.FC<{ pos?: V3 }> = ({ pos = [0, 1, 0] }) => (
  <group position={pos}>
    <Box size={[2.1, 0.02, 2.97]} pos={[0, 0, 0]} color="#f6f6f2" rough={0.9} bevel={false} />
    <Box size={[1.5, 1.0, 1.9]} pos={[0, 0.52, 0]} color="#6a7286" rough={0.45} ink />
    {[-0.55, 0, 0.55].map((z) => <Cyl key={z} r={0.24} h={0.12} pos={[0, 1.07, z]} color="#b8392f" rough={0.4} />)}
    <Turbo pos={[0.95, 0.9, 0]} s={0.22} rotY={Math.PI / 2} heat={0.3} spin={20} flow={0.6} />
  </group>
);

// ---------- podium + trophy (first wins / first title) ----------
export const Podium: React.FC<{ pos?: V3; pop?: N }> = ({ pos = [0, 0, 0], pop = 1 }) => {
  const t = useT();
  const k = ease(clamp(num(pop, t)));
  return (
    <group position={pos} scale={[1, 0.01 + 0.99 * k, 1]}>
      <Box size={[1.6, 1.4, 1.4]} pos={[0, 0.7, 0]} color="#e8e4da" rough={0.6} ink />
      <Box size={[1.6, 0.9, 1.4]} pos={[-1.7, 0.45, 0]} color="#c9ced6" rough={0.6} />
      <Box size={[1.6, 0.6, 1.4]} pos={[1.7, 0.3, 0]} color="#c9ced6" rough={0.6} />
      <Cyl r={0.25} r2={0.4} h={0.6} pos={[0, 1.75, 0]} color="#f2c14e" rough={0.2} clearcoat={1} ink />
      <Cyl r={0.12} h={0.3} pos={[0, 1.4, 0]} color="#f2c14e" rough={0.2} />
    </group>
  );
};

// ---------- a time-lag bar: throttle (instant) vs boost (late) ----------
export const LagBars: React.FC<{ pos?: V3; t0?: number; lag?: number }> = ({ pos = [0, 3, 0], t0 = 0.3, lag = 1.6 }) => {
  const t = useT();
  const thr = ease(ramp(t, t0, t0 + 0.25));
  const bst = ease(ramp(t, t0 + lag, t0 + lag + 0.5));
  return (
    <group position={pos}>
      {[[thr, "#f2c14e", 0.7], [bst, "#ff5a1e", -0.7]].map(([v, c, y], i) => (
        <group key={i} position={[0, y as number, 0]}>
          <Box size={[4.2, 0.5, 0.1]} pos={[0, 0, 0]} color="#22263a" rough={0.6} bevel={false} />
          <Box size={[0.01 + 4.0 * (v as number), 0.38, 0.12]} pos={[-2.0 + 2.0 * (v as number), 0, 0.03]} color={c as string} emissive={c as string} emissiveIntensity={0.4} bevel={false} />
        </group>
      ))}
    </group>
  );
};
