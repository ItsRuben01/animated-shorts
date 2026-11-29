// ep7 long (16:9) — extra pieces for the long pickle video. Reuses the ep7 factory kit (classic characters, same look).
// In-world labels: numbers, units and symbols only.
import React from "react";
import { Box, Cyl, Fire } from "../engine/kit";
import { painted } from "../engine/tex";
import type { V3 } from "../engine/Stage";
import { LAYER_FX, LAYER_INK } from "../engine/Stage";
import { useT } from "../ep6/sets";
import { ramp, ease } from "./world";

type N = number | ((t: number) => number);
const num = (v: N, t: number) => (typeof v === "function" ? v(t) : v);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- salt: a heap of white cubic crystals ----------
export const Salt: React.FC<{ pos?: V3; n?: number; s?: number }> = ({ pos = [0, 0, 0], n = 40, s = 1 }) => (
  <group position={pos} scale={s}>
    {Array.from({ length: n }).map((_, i) => {
      const r = Math.sqrt(hash(i)) * 0.9, a = hash(i + 5) * Math.PI * 2;
      const y = (1 - r / 0.9) * 0.55 + hash(i + 9) * 0.08;
      return <Box key={i} size={[0.14, 0.14, 0.14]} pos={[Math.cos(a) * r, y, Math.sin(a) * r * 0.7]} rot={[hash(i + 1) * 3, hash(i + 2) * 3, 0]} color="#f6f8fb" rough={0.25} bevel={false} />;
    })}
  </group>
);

// ---------- water drops leaving the cucumber towards the brine (osmosis) ----------
export const Drops: React.FC<{ from?: V3; to?: V3; n?: number; on?: N }> = ({ from = [0, 0, 0], to = [2, 0, 0], n = 10, on = 1 }) => {
  const t = useT();
  const k = clamp(num(on, t));
  if (k <= 0) return null;
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const u = (t * 0.45 + i / n) % 1;
        const p: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + Math.sin(u * Math.PI) * 0.4 + (hash(i) - 0.5) * 0.6, from[2] + (hash(i + 3) - 0.5) * 0.4];
        return (
          <mesh key={i} position={p} scale={[0.09, 0.12, 0.09]} layers={LAYER_FX}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshPhysicalMaterial color="#8fd0ff" roughness={0.1} clearcoat={1} transparent opacity={0.85 * k} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- microbes: bad (red/purple, spiky) or good lactic bacteria (green capsules) ----------
export const Microbe: React.FC<{ pos: V3; kind?: "bad" | "lactic" | "botulism"; s?: number; fade?: number; seed?: number }> = ({ pos, kind = "bad", s = 1, fade = 0, seed = 0 }) => {
  const t = useT();
  const wob = Math.sin(t * 3 + seed) * 0.08;
  const col = kind === "lactic" ? "#5fbf5a" : kind === "botulism" ? "#8a4fd0" : "#d0504a";
  const o = 1 - clamp(fade);
  if (o <= 0.02) return null;
  return (
    <group position={[pos[0], pos[1] + wob, pos[2]]} rotation={[0, 0, t * 0.6 + seed]} scale={s * (0.6 + 0.4 * o)}>
      {kind === "lactic" ? (
        <mesh layers={LAYER_INK} castShadow>
          <capsuleGeometry args={[0.12, 0.38, 6, 12]} />
          <meshPhysicalMaterial color={col} roughness={0.4} clearcoat={0.5} transparent opacity={o} />
        </mesh>
      ) : (
        <group>
          <mesh layers={LAYER_INK} castShadow>
            <sphereGeometry args={[0.22, 18, 14]} />
            <meshPhysicalMaterial color={col} roughness={0.5} transparent opacity={o} />
          </mesh>
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0]} rotation={[0, 0, a - Math.PI / 2]}>
                <coneGeometry args={[0.04, 0.12, 6]} />
                <meshStandardMaterial color={col} transparent opacity={o} />
              </mesh>
            );
          })}
          <mesh position={[-0.07, 0.05, 0.19]}><sphereGeometry args={[0.04, 8, 6]} /><meshBasicMaterial color="#ffffff" transparent opacity={o} /></mesh>
          <mesh position={[0.07, 0.05, 0.19]}><sphereGeometry args={[0.04, 8, 6]} /><meshBasicMaterial color="#ffffff" transparent opacity={o} /></mesh>
        </group>
      )}
    </group>
  );
};

