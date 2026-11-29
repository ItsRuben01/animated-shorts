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
// Ceramic base with two screw terminals; a strip of two metals (copper on top, steel under) riveted at the left.
// Heat bends it up (bend 0→1); past 0.5 its silver contact lifts off the fixed one and the circuit opens (spark).
const Nut: React.FC<{ pos: V3 }> = ({ pos }) => (
  <group position={pos}>
    <mesh><cylinderGeometry args={[0.07, 0.07, 0.05, 6]} /><M color="#d4a84a" metal={0.85} rough={0.3} /></mesh>
    <mesh position={[0, 0.04, 0]}><cylinderGeometry args={[0.045, 0.05, 0.04, 20]} /><M color="#e8c060" metal={0.85} rough={0.25} /></mesh>
    <mesh position={[0, 0.061, 0]}><boxGeometry args={[0.07, 0.006, 0.012]} /><M color="#5a4320" /></mesh>
  </group>
);
const WireTo: React.FC<{ from: V3; to: V3; color: string }> = ({ from, to, color }) => {
  const geo = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.25, 0.1));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 40, 0.028, 10, false);
  }, [from.join(), to.join()]);
  return <mesh geometry={geo}><M color={color} rough={0.5} /></mesh>;
};
export const Bimetal: React.FC<{ bend: number; spark?: number }> = ({ bend, spark }) => {
  const segs = 14, L = 1.6;
  const curve = bend * 0.55;
  const pts: { x: number; y: number; a: number }[] = [];
  let x = 0, y = 0, a = 0;
  for (let i = 0; i < segs; i++) {
    pts.push({ x, y, a });
    const step = L / segs;
    x += Math.cos(a) * step; y += Math.sin(a) * step;
    a += curve / segs;
  }
  const tip = { x, y, a };
  const open = bend >= 0.5;
  const sp = spark ?? (bend > 0.48 && bend < 0.62 ? 1 - Math.abs(bend - 0.55) / 0.07 : 0);
  const seg = L / segs + 0.008;
  const base = useMemo(() => new RoundedBoxGeometry(2.3, 0.18, 0.6, 3, 0.05), []);
  const block = useMemo(() => new RoundedBoxGeometry(0.34, 0.48, 0.42, 3, 0.04), []);
  return (
    <group>
      {/* ceramic base plate */}
      <mesh geometry={base} position={[0.75, -0.62, 0]} layers={LAYER_INK}><M color="#f2efe6" rough={0.55} /></mesh>
      <Nut pos={[-0.25, -0.5, 0.15]} />
      <Nut pos={[1.75, -0.5, 0.15]} />
      <WireTo from={[-0.25, -0.45, 0.15]} to={[-0.75, -0.9, 0.3]} color="#e23a3a" />
      <WireTo from={[1.75, -0.45, 0.15]} to={[2.2, -0.9, 0.3]} color="#3a6ae2" />
      {/* riveted mounting block */}
      <mesh geometry={block} position={[-0.1, -0.29, 0]} layers={LAYER_INK}><M color="#f2efe6" rough={0.55} /></mesh>
      <mesh position={[0.05, 0.03, 0]}><sphereGeometry args={[0.06, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color="#e8edf5" metal={0.9} rough={0.2} /></mesh>
      {/* the two-metal strip, with its layer edge */}
      {pts.map((p, i) => (
        <group key={i} position={[p.x, p.y, 0]} rotation={[0, 0, p.a]}>
          <mesh position={[seg / 2, 0.022, 0]} layers={LAYER_INK}><boxGeometry args={[seg, 0.044, 0.26]} /><M color="#ff9a3c" metal={0.55} rough={0.3} /></mesh>
          <mesh position={[seg / 2, -0.022, 0]} layers={LAYER_INK}><boxGeometry args={[seg, 0.044, 0.26]} /><M color="#dfe6f2" metal={0.55} rough={0.3} /></mesh>
          <mesh position={[seg / 2, 0, 0.131]}><boxGeometry args={[seg, 0.006, 0.002]} /><M color="#5a3a20" /></mesh>
        </group>
      ))}
      {/* silver rivet contact under the tip */}
      <group position={[tip.x - 0.08, tip.y - 0.045, 0]} rotation={[0, 0, tip.a]}>
        <mesh position={[0, -0.02, 0]}><cylinderGeometry args={[0.06, 0.06, 0.03, 24]} /><M color="#ffffff" metal={0.9} rough={0.12} /></mesh>
        <mesh position={[0, -0.035, 0]} rotation={[Math.PI, 0, 0]}><sphereGeometry args={[0.055, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color="#ffffff" metal={0.9} rough={0.12} /></mesh>
      </group>
      {/* fixed contact on an L-shaped brass arm */}
      <mesh position={[L - 0.08, -0.17, 0]}><sphereGeometry args={[0.055, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color="#ffffff" metal={0.9} rough={0.12} /></mesh>
      <mesh position={[L - 0.08, -0.19, 0]}><boxGeometry args={[0.22, 0.04, 0.2]} /><M color="#d4a84a" metal={0.85} rough={0.3} /></mesh>
      <mesh position={[L + 0.01, -0.38, 0]}><boxGeometry args={[0.04, 0.4, 0.2]} /><M color="#d4a84a" metal={0.85} rough={0.3} /></mesh>
      {!open ? <pointLight position={[L - 0.08, -0.12, 0.2]} color="#7ff3ff" intensity={1.2} distance={0.8} /> : null}
      {sp > 0 ? (
        <group position={[L - 0.08, -0.1 + Math.max(0, tip.y) * 0.4, 0.05]}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <mesh key={i} rotation={[0, 0, (i / 8) * Math.PI * 2 + 0.3]}>
              <boxGeometry args={[(0.25 + (i % 2) * 0.15) * sp, 0.02, 0.02]} />
              <meshBasicMaterial color={i % 2 ? "#fff6b0" : "#9ff6ff"} toneMapped={false} />
            </mesh>
          ))}
          <pointLight color="#fff2a0" intensity={8 * sp} distance={2} />
        </group>
      ) : null}
    </group>
  );
};

// ---------- fluff on the rear grille (local: grille plane at y, facing -Y): clumps + loose fibres + dust ----------
export const Lint: React.FC<{ amount: number; y: number }> = ({ amount, y }) => {
  const { blobs, fibres } = useMemo(() => {
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const blobs: { x: number; z: number; r: number; k: number; c: string }[] = [];
    for (let i = 0; i < 170; i++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.38;
      const cols = ["#d8d2e0", "#bdb5c9", "#a99fb8", "#e6dccf", "#9ab0c8"];
      blobs.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, r: 0.025 + rnd() * 0.04, k: rnd(), c: cols[Math.floor(rnd() * cols.length)] });
    }
    const fibres: { geo: THREE.TubeGeometry; k: number; c: string }[] = [];
    for (let f = 0; f < 90; f++) {
      const pts: THREE.Vector3[] = [];
      let px = (rnd() - 0.5) * 0.7, pz = (rnd() - 0.5) * 0.7, py = 0;
      for (let i = 0; i < 9; i++) { pts.push(new THREE.Vector3(px, py, pz)); px += (rnd() - 0.5) * 0.09; pz += (rnd() - 0.5) * 0.09; py -= rnd() * 0.02; }
      fibres.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0028, 4, false), k: rnd(), c: rnd() < 0.3 ? "#8a7e9a" : rnd() < 0.5 ? "#eee8f2" : "#c4bad2" });
    }
    return { blobs, fibres };
  }, []);
  return (
    <group position={[0, y, 0]}>
      {blobs.filter((b) => b.k < amount).map((b, i) => (
        <mesh key={i} position={[b.x, -b.r * 0.3, b.z]} scale={[1.3, 0.3, 1]} rotation={[0, i, 0]}>
          <icosahedronGeometry args={[b.r, 2]} />
          <M color={b.c} rough={1} />
        </mesh>
      ))}
      {fibres.filter((f) => f.k < amount).map((f, i) => (
        <mesh key={"f" + i} geometry={f.geo}><M color={f.c} rough={1} /></mesh>
      ))}
    </group>
  );
};

