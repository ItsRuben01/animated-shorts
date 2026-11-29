// Pilot 1 — extra parts: bimetal cut-out, grille fluff, kettle, toothbrush, bathroom set.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LAYER_INK, V3 } from "../engine/Stage";

const M: React.FC<{ color: string; rough?: number; metal?: number; emissive?: string; ei?: number; side?: THREE.Side }> = ({ color, rough = 0.4, metal = 0, emissive, ei = 0, side }) => (
  <meshPhysicalMaterial color={color} roughness={rough} metalness={metal} clearcoat={0.5} clearcoatRoughness={0.3}
    emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? ei : 0} side={side ?? THREE.FrontSide} />
);

// ---------- bimetal safety cut-out ----------
// A strip of two metals (copper on top, steel under) fixed at the left. Heat bends it up (bend 0→1);
// past 0.5 its silver contact lifts off the fixed one and the circuit opens (spark at the moment it opens).
export const Bimetal: React.FC<{ bend: number; spark?: number }> = ({ bend, spark }) => {
  const segs = 10, L = 1.6;
  const curve = bend * 0.55; // total bend angle (rad)
  const pts: { x: number; y: number; a: number }[] = [];
  let x = 0, y = 0, a = 0;
  for (let i = 0; i < segs; i++) {
    pts.push({ x, y, a });
    const step = L / segs;
    x += Math.cos(a) * step; y += Math.sin(a) * step;
    a += curve / segs;
  }
  const tip = { x, y };
  const gap = Math.max(0, tip.y - 0.0);
  const open = bend >= 0.5;
  const sp = spark ?? (bend > 0.48 && bend < 0.62 ? 1 - Math.abs(bend - 0.55) / 0.07 : 0);
  const seg = L / segs + 0.01;
  return (
    <group>
      {/* base block + screw */}
      <mesh position={[-0.12, -0.02, 0]} layers={LAYER_INK}><boxGeometry args={[0.3, 0.34, 0.36]} /><M color="#6a5fa0" /></mesh>
      <mesh position={[-0.12, 0.17, 0]}><cylinderGeometry args={[0.07, 0.07, 0.05, 20]} /><M color="#d8dbe6" metal={0.8} rough={0.25} /></mesh>
      {pts.map((p, i) => (
        <group key={i} position={[p.x, p.y, 0]} rotation={[0, 0, p.a]}>
          <mesh position={[seg / 2, 0.025, 0]} layers={LAYER_INK}><boxGeometry args={[seg, 0.05, 0.26]} /><M color="#ff9a3c" metal={0.25} rough={0.3} /></mesh>
          <mesh position={[seg / 2, -0.025, 0]} layers={LAYER_INK}><boxGeometry args={[seg, 0.05, 0.26]} /><M color="#dfe6f2" metal={0.25} rough={0.3} /></mesh>
        </group>
      ))}
      {/* moving contact under the tip */}
      <mesh position={[tip.x - 0.08, tip.y - 0.08, 0]}><sphereGeometry args={[0.07, 20, 12]} /><M color="#ffffff" metal={0.3} rough={0.15} /></mesh>
      {/* fixed contact + its post */}
      <mesh position={[L - 0.08, -0.2, 0]}><sphereGeometry args={[0.07, 20, 12]} /><M color="#ffffff" metal={0.3} rough={0.15} /></mesh>
      <mesh position={[L - 0.08, -0.45, 0]} layers={LAYER_INK}><boxGeometry args={[0.12, 0.4, 0.2]} /><M color="#6a5fa0" /></mesh>
      {/* wires */}
      <mesh position={[-0.3, -0.1, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.4, 8]} /><M color="#e23a3a" /></mesh>
      <mesh position={[L + 0.1, -0.55, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.3, 8]} /><M color="#e23a3a" /></mesh>
      {/* closed: current glow on the contacts; open: spark */}
      {!open ? <pointLight position={[L - 0.08, -0.14, 0.2]} color="#7ff3ff" intensity={1.2} distance={0.8} /> : null}
      {sp > 0 ? (
        <group position={[L - 0.08, -0.14 + gap * 0.4, 0.05]}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} rotation={[0, 0, (i / 6) * Math.PI * 2 + 0.3]}>
              <boxGeometry args={[0.35 * sp, 0.025, 0.025]} />
              <meshBasicMaterial color="#fff6b0" toneMapped={false} />
            </mesh>
          ))}
          <pointLight color="#fff2a0" intensity={8 * sp} distance={2} />
        </group>
      ) : null}
    </group>
  );
};