// a swarm of microbes in a box region
export const Swarm: React.FC<{ pos?: V3; kind?: "bad" | "lactic" | "botulism"; n?: number; w?: number; h?: number; fade?: N; s?: number }> = ({
  pos = [0, 0, 0], kind = "bad", n = 10, w = 3, h = 2, fade = 0, s = 1,
}) => {
  const t = useT();
  const f = clamp(num(fade, t));
  return (
    <group position={pos}>
      {Array.from({ length: n }).map((_, i) => (
        <Microbe key={i} kind={kind} seed={i} s={s} fade={clamp(f * 1.4 - (i / n) * 0.4)}
          pos={[(hash(i) - 0.5) * w + Math.sin(t * 0.7 + i) * 0.15, (hash(i + 11) - 0.5) * h + Math.cos(t * 0.6 + i) * 0.12, (hash(i + 23) - 0.5) * 0.8]} />
      ))}
    </group>
  );
};

// sugar cubes eaten by lactic bacteria, turning into yellow acid drops
export const Sugar: React.FC<{ pos?: V3; eaten?: N }> = ({ pos = [0, 0, 0], eaten = 0 }) => {
  const t = useT();
  const e = clamp(num(eaten, t));
  return (
    <group position={pos}>
      {Array.from({ length: 6 }).map((_, i) => {
        const k = clamp(e * 1.5 - i * 0.1);
        const p: V3 = [(i % 3 - 1) * 0.5, Math.floor(i / 3) * 0.32, 0];
        return (
          <group key={i}>
            {k < 1 ? <Box size={[0.28 * (1 - k) + 0.01, 0.28 * (1 - k) + 0.01, 0.28 * (1 - k) + 0.01]} pos={p} color="#fbf8f0" rough={0.6} bevel={false} /> : null}
            {k > 0.2 ? (
              <mesh position={[p[0], p[1] + 0.3 + k * 0.5, p[2] + 0.3]} scale={[0.08, 0.11, 0.08]} layers={LAYER_FX}>
                <sphereGeometry args={[1, 12, 10]} />
                <meshStandardMaterial color="#f2d23a" emissive="#f2d23a" emissiveIntensity={0.5} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

// a yogurt cup and a sauerkraut jar (same lactic family)
export const Yogurt: React.FC<{ pos?: V3 }> = ({ pos = [0, 0, 0] }) => (
  <group position={pos}>
    <Cyl r={0.35} r2={0.28} h={0.6} pos={[0, 0.3, 0]} color="#f4f4f0" rough={0.4} ink />
    <Cyl r={0.36} h={0.03} pos={[0, 0.61, 0]} color="#4f8ad0" rough={0.4} />
  </group>
);
export const Kraut: React.FC<{ pos?: V3 }> = ({ pos = [0, 0, 0] }) => (
  <group position={pos}>
    <Cyl r={0.4} h={0.9} pos={[0, 0.45, 0]} color="#e8efe0" rough={0.15} ink />
    <Cyl r={0.36} h={0.7} pos={[0, 0.38, 0]} color="#e2d68a" rough={0.7} />
    <Cyl r={0.42} h={0.12} pos={[0, 0.96, 0]} color="#c0392b" rough={0.4} />
  </group>
);

// ---------- enzyme "scissors" munching a pickle (softening) ----------
export const Enzyme: React.FC<{ pos: V3; seed?: number; on?: N }> = ({ pos, seed = 0, on = 1 }) => {
  const t = useT();
  const k = clamp(num(on, t));
  if (k <= 0) return null;
  const bite = Math.abs(Math.sin(t * 6 + seed)) * 0.6;
  return (
    <group position={pos} scale={0.4 + 0.6 * k} rotation={[0, 0, seed]}>
      <mesh rotation={[0, 0, bite / 2]} position={[0, 0.03, 0]}><circleGeometry args={[0.22, 20, 0, Math.PI]} /><meshStandardMaterial color="#e08a2a" /></mesh>
      <mesh rotation={[0, 0, -bite / 2 + Math.PI]} position={[0, -0.03, 0]}><circleGeometry args={[0.22, 20, 0, Math.PI]} /><meshStandardMaterial color="#c86a1a" /></mesh>
    </group>
  );
};

// ---------- Mesopotamia: sand, mud-brick wall, palms, clay jars, warm sun ----------
export const Mesopotamia: React.FC = () => {
  const t = useT();
  return (
    <group>
      <Box size={[80, 0.4, 80]} pos={[0, -0.2, 0]} map={painted("#d9b878", [12, 12])} rough={0.95} bevel={false} />
      <Box size={[80, 30, 0.4]} pos={[0, 15, -30]} color="#f2c48a" rough={1} bevel={false} shadow={false} />
      <Box size={[80, 5, 0.4]} pos={[0, 2, -29.6]} color="#f6dcb0" rough={1} bevel={false} shadow={false} />
      <Box size={[14, 3.2, 1.2]} pos={[-1, 1.6, -7]} map={painted("#c89a62", [6, 2])} rough={0.95} />
      {Array.from({ length: 7 }).map((_, i) => <Box key={i} size={[1.0, 0.7, 1.25]} pos={[-7 + i * 2, 3.45, -7]} color="#c08a52" rough={0.95} />)}
      {[[-8, -10], [7, -12], [11, -9], [-12, -14]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cyl r={0.22} h={5.5} pos={[0, 2.75, 0]} rot={[0, 0, 0.06]} color="#8a6a42" rough={0.9} />
          {Array.from({ length: 7 }).map((_, k) => (
            <mesh key={k} position={[0, 5.5, 0]} rotation={[0, (k / 7) * Math.PI * 2 + Math.sin(t + i) * 0.05, -1.0]}>
              <coneGeometry args={[0.35, 2.6, 4]} />
              <meshStandardMaterial color="#4f8a3a" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[8, 12, -28]} layers={LAYER_FX}><circleGeometry args={[2.2, 40]} /><meshBasicMaterial color="#fff2c0" toneMapped={false} /></mesh>
    </group>
  );
};

export const ClayJar: React.FC<{ pos?: V3; s?: number }> = ({ pos = [0, 0, 0], s = 1 }) => (
  <group position={pos} scale={s}>
    <mesh position={[0, 0.7, 0]} castShadow layers={LAYER_INK} scale={[1, 1.2, 1]}>
      <sphereGeometry args={[0.6, 24, 18]} />
      <meshStandardMaterial color="#b8683a" roughness={0.85} />
    </mesh>
    <Cyl r={0.3} r2={0.36} h={0.35} pos={[0, 1.55, 0]} color="#a85a30" rough={0.85} />
    <Box size={[0.9, 0.06, 0.06]} pos={[0, 0.9, 0.55]} color="#e8c890" rough={0.9} bevel={false} />
  </group>
);

// a wooden barrel (pickles on ships)
export const Barrel: React.FC<{ pos?: V3; s?: number }> = ({ pos = [0, 0, 0], s = 1 }) => (
  <group position={pos} scale={s}>
    <mesh position={[0, 0.6, 0]} castShadow layers={LAYER_INK} scale={[1, 1.25, 1]}>
      <sphereGeometry args={[0.5, 20, 14]} />
      <meshStandardMaterial color="#9a6a3a" roughness={0.85} />
    </mesh>
    {[0.25, 0.95].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.46, 0.03, 6, 24]} /><meshStandardMaterial color="#4a4a52" /></mesh>)}
  </group>
);

// a vinegar bottle
export const Bottle: React.FC<{ pos?: V3; s?: number }> = ({ pos = [0, 0, 0], s = 1 }) => (
  <group position={pos} scale={s}>
    <Cyl r={0.28} h={1.0} pos={[0, 0.5, 0]} color="#e8e0b8" rough={0.1} ink />
    <Cyl r={0.12} r2={0.28} h={0.3} pos={[0, 1.15, 0]} color="#e8e0b8" rough={0.1} />
    <Cyl r={0.08} h={0.25} pos={[0, 1.42, 0]} color="#c0392b" rough={0.4} />
    <Box size={[0.4, 0.35, 0.02]} pos={[0, 0.5, 0.28]} color="#f4f1ea" rough={0.5} bevel={false} />
  </group>
);

// a flame on a small burner (heat)
export const Heat: React.FC<{ pos?: V3; s?: number }> = ({ pos = [0, 0, 0], s = 1 }) => (
  <group position={pos} scale={s}>
    <Cyl r={0.35} h={0.2} pos={[0, 0.1, 0]} color="#3a3f46" rough={0.4} ink />
    <Fire pos={[0, 0.2, 0]} scale={1.1} light={6} />
  </group>
);

// a shield (protection) glowing green
export const Shield: React.FC<{ pos?: V3; on?: N; s?: number }> = ({ pos = [0, 0, 0], on = 1, s = 1 }) => {
  const t = useT();
  const k = ease(clamp(num(on, t)));
  return (
    <group position={pos} scale={(0.01 + 0.99 * k) * s}>
      <mesh layers={LAYER_FX}>
        <circleGeometry args={[0.8, 6]} />
        <meshBasicMaterial color="#3fae5a" transparent opacity={0.85} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.01]} layers={LAYER_FX}>
        <ringGeometry args={[0.66, 0.8, 6]} />
        <meshBasicMaterial color="#dff8e0" toneMapped={false} />
      </mesh>
    </group>
  );
};

// a fridge (white box with a handle); door opens with `open`
export const Fridge: React.FC<{ pos?: V3; open?: N }> = ({ pos = [0, 0, 0], open = 0 }) => {
  const t = useT();
  const o = clamp(num(open, t));
  return (
    <group position={pos}>
      <Box size={[1.6, 3.4, 1.4]} pos={[0, 1.7, 0]} color="#eef2f6" rough={0.35} ink />
      <group position={[0.8, 0, 0.72]} rotation={[0, -o * 1.6, 0]}>
        <Box size={[1.6, 3.3, 0.1]} pos={[-0.8, 1.7, 0]} color="#f6f8fa" rough={0.3} />
        <Box size={[0.06, 0.8, 0.08]} pos={[-1.45, 2.0, 0.08]} color="#9aa3ad" rough={0.3} />
      </group>
      {o > 0.1 ? <pointLight position={[0, 2.2, 1.2]} color="#f0f8ff" intensity={8 * o} distance={5} decay={1.6} /> : null}
    </group>
  );
};

// a cup of pickle juice (green-yellow)
export const Juice: React.FC<{ pos?: V3; s?: number }> = ({ pos = [0, 0, 0], s = 1 }) => (
  <group position={pos} scale={s}>
    <Cyl r={0.28} r2={0.22} h={0.6} pos={[0, 0.3, 0]} color="#e8f4ff" rough={0.05} ink />
    <Cyl r={0.25} r2={0.21} h={0.45} pos={[0, 0.25, 0]} color="#c8d860" rough={0.2} />
  </group>
);

// a little desk lab with two tanks side by side (CaCl2 vs NaCl research)
export const LabTanks: React.FC<{ pos?: V3 }> = ({ pos = [0, 0, 0] }) => (
  <group position={pos}>
    <Box size={[4.4, 0.9, 1.6]} pos={[0, 0.45, 0]} color="#e3e8ee" rough={0.35} ink />
    {[-1.1, 1.1].map((x, i) => (
      <group key={x} position={[x, 0.9, 0]}>
        <Cyl r={0.6} h={1.5} pos={[0, 0.75, 0]} color="#dff0ff" rough={0.05} />
        <Cyl r={0.55} h={1.2} pos={[0, 0.62, 0]} color={i ? "#cfe6ff" : "#e6f2d8"} rough={0.2} />
      </group>
    ))}
  </group>
);

export { hash, ramp, ease };
