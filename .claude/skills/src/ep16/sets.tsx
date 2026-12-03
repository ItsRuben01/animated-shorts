// ep16 (turbo long documentary) — the pieces of the world. In-world labels: numbers, units, years and symbols only
// (the same sets render ES and EN; decimals follow `lang`).
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Cyl } from "../engine/kit";
import { painted, brushed, signTex, isDark, honeycombTex, badgeTex } from "../engine/tex";
import type { V3 } from "../engine/Stage";
import { LAYER_FX, LAYER_INK } from "../engine/Stage";
import { useT } from "../ep6/sets";
import { ramp, ease } from "./world";
export { Turbo, Engine, Truck, SheetEngine, LibertyV12, CarWheel, TurboWheel, StudioEnv } from "./models";
import { StudioEnv as Env } from "./models";
import { WorkshopEnv, TownEnv, CanyonEnv, SeaEnv, SkyEnv, Car, F1, Aircraft, Ship, CAR_SPECS, Cel, CBox, wrapBumperGeo } from "../engine/kit2";
import type { CarModel } from "../engine/kit2";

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
// Aerial advertising banner towed by a plane: a tow rope from the tail, a weighted leading pole and a cloth banner whose
// vertices ripple every frame. `from` = tail hook in the parent's space; the banner trails along -X. `pop` unfurls it.
export const TowBanner: React.FC<{ text: string; from: V3; w?: number; h?: number; rope?: number; pop?: N; bg?: string; fg?: string }> = ({
  text, from, w = 2.6, h = 0.9, rope = 1.6, pop = 1, bg = "#f4efe2", fg = "#b0281e",
}) => {
  const t = useT();
  const k = ease(clamp(num(pop, t)));
  const tex = useMemo(() => signTex([text], bg, fg, 1024, 1024 * (h / w)), [text, bg, fg, w, h]);
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 32, 6), [w, h]);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  // cloth ripple: travelling wave whose amplitude grows towards the free (trailing) edge
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3], y = base[i * 3 + 1];
    const u = (w / 2 - x) / w; // 0 at the pole, 1 at the free edge
    pos.setXYZ(i, x, y - u * u * 0.12, Math.sin(u * 9 - t * 9) * 0.09 * (0.2 + u) + Math.sin(y * 3 + t * 5) * 0.015 * u);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  if (k <= 0.01) return null;
  const [fx, fy, fz] = from;
  const px = fx - rope, py = fy - 0.25;
  const ropeLen = Math.hypot(rope, 0.25);
  const ropeAng = Math.atan2(fy - py, fx - px);
  return (
    <group>
      {/* tow rope */}
      <mesh position={[(fx + px) / 2, (fy + py) / 2, fz]} rotation={[0, 0, ropeAng + Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, ropeLen, 6]} /><meshStandardMaterial color="#3a342c" roughness={0.9} />
      </mesh>
      {/* bridle to the pole ends */}
      {[-1, 1].map((sd) => {
        const ex = px - 0.05, ey = py + sd * h * 0.5;
        const L = Math.hypot(0.05, ey - py), a = Math.atan2(ey - py, ex - px);
        return <mesh key={sd} position={[(px + ex) / 2, (py + ey) / 2, fz]} rotation={[0, 0, a - Math.PI / 2]}><cylinderGeometry args={[0.008, 0.008, L, 5]} /><meshStandardMaterial color="#3a342c" roughness={0.9} /></mesh>;
      })}
      {/* leading pole (weighted at the bottom) */}
      <mesh position={[px - 0.05, py, fz]}><cylinderGeometry args={[0.025, 0.025, h * 1.08, 10]} /><meshPhysicalMaterial color="#8a6a44" roughness={0.6} /></mesh>
      <mesh position={[px - 0.05, py - h * 0.56, fz]}><sphereGeometry args={[0.05, 12, 8]} /><meshPhysicalMaterial color="#5a5e66" roughness={0.3} metalness={0.9} /></mesh>
      {/* the cloth, unfurling from the pole */}
      <group position={[px - 0.08, py, fz]} scale={[k, 1, 1]}>
        <mesh geometry={geo} position={[-w / 2, 0, 0]} castShadow>
          <meshStandardMaterial map={tex} roughness={0.85} side={THREE.DoubleSide} userData={{ surf: "none" }} />
        </mesh>
      </group>
    </group>
  );
};