// ---------- fluff on the rear grille (local: grille plane at y, facing -Y) ----------
export const Lint: React.FC<{ amount: number; y: number }> = ({ amount, y }) => {
  const blobs = useMemo(() => {
    const out: { x: number; z: number; r: number; k: number }[] = [];
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.38;
      out.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, r: 0.05 + rnd() * 0.07, k: rnd() });
    }
    return out;
  }, []);
  return (
    <group position={[0, y, 0]}>
      {blobs.filter((b) => b.k < amount).map((b, i) => (
        <mesh key={i} position={[b.x, -b.r * 0.3, b.z]} scale={[1, 0.45, 1]}>
          <dodecahedronGeometry args={[b.r, 1]} />
          <M color={i % 3 ? "#cfc8d8" : "#a9a1b8"} rough={1} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- kettle ----------
export const Kettle: React.FC<{ pos?: V3; s?: number; rotY?: number; steam?: number; t?: number }> = ({ pos = [0, 0, 0], s = 1, rotY = 0, steam = 0, t = 0 }) => (
  <group position={pos} scale={s} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.06, 0]} layers={LAYER_INK}><cylinderGeometry args={[0.52, 0.52, 0.12, 40]} /><M color="#2a2140" /></mesh>
    <mesh position={[0, 0.62, 0]} layers={LAYER_INK}><cylinderGeometry args={[0.36, 0.48, 1.0, 40]} /><M color="#f2f4fa" rough={0.25} /></mesh>
    <mesh position={[0, 1.16, 0]} layers={LAYER_INK}><cylinderGeometry args={[0.22, 0.36, 0.12, 40]} /><M color="#2a2140" /></mesh>
    <mesh position={[0, 1.26, 0]}><sphereGeometry args={[0.07, 16, 10]} /><M color="#ffd23f" /></mesh>
    {/* handle */}
    <mesh position={[-0.5, 0.68, 0]} rotation={[0, 0, Math.PI / 2]} layers={LAYER_INK}><torusGeometry args={[0.32, 0.07, 12, 32, Math.PI]} /><M color="#2a2140" /></mesh>
    {/* spout */}
    <mesh position={[0.5, 0.85, 0]} rotation={[0, 0, -0.9]} layers={LAYER_INK}><cylinderGeometry args={[0.06, 0.13, 0.42, 20]} /><M color="#f2f4fa" rough={0.25} /></mesh>
    {/* water window */}
    <mesh position={[0.2, 0.6, 0.39]} rotation={[0, 0.45, 0]}><boxGeometry args={[0.12, 0.6, 0.02]} /><M color="#5ac8ff" emissive="#5ac8ff" ei={0.4} /></mesh>
    {steam > 0 ? [0, 1, 2].map((i) => {
      const u = (t * 0.7 + i / 3) % 1;
      return (
        <mesh key={i} position={[0.68 + u * 0.3, 1.1 + u * 0.8, 0]} scale={0.12 + u * 0.25}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={steam * 0.55 * (1 - u)} depthWrite={false} />
        </mesh>
      );
    }) : null}
  </group>
);

// ---------- toothbrush ----------
export const Toothbrush: React.FC<{ pos?: V3; rot?: V3; s?: number }> = ({ pos = [0, 0, 0], rot = [0, 0, 0], s = 1 }) => {
  const handle = useMemo(() => new RoundedBoxGeometry(1.5, 0.12, 0.16, 3, 0.05), []);
  return (
    <group position={pos} rotation={rot} scale={s}>
      <mesh geometry={handle} position={[0.75, 0, 0]} layers={LAYER_INK}><M color="#3fe6d6" rough={0.3} /></mesh>
      <mesh position={[-0.1, 0, 0]} layers={LAYER_INK}><boxGeometry args={[0.36, 0.08, 0.16]} /><M color="#3fe6d6" rough={0.3} /></mesh>
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[-0.25 + (i % 6) * 0.06, -0.12, -0.05 + Math.floor(i / 6) * 0.05]}>
          <cylinderGeometry args={[0.018, 0.018, 0.17, 6]} />
          <M color={i % 2 ? "#ffffff" : "#ff7aa0"} rough={0.6} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- bathroom: tiled wall, mirror, shelf, floor ----------
const tiles = (() => {
  let cache: THREE.Texture | null = null;
  return () => {
    if (cache) return cache;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = "#1c7f93"; g.fillRect(0, 0, 512, 512);
    const n = 4, w = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? "#36c3cf" : "#2fb3c4";
      g.fillRect(i * w + 5, j * w + 5, w - 10, w - 10);
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.fillRect(i * w + 10, j * w + 10, w * 0.35, 6);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 4);
    t.colorSpace = THREE.SRGBColorSpace;
    cache = t;
    return t;
  };
})();

export const Bathroom: React.FC = () => {
  const tex = useMemo(() => tiles(), []);
  return (
    <group>
      <mesh position={[0, 3, -3]} receiveShadow>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial map={tex} roughness={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.6, 0]} receiveShadow>
        <planeGeometry args={[18, 14]} />
        <meshStandardMaterial color="#f4ead8" roughness={0.8} />
      </mesh>
      {/* mirror */}
      <mesh position={[1.3, 2.0, -2.95]} layers={LAYER_INK}><boxGeometry args={[2.6, 3.0, 0.1]} /><M color="#ffd23f" /></mesh>
      <mesh position={[1.3, 2.0, -2.88]}><planeGeometry args={[2.35, 2.75]} /><meshStandardMaterial color="#bfeaf5" roughness={0.05} metalness={0.4} /></mesh>
      <mesh position={[1.55, 2.6, -2.86]} rotation={[0, 0, 0.6]}><planeGeometry args={[0.18, 1.6]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.5} /></mesh>
      {/* shelf with a cup */}
      <mesh position={[1.3, 0.3, -2.75]} layers={LAYER_INK}><boxGeometry args={[2.4, 0.12, 0.5]} /><M color="#ffffff" /></mesh>
      <mesh position={[0.6, 0.62, -2.72]} layers={LAYER_INK}><cylinderGeometry args={[0.16, 0.13, 0.5, 20]} /><M color="#ff4d6d" /></mesh>
    </group>
  );
};