// ---------- kettle: steel band, lit switch, water window with marks, hinged lid, 360° base ----------
const windowTex = () => {
  const c = document.createElement("canvas"); c.width = 64; c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, "#bfefff"); grd.addColorStop(0.35, "#bfefff"); grd.addColorStop(0.36, "#3aa8e8"); grd.addColorStop(1, "#1f6fb8");
  g.fillStyle = grd; g.fillRect(0, 0, 64, 256);
  g.fillStyle = "#ffffff"; for (let i = 0; i < 7; i++) g.fillRect(0, 30 + i * 30, i % 2 ? 14 : 26, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const Kettle: React.FC<{ pos?: V3; s?: number; rotY?: number; steam?: number; t?: number }> = ({ pos = [0, 0, 0], s = 1, rotY = 0, steam = 0, t = 0 }) => {
  const win = useMemo(() => windowTex(), []);
  const handle = useMemo(() => {
    const pts = [new THREE.Vector3(-0.42, 1.05, 0), new THREE.Vector3(-0.75, 1.0, 0), new THREE.Vector3(-0.82, 0.6, 0), new THREE.Vector3(-0.7, 0.25, 0), new THREE.Vector3(-0.45, 0.22, 0)];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.075, 14, false);
  }, []);
  return (
    <group position={pos} scale={s} rotation={[0, rotY, 0]}>
      {/* 360° power base + cable */}
      <mesh position={[0, 0.05, 0]} layers={LAYER_INK}><cylinderGeometry args={[0.56, 0.58, 0.1, 48]} /><M color="#2a2140" rough={0.5} /></mesh>
      <mesh position={[0, 0.105, 0]}><cylinderGeometry args={[0.12, 0.12, 0.02, 24]} /><M color="#d4a84a" metal={0.8} rough={0.3} /></mesh>
      {/* body: plastic + brushed steel band */}
      <mesh position={[0, 0.62, 0]} layers={LAYER_INK}><cylinderGeometry args={[0.36, 0.48, 1.0, 48]} /><M color="#f2f4fa" rough={0.25} /></mesh>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.475, 0.49, 0.12, 48]} /><M color="#c3cad6" metal={0.9} rough={0.25} /></mesh>
      <mesh position={[0, 1.12, 0]}><cylinderGeometry args={[0.365, 0.37, 0.06, 48]} /><M color="#c3cad6" metal={0.9} rough={0.25} /></mesh>
      {/* lid with hinge and release button */}
      <mesh position={[0, 1.19, 0]} layers={LAYER_INK}><cylinderGeometry args={[0.24, 0.36, 0.1, 48]} /><M color="#2a2140" rough={0.4} /></mesh>
      <mesh position={[0, 1.27, 0]}><cylinderGeometry args={[0.1, 0.12, 0.06, 32]} /><M color="#2a2140" rough={0.4} /></mesh>
      <mesh position={[-0.4, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.22, 16]} /><M color="#c3cad6" metal={0.9} rough={0.25} /></mesh>
      <mesh position={[-0.55, 1.08, 0]}><boxGeometry args={[0.12, 0.05, 0.12]} /><M color="#ffd23f" /></mesh>
      {/* handle + on/off switch with its orange light */}
      <mesh geometry={handle} layers={LAYER_INK}><M color="#2a2140" rough={0.4} /></mesh>
      <mesh position={[-0.62, 0.22, 0]}><boxGeometry args={[0.14, 0.06, 0.12]} /><M color="#ff8a3d" emissive="#ff6a10" ei={1.6} /></mesh>
      <pointLight position={[-0.62, 0.18, 0.15]} color="#ff8a3d" intensity={0.8} distance={0.8} />
      {/* spout with its filter mesh */}
      <mesh position={[0.46, 0.95, 0]} rotation={[0, 0, -1.0]} layers={LAYER_INK}><cylinderGeometry args={[0.07, 0.15, 0.36, 24]} /><M color="#f2f4fa" rough={0.25} /></mesh>
      <mesh position={[0.6, 1.04, 0]} rotation={[0, 0, -1.0]}><cylinderGeometry args={[0.065, 0.065, 0.01, 20]} /><M color="#8d96a6" metal={0.8} rough={0.5} /></mesh>
      {/* water window with level marks */}
      <mesh position={[0.17, 0.62, 0.395]} rotation={[0.12, 0.42, 0]}><planeGeometry args={[0.14, 0.72]} /><M color="#ffffff" rough={0.1} /></mesh>
      <mesh position={[0.17, 0.62, 0.392]} rotation={[0.12, 0.42, 0]}><planeGeometry args={[0.14, 0.72]} /><meshPhysicalMaterial map={win} roughness={0.08} clearcoat={1} /></mesh>
      {steam > 0 ? [0, 1, 2, 3].map((i) => {
        const u = (t * 0.7 + i / 4) % 1;
        return (
          <mesh key={i} position={[0.68 + u * 0.35, 1.15 + u * 0.85, Math.sin(i * 2 + t) * 0.06]} scale={0.1 + u * 0.28}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={steam * 0.5 * (1 - u)} depthWrite={false} />
          </mesh>
        );
      }) : null}
    </group>
  );
};