export const Plaque: React.FC<{ text: string | string[]; pos: V3; w?: number; h?: number; rotY?: number; bg?: string; fg?: string; pop?: N; mirror?: boolean; wall?: boolean; mount?: "stand" | "hang" | "none"; ground?: number; ceiling?: number }> = ({
  text, pos, w = 2.2, h = 1.0, rotY = 0, bg = "#1c2340", fg = "#f2c14e", pop = 1, mirror = false, wall = false, mount = "stand", ground = 0, ceiling,
}) => {
  const t = useT();
  const k = ease(clamp(num(pop, t)));
  const lines = Array.isArray(text) ? text : [text];
  const tex = useMemo(() => signTex(lines, bg, fg, 1024, 1024 * (h / w)), [lines.join("|"), bg, fg, w, h]);
  if (k <= 0.01) return null;
  const dark = isDark(bg);
  if (wall) {
    // industrial wall plate: bevelled brushed-steel plate, 4 countersunk screws, the printed face inset on it
    const W = w + 0.22, H = h + 0.22;
    return (
      <group position={pos} rotation={[0, rotY, 0]}>
        <Box size={[W, H, 0.06]} color="#9aa3ad" rough={0.32} surf="metal" />
        {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sy], i) => (
          <mesh key={i} position={[sx * (W / 2 - 0.07), sy * (H / 2 - 0.07), 0.032]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.012, 16]} /><meshPhysicalMaterial color="#c9ced6" roughness={0.25} metalness={1} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.033]}>
          <planeGeometry args={[w, h]} />
          <meshStandardMaterial map={tex} roughness={0.5} transparent alphaTest={0.5} userData={{ surf: "none" }} />
        </mesh>
      </group>
    );
  }
  // modern editorial panel: thin rounded slab + the panel face (same aspect as the texture, never stretched), carried by
  // a steel sign stand (two posts to the floor, bolted base plates, top rail) so it never floats in the air
  const lift = pos[1] - h / 2 - ground;
  const stand = mount === "stand" && lift > 0.15;
  const postX = Math.max(0.2, w / 2 - 0.12);
  return (
    <group>
    {stand ? <group position={[pos[0], ground, pos[2]]} rotation={[0, rotY, 0]}>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * postX, 0, -0.06]}>
          <mesh position={[0, (lift + h * 0.5) / 2, 0]} castShadow><cylinderGeometry args={[0.035, 0.04, lift + h * 0.5, 12]} /><meshPhysicalMaterial color="#5c636e" roughness={0.35} metalness={0.9} /></mesh>
          <mesh position={[0, 0.015, 0]} castShadow receiveShadow><boxGeometry args={[0.32, 0.03, 0.32]} /><meshPhysicalMaterial color="#4a5058" roughness={0.45} metalness={0.85} /></mesh>
          {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([bx, bz], i) => <mesh key={i} position={[bx * 0.12, 0.04, bz * 0.12]}><cylinderGeometry args={[0.018, 0.018, 0.025, 6]} /><meshPhysicalMaterial color="#b9c0ca" roughness={0.3} metalness={1} /></mesh>)}
        </group>
      ))}
      <mesh position={[0, lift + h * 0.5 - 0.02, -0.06]}><boxGeometry args={[postX * 2 + 0.08, 0.05, 0.05]} /><meshPhysicalMaterial color="#5c636e" roughness={0.35} metalness={0.9} /></mesh>
    </group> : null}
    {mount === "hang" ? (() => {
      // hung from the roof truss: two steel cables + ceiling clamps (for signs above machinery, where posts would cross it)
      const top = ceiling ?? pos[1] + 4;
      const L = top - (pos[1] + h / 2 * k);
      return <group position={[pos[0], pos[1] + h / 2 * k, pos[2]]} rotation={[0, rotY, 0]}>
        {[-1, 1].map((sd) => <group key={sd} position={[sd * (w / 2 - 0.1), 0, 0]}>
          <mesh position={[0, L / 2, 0]}><cylinderGeometry args={[0.008, 0.008, L, 5]} /><meshPhysicalMaterial color="#8a919c" roughness={0.3} metalness={1} /></mesh>
          <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.08, 0.06, 0.08]} /><meshPhysicalMaterial color="#5c636e" roughness={0.35} metalness={0.9} /></mesh>
          <mesh position={[0, L, 0]}><boxGeometry args={[0.16, 0.06, 0.16]} /><meshPhysicalMaterial color="#5c636e" roughness={0.35} metalness={0.9} /></mesh>
        </group>)}
      </group>;
    })() : null}
    <group position={pos} rotation={[0, rotY, 0]} scale={[0.01 + 0.99 * k, 0.01 + 0.99 * k, 1]}>
      <Box size={[w + 0.05, h + 0.05, 0.05]} color={dark ? "#0F172A" : "#CBD5E1"} rough={0.35} surf="gloss" />
      <mesh position={[0, 0, 0.027]} scale={[mirror ? -1 : 1, 1, 1]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} roughness={0.45} transparent alphaTest={0.5} side={THREE.DoubleSide} userData={{ surf: "none" }} />
      </mesh>
    </group>
    </group>
  );
};

