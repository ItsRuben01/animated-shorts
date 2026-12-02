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
export { Turbo, Engine, Truck, Liner, Plane, OldCar, F1Car, Hatch, SheetEngine, LibertyV12, CarWheel, TurboWheel, Studio, StudioEnv } from "./models";
import { StudioEnv as Env } from "./models";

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
      <Env intensity={0.55} />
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
    <Env intensity={0.6} />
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
// ---------- a 1920s passenger liner (two funnels) on the open sea ----------
export const Sea: React.FC = () => {
  const t = useT();
  return (
    <group>
      <Env intensity={0.55} />
      <Box size={[240, 0.4, 240]} pos={[0, -0.3, 0]} color="#3f7fb8" rough={0.3} bevel={false} />
      {Array.from({ length: 20 }).map((_, i) => (
        <Box key={i} size={[1.2, 0.04, 0.12]} pos={[(hash(i) - 0.5) * 34 + Math.sin(t + i) * 0.3, -0.08, -2 - hash(i + 3) * 18]} color="#d8ecf8" rough={0.4} bevel={false} shadow={false} />
      ))}
      <Box size={[240, 40, 0.4]} pos={[0, 18, -60]} color="#a9d0ee" rough={1} bevel={false} shadow={false} />
    </group>
  );
};
// ---------- sky: clouds + generic WWII-style aircraft ----------
export const Clouds: React.FC<{ y?: number; n?: number; drift?: number }> = ({ y = -6, n = 22, drift = 2 }) => {
  const t = useT();
  return (
    <group>
      <Env intensity={0.55} />
      <Box size={[300, 60, 0.4]} pos={[0, 10, -90]} color="#bcd8f4" rough={1} bevel={false} shadow={false} />
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} position={[((hash(i) - 0.5) * 80 + t * drift + 40) % 80 - 40, y + hash(i + 2) * 3, -6 - hash(i + 5) * 40]}>
          {[0, 1, 2].map((j) => <mesh key={j} position={[j * 1.6 - 1.6, (j % 2) * 0.5, 0]} scale={[2.2, 1.2, 1.6]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#ffffff" roughness={1} /></mesh>)}
        </group>
      ))}
    </group>
  );
};
// ---------- street of today ----------
export const Street: React.FC = () => {
  const road = useMemo(() => painted("#4a4e5e", [6, 2], 900), []);
  return (
    <group>
      <Env intensity={0.55} />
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