// ---------- toothbrush: tapered handle, rubber grip, thumb ridges, angled two-colour tufts ----------
export const Toothbrush: React.FC<{ pos?: V3; rot?: V3; s?: number }> = ({ pos = [0, 0, 0], rot = [0, 0, 0], s = 1 }) => {
  const handle = useMemo(() => new RoundedBoxGeometry(1.2, 0.13, 0.18, 4, 0.06), []);
  const neck = useMemo(() => new RoundedBoxGeometry(0.4, 0.07, 0.1, 3, 0.03), []);
  const head = useMemo(() => new RoundedBoxGeometry(0.4, 0.08, 0.17, 3, 0.035), []);
  const grip = useMemo(() => new RoundedBoxGeometry(0.5, 0.05, 0.12, 3, 0.02), []);
  const tufts = useMemo(() => {
    const out: { x: number; z: number; tilt: number; c: string }[] = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
      out.push({ x: -0.16 + i * 0.04, z: -0.06 + j * 0.04, tilt: (j - 1.5) * 0.12, c: i < 2 || i > 6 ? "#2fb3e6" : j % 3 === 0 ? "#ffffff" : "#ff7aa0" });
    }
    return out;
  }, []);
  return (
    <group position={pos} rotation={rot} scale={s}>
      <mesh geometry={handle} position={[0.95, 0.02, 0]} layers={LAYER_INK}><M color="#3fe6d6" rough={0.3} /></mesh>
      <mesh geometry={grip} position={[0.85, 0.085, 0]}><M color="#ff4d6d" rough={0.85} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0.42 + i * 0.035, 0.065, 0]}><boxGeometry args={[0.012, 0.02, 0.1]} /><M color="#ff4d6d" rough={0.85} /></mesh>
      ))}
      <mesh geometry={neck} position={[0.22, 0.0, 0]} layers={LAYER_INK}><M color="#3fe6d6" rough={0.3} /></mesh>
      <mesh geometry={head} position={[-0.1, 0, 0]} layers={LAYER_INK}><M color="#3fe6d6" rough={0.3} /></mesh>
      {tufts.map((u, i) => (
        <group key={i} position={[u.x, -0.04, u.z]} rotation={[u.tilt, 0, 0]}>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} position={[Math.cos(k * 1.26) * 0.009, -0.085, Math.sin(k * 1.26) * 0.009]}>
              <cylinderGeometry args={[0.0045, 0.0045, 0.17, 5]} /><M color={u.c} rough={0.6} />
            </mesh>
          ))}
        </group>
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