// ---------- the workshop (chapter hub + turbo hero): kit v2 daylight workshop ----------
// (the room HDR stays on so the metal of the turbo / engine keeps its reflections)
export const Studio: React.FC<{ clear?: boolean; tidy?: boolean }> = ({ clear = false, tidy = false }) => <group><Env intensity={0.55} /><WorkshopEnv back={-12} clearCentre={clear} tidy={tidy} /></group>;
// `clear`: no lift / car in the centre of the back wall (for diagrams that need a clean background)
export const Hangar: React.FC<{ z?: number; bench?: boolean; warm?: boolean; clear?: boolean; tidy?: boolean }> = ({ clear, tidy }) => <Studio clear={clear} tidy={tidy} />;

// smooth aerodynamic streamlines: each path p(u) becomes a thin tube with bright "comet" pulses running along it
// (an animated dash texture), on the FX layer. Reads as airflow, not as a ring of balls.
let _dashImg: HTMLCanvasElement | null = null;
const dashImage = () => {
  if (_dashImg) return _dashImg;
  const c = document.createElement("canvas"); c.width = 256; c.height = 4;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, "rgb(0,0,0)"); gr.addColorStop(0.55, "rgb(60,60,60)"); gr.addColorStop(0.9, "rgb(255,255,255)"); gr.addColorStop(1, "rgb(0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 4);
  return (_dashImg = c);
};
export const FlowLines: React.FC<{ paths: ((u: number) => V3)[]; color?: string; r?: number; speed?: number; on?: N; pulses?: number }> = ({
  paths, color = AIR, r = 0.018, speed = 0.6, on = 1, pulses = 3,
}) => {
  const t = useT();
  const k = clamp(num(on, t));
  const items = useMemo(() => paths.map((p, i) => {
    const pts = Array.from({ length: 64 }, (_, j) => new THREE.Vector3(...p(j / 63)));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, r, 6, false);
    const tex = new THREE.CanvasTexture(dashImage());
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(pulses, 1);
    return { geo, tex, ph: hash(i + 5) };
  }), [paths.length, r, pulses]);
  if (k <= 0.01) return null;
  return (
    <group>
      {items.map((it, i) => {
        it.tex.offset.x = -(t * speed + it.ph) * 1;
        return (
          <group key={i}>
            <mesh geometry={it.geo} layers={LAYER_FX}><meshBasicMaterial color={color} alphaMap={it.tex} transparent opacity={k} depthWrite={false} toneMapped={false} /></mesh>
            <mesh geometry={it.geo} layers={LAYER_FX} scale={1}><meshBasicMaterial color={color} transparent opacity={0.14 * k} depthWrite={false} toneMapped={false} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

// a stream of small spheres along a path p(u) (u 0..1), flowing at `speed`
export const Stream: React.FC<{ path: (u: number) => V3; n?: number; color?: string; size?: number; speed?: number; on?: N; glow?: boolean; jitter?: number }> = ({
  path, n = 26, color = AIR, size = 0.07, speed = 0.6, on = 1, glow = true, jitter = 0.12,
}) => {
  const t = useT();
  const k = clamp(num(on, t));
  if (k <= 0.01) return null;
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const u = (t * speed + i / n + hash(i) * 0.03) % 1;
        const p = path(u);
        const j = (hash(i + 7) - 0.5) * jitter;
        return (
          <mesh key={i} position={[p[0] + j, p[1] + (hash(i + 3) - 0.5) * jitter, p[2] + j]} scale={size * (0.7 + hash(i + 1) * 0.6) * k} layers={LAYER_FX}>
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

// ---------- Pikes Peak: the canyon road with snow on the high strata ----------
export const Mountain: React.FC = () => <group><Env intensity={0.45} /><CanyonEnv snow bridge={false} /></group>;
// ---------- the 1926 liner on the open sea ----------
export const Sea: React.FC = () => <group><Env intensity={0.45} /><SeaEnv /></group>;
// ---------- the WWII sky ----------
export const Clouds: React.FC<{ y?: number; n?: number; drift?: number }> = () => <group><Env intensity={0.45} /><SkyEnv /></group>;
// ---------- today's street (track = the circuit version for the F1 pit) ----------
export const Street: React.FC<{ track?: boolean }> = ({ track = false }) => <group><Env intensity={0.45} /><TownEnv track={track} /></group>;

// ======================= vehicles: thin wrappers around the kit v2 models =======================
// cars: kit v2 Car + the story extras (2002 turbo spoiler with the mirrored word, side stripes, the "boost" tank, rear badge)
// a small chrome model badge in relief on the boot lid: raised polished letters + a dark offset shadow, no plate behind
export const ChromeBadge: React.FC<{ text: string; pos: V3; rotY?: number; h?: number }> = ({ text, pos, rotY = 0, h = 0.035 }) => {
  const tex = useMemo(() => badgeTex(text), [text]);
  const w = h * (tex.image as HTMLCanvasElement).width / (tex.image as HTMLCanvasElement).height;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0.002, -0.002, 0.001]}><planeGeometry args={[w, h]} /><meshBasicMaterial color="#000000" alphaMap={tex} transparent opacity={0.35} depthWrite={false} /></mesh>
      {[0.004, 0.006, 0.008].map((z, i) => <mesh key={z} position={[0, 0, z]}><planeGeometry args={[w, h]} /><meshPhysicalMaterial color={i === 2 ? "#ffffff" : "#b4bac2"} roughness={0.22} metalness={0.9} envMapIntensity={2.2} emissive="#ffffff" emissiveIntensity={i === 2 ? 0.12 : 0} alphaMap={tex} transparent alphaTest={0.4} userData={{ surf: "none" }} /></mesh>)}
    </group>
  );
};
export const OldCar: React.FC<{ pos?: V3; rotY?: number; color?: string; spoiler?: boolean; s?: number; jolt?: N; tank?: boolean; model?: CarModel; badge?: string; spin?: number }> = ({
  pos = [0, 0, 0], rotY = 0, color = "#e8e4da", spoiler = false, s = 1, jolt = 0, tank = false, model = "bmw", badge, spin = 0,
}) => {
  const t = useT();
  const j = num(jolt, t);
  const S = CAR_SPECS[model];
  const xF = S.L / 2, xR = -S.L / 2;
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <Car model={model} color={color} roll={-0.05 * j} spin={spin}>
        {spoiler ? (
          <>
          {/* front air dam: wraps round the nose corners under the bumper (same U section), satin black */}
          <mesh geometry={wrapBumperGeo(S.W * 0.47, 0.45, 0.2, 0.13)} position={[xF + 0.05, 0.2, 0]} castShadow receiveShadow><meshStandardMaterial color="#1c1d22" roughness={0.55} metalness={0.1} /></mesh>
          <group position={[xF - 0.03, 0.2, 0]} rotation={[0, Math.PI / 2, 0]}>
            {/* deep intake: honeycomb mesh set back in a black duct, 3 horizontal louvres */}
            <mesh position={[0, -0.005, 0.07]}><boxGeometry args={[S.W * 0.62, 0.09, 0.04]} /><meshStandardMaterial color="#050506" roughness={0.9} userData={{ surf: "none" }} /></mesh>
            <mesh position={[0, -0.005, 0.087]}><planeGeometry args={[S.W * 0.6, 0.08]} /><meshStandardMaterial map={honeycombTex()} roughness={0.55} metalness={0.4} userData={{ surf: "none" }} /></mesh>
            {[-0.025, 0, 0.025].map((y) => <mesh key={y} position={[0, y - 0.005, 0.095]}><boxGeometry args={[S.W * 0.6, 0.007, 0.018]} /><meshPhysicalMaterial color="#2a2d33" roughness={0.35} metalness={0.8} /></mesh>)}
            {[[0, 0.048, S.W * 0.64, 0.01], [0, -0.058, S.W * 0.64, 0.01]].map(([x, y, w, h], i) => <mesh key={"fr" + i} position={[x, y, 0.092]}><boxGeometry args={[w, h, 0.02]} /><meshPhysicalMaterial color="#9aa1aa" roughness={0.3} metalness={1} /></mesh>)}
            {[-1, 1].map((sd) => <mesh key={"fs" + sd} position={[sd * S.W * 0.315, -0.005, 0.092]}><boxGeometry args={[0.01, 0.105, 0.02]} /><meshPhysicalMaterial color="#9aa1aa" roughness={0.3} metalness={1} /></mesh>)}
          </group>
          </>
        ) : null}
        {/* side stripes: only on the doors, strictly between the front and rear wheel arches (never over arches or tyres) */}
        {spoiler ? [0, 1, 2].flatMap((i) => [-1, 1].map((sd) => { const gap = S.r + 0.16, len = Math.max(0.4, S.wb - 2 * gap); return <mesh key={"s" + i + sd} position={[0, 0.56 - i * 0.045, sd * (S.W / 2) * 0.995]}><boxGeometry args={[len, 0.032, 0.012]} /><Cel c={["#f2c14e", "#e0702a", "#c0392b"][i]} k="gloss" /></mesh>; })) : null}
        {tank ? <group position={[1.3, 0.95, 0.45]}><Cyl r={0.16} h={0.36} color="#7fc8ff" rough={0.15} /><mesh scale={0.22} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color="#7fc8ff" transparent opacity={0.35} toneMapped={false} /></mesh></group> : null}
        {/* rear model badge: small, high on the boot lid, well clear of the number plate */}
        {badge ? <ChromeBadge text={badge} pos={[xR - 0.012, 0.66, 0.3]} rotY={-Math.PI / 2} h={0.05} /> : null}
      </Car>
    </group>
  );
};
export const Hatch: React.FC<{ pos?: V3; rotY?: number; color?: string; badge?: string; s?: number }> = (p) => <OldCar {...p} model="hatch" color={p.color ?? "#3f6fae"} />;

// 1977 turbo F1: kit v2 F1 + the "yellow teapot" smoke
export const F1Car: React.FC<{ pos?: V3; rotY?: number; color?: string; smoke?: N; s?: number }> = ({ pos = [0, 0, 0], rotY = 0, color = "#f2c230", smoke = 0, s = 1 }) => {
  const t = useT();
  const k = clamp(num(smoke, t));
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <F1 color={color} />
      {k > 0.02 ? Array.from({ length: 14 }).map((_, i) => {
        const u = (t * 0.7 + i / 14) % 1;
        return <mesh key={i} position={[-2.4 - u * 3.6, 0.7 + u * 2.0, (hash(i) - 0.5) * 0.9]} scale={(0.3 + u * 1.3) * k} layers={LAYER_FX}><sphereGeometry args={[1, 14, 10]} /><Cel c={u < 0.3 ? "#9a9ca6" : "#e6e8ee"} steps={1} opacity={0.85 * (1 - u)} /></mesh>;
      }) : null}
    </group>
  );
};

// WWII aircraft: kit v2 Aircraft (turbo glow built in) + the x-ray ducts of the fighter (air in blue, exhaust in orange)
export const Plane: React.FC<{ pos?: V3; rot?: V3; s?: number; kind?: "bomber" | "fighter" | "biplane"; color?: string; turbo?: N; xray?: boolean }> = ({
  pos = [0, 0, 0], rot = [0, 0, 0], s = 1, kind = "bomber", color, turbo = 0, xray = false,
}) => {
  const t = useT();
  const g = clamp(num(turbo, t));
  const col = color ?? (kind === "fighter" ? "#7d8a62" : kind === "biplane" ? "#c9b48a" : "#b9c0c8");
  return (
    <group position={pos} rotation={rot} scale={s}>
      <Aircraft kind={kind} color={col} accent={kind === "fighter" ? "#c0392b" : "#2f4e8a"} turbo={turbo} />
      {xray ? [-0.18, 0.18].map((z) => <mesh key={z} position={[0.5, -0.3, z]} rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}><cylinderGeometry args={[0.07, 0.07, 3.8, 8]} /><meshBasicMaterial color={z < 0 ? AIR : GAS} toneMapped={false} transparent opacity={0.3 + 0.7 * g} /></mesh>) : null}
    </group>
  );
};

// the 1926 liner: kit v2 Ship
export const Liner: React.FC<{ pos?: V3; s?: number; smoke?: N }> = ({ pos = [0, 0, 0], s = 1, smoke = 1 }) => <Ship pos={pos} s={s} smoke={smoke} />;

// ---------- the shaft in its bearing, floating on an oil film (close-up) ----------
export const Bearing: React.FC<{ pos?: V3; s?: number; heat?: N; oil?: N; burnt?: N }> = ({ pos = [0, 2, 0], s = 1, heat = 0.4, oil = 1, burnt = 0 }) => {
  const t = useT();
  const h = clamp(num(heat, t)), o = clamp(num(oil, t)), b = clamp(num(burnt, t));
  // comic cut-away: axis = X, the housing is cut in half (back half only, red section faces on the cut) so the camera
  // at +Z sees the shaft spinning on an amber oil film. Burnt oil turns the film dark brown and the shaft glows.
  const oilC = mix("#f2a21a", "#3a2414", b);
  const half = (r: number, len: number) => <cylinderGeometry args={[r, r, len, 48, 1, true, Math.PI / 2, Math.PI]} />;
  return (
    <group position={pos} scale={s}>
      {/* stand */}
      <CBox s={[0.5, pos[1] - 1.5, 0.9]} p={[0, -(pos[1] - 1.5) / 2 - 1.5, -0.3]} c="#3a4250" />
      <CBox s={[2.2, 0.16, 1.6]} p={[0, -pos[1] + 0.08, -0.3]} c="#3a4250" />
      {/* housing: outer cast shell + inner bearing sleeve + red section faces */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>{half(1.55, 2.6)}<Cel c="#6b7280" side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>{half(1.3, 2.62)}<Cel c="#c8a46a" side={THREE.DoubleSide} /></mesh>
      {[-1, 1].map((sd) => <CBox key={sd} s={[2.62, 0.25, 0.02]} p={[0, sd * 1.425, 0.001]} c="#d0453a" />)}
      {[-1.31, 1.31].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}><ringGeometry args={[1.3, 1.55, 48, 1, -Math.PI / 2, Math.PI]} /><Cel c="#d0453a" side={THREE.DoubleSide} /></mesh>)}
      {/* the oil film (back half, so the shaft stays visible) */}
      <mesh rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}>{half(1.08, 2.5)}<meshBasicMaterial color={oilC} transparent opacity={0.85 * o} side={THREE.DoubleSide} toneMapped={false} /></mesh>
      {/* shaft: bright steel with dark marks so the spin reads; glows when the oil is gone */}
      <group rotation={[t * 30, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow layers={LAYER_INK}><cylinderGeometry args={[0.85, 0.85, 4.2, 40]} /><Cel c="#aeb6c2" k="metal" rough={0.32} emissive={HOT} ei={Math.max(0, h - 0.6) * 1.2 + b * 0.5} /></mesh>
        {[0, 1, 2].map((k2) => <mesh key={k2} rotation={[(k2 / 3) * Math.PI * 2, 0, 0]} position={[0, 0, 0]}><boxGeometry args={[4.22, 0.12, 1.72]} /><Cel c="#9aa2ae" /></mesh>)}
      </group>
      {/* oil droplets carried round by the shaft */}
      {Array.from({ length: 14 }).map((_, i) => { const a = t * 3 + i * 0.45; return (
        <mesh key={i} position={[-1.1 + (i % 5) * 0.55, Math.sin(a) * 0.98, -Math.abs(Math.cos(a)) * 0.98]} scale={0.07} layers={LAYER_FX}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color={mix("#ffd36a", "#3a2a1e", b)} toneMapped={false} transparent opacity={o} /></mesh>); })}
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
