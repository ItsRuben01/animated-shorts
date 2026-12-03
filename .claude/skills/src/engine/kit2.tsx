// kit v2 — stylized PBR maquette world (Blender/Eevee look since 2026-12; was cel + world ink). No ink on any piece.
// PBR materials with procedural finishes (`k`), a real sky dome, stylised clouds, full environments (road/town, canyon/bridge,
// workshop interior, sea, open sky) and detailed vehicles (cars, F1, aircraft, ship). Characters are untouched.
// Everything is code; no downloaded models/textures. Units ≈ metres; cars ≈ 4.2–4.6 m.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { V3 } from "./Stage";
import { LAYER_FX } from "./Stage";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { SurfKind } from "./surface";
import { plateTex, bricks } from "./tex";

const TAU = Math.PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mixc = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
export const useSec = () => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return f / fps; };
type N = number | ((t: number) => number);
const val = (v: N, t: number) => (typeof v === "function" ? v(t) : v);

// ======================================================================================
// CEL MATERIALS
// ======================================================================================
const rampCache: Record<string, THREE.DataTexture> = {};
export const celRamp = (steps = 3) => {
  const k = String(steps);
  if (!rampCache[k]) {
    const vals = steps === 1 ? [214, 255] : steps === 2 ? [120, 255] : steps === 4 ? [70, 140, 205, 255] : [96, 176, 255];
    const data = new Uint8Array(vals.length * 4);
    vals.forEach((v, i) => data.set([v, v, v, 255], i * 4));
    const t = new THREE.DataTexture(data, vals.length, 1, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    rampCache[k] = t;
  }
  return rampCache[k];
};
// `Cel` is now a stylized PBR material (Blender/Eevee maquette): soft roughness, a thin clearcoat and a procedural
// surface finish (`k`, see engine/surface.ts) — no flat toon bands and no ink. `steps`/`flat` are kept for old calls.
export const Cel: React.FC<{ c: string; steps?: number; emissive?: string; ei?: number; opacity?: number; side?: THREE.Side; flat?: boolean; k?: SurfKind; rough?: number; metal?: number }> = ({ c, emissive, ei = 0, opacity, side, k, rough, metal }) => {
  const m = metal ?? (k === "metal" ? 0.75 : 0);
  return (
    <meshPhysicalMaterial color={c} roughness={rough ?? (k === "metal" ? 0.38 : k === "gloss" ? 0.22 : 0.62)} metalness={m}
      clearcoat={k === "gloss" ? 0.6 : 0.08} clearcoatRoughness={0.35} emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? ei : 0}
      transparent={opacity != null && opacity < 1} opacity={opacity ?? 1} side={side} userData={k ? { surf: k } : undefined} />
  );
};
export const Glow: React.FC<{ c: string; opacity?: number }> = ({ c, opacity = 1 }) => <meshBasicMaterial color={c} toneMapped={false} transparent={opacity < 1} opacity={opacity} />;
// a cel box / cylinder (cast + receive shadows)
// beveled (Blender "bevel modifier") so edges catch the light like a real maquette
const bevelGeo = new Map<string, THREE.BufferGeometry>();
const rbox = (s: V3) => {
  const key = s.join(",");
  if (!bevelGeo.has(key)) {
    const b = Math.min(0.06, s[0] * 0.12, s[1] * 0.12, s[2] * 0.12);
    bevelGeo.set(key, b > 0.004 ? new RoundedBoxGeometry(s[0], s[1], s[2], 2, b) : new THREE.BoxGeometry(...s));
  }
  return bevelGeo.get(key)!;
};
export const CBox: React.FC<{ s: V3; p?: V3; r?: V3; c: string; e?: string; ei?: number; fx?: boolean; k?: SurfKind; rough?: number; metal?: number }> = ({ s, p = [0, 0, 0], r = [0, 0, 0], c, e, ei, fx, k, rough, metal }) => (
  <mesh geometry={rbox(s)} position={p} rotation={r} castShadow receiveShadow layers={fx ? LAYER_FX : 0}><Cel c={c} emissive={e} ei={ei} k={k} rough={rough} metal={metal} /></mesh>
);
export const CCyl: React.FC<{ r: number; r2?: number; h: number; p?: V3; rot?: V3; c: string; seg?: number; e?: string; ei?: number; k?: SurfKind; rough?: number; metal?: number }> = ({ r, r2, h, p = [0, 0, 0], rot = [0, 0, 0], c, seg = 24, e, ei, k, rough, metal }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow><cylinderGeometry args={[r2 ?? r, r, h, seg]} /><Cel c={c} emissive={e} ei={ei} k={k} rough={rough} metal={metal} /></mesh>
);
// soft dark blob under wheels / feet (not inked)
export const Blob: React.FC<{ p: V3; w?: number; d?: number; o?: number }> = ({ p, w = 1, d = 1, o = 0.35 }) => (
  <mesh position={[p[0], p[1] + 0.012, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} layers={LAYER_FX} renderOrder={1}>
    <circleGeometry args={[0.5, 24]} /><meshBasicMaterial color="#1a1a2a" transparent opacity={o} depthWrite={false} />
  </mesh>
);

// a real light source for the maquette: emissive bulb (feeds the Bloom) + soft halo + warm point light
export const GlowBulb: React.FC<{ p?: V3; r?: number; c?: string; intensity?: number; dist?: number; halo?: number }> = ({ p = [0, 0, 0], r = 0.16, c = "#ffd9a0", intensity = 14, dist = 12, halo = 0.22 }) => (
  <group position={p}>
    <mesh><sphereGeometry args={[r, 16, 12]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
    <mesh layers={LAYER_FX}><sphereGeometry args={[r * 3.2, 16, 12]} /><meshBasicMaterial color={c} transparent opacity={halo} depthWrite={false} fog={false} toneMapped={false} /></mesh>
    <pointLight position={[0, -r * 2, 0]} intensity={intensity} distance={dist} decay={1.6} color={c} />
  </group>
);

// ======================================================================================
// SKY, CLOUDS, HILLS, TREES
// ======================================================================================
export const SkyDome: React.FC<{ top?: string; horizon?: string; bottom?: string; r?: number }> = ({ top = "#2a6ccc", horizon = "#e6edf3", bottom = "#d7e6ee", r = 360 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, horizon: { value: new THREE.Color(horizon) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; varying vec3 vP;
      void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(horizon, top, pow(clamp(y * 1.6, 0.0, 1.0), 0.75)) : mix(horizon, bottom, clamp(-y * 4.0, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0); }`,
  }), [top, horizon, bottom]);
  const halo = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128); gr.addColorStop(0, "rgba(255,252,236,1)"); gr.addColorStop(0.12, "rgba(255,246,214,0.95)"); gr.addColorStop(0.35, "rgba(255,236,190,0.35)"); gr.addColorStop(1, "rgba(255,236,190,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, []);
  return <>
    <mesh layers={LAYER_FX} material={mat} renderOrder={-10}><sphereGeometry args={[r, 32, 16]} /></mesh>
    {/* sun up and to the left, matching the default key light direction */}
    <mesh layers={LAYER_FX} position={[-r * 0.45, r * 0.55, -r * 0.6]} renderOrder={-9} onUpdate={(m) => m.lookAt(0, 0, 0)}><planeGeometry args={[r * 0.35, r * 0.35]} /><meshBasicMaterial map={halo} transparent depthWrite={false} fog={false} toneMapped={false} /></mesh>
  </>;
};
// volumetric soft cloud (Blender "cotton" look): a flat-bottomed heap of lit puffs on the world layer, matte white with a
// cool self-light standing in for scattering, a grey-blue underside and small puffs on top. No ink, no hard toon band.
const cloudMats: Record<string, THREE.MeshStandardMaterial[]> = {};
const cloudMat = (tint: string) => {
  if (!cloudMats[tint]) {
    const top = new THREE.MeshStandardMaterial({ color: tint, roughness: 1, metalness: 0, emissive: new THREE.Color("#c9d6ee"), emissiveIntensity: 0.32, envMapIntensity: 0.5 });
    const base = new THREE.MeshStandardMaterial({ color: mixc(tint, "#9fb0c8", 0.45), roughness: 1, metalness: 0, emissive: new THREE.Color("#a9b8d4"), emissiveIntensity: 0.22, envMapIntensity: 0.4 });
    [top, base].forEach((m) => { m.userData.surf = "none"; });
    cloudMats[tint] = [top, base];
  }
  return cloudMats[tint];
};
const puffGeo = new THREE.SphereGeometry(1, 28, 18);
export const Cloud: React.FC<{ p: V3; s?: number; seed?: number; tint?: string }> = ({ p, s = 1, seed = 1, tint = "#ffffff" }) => {
  const [top, base] = cloudMat(tint);
  const puffs = useMemo(() => {
    const out: { p: V3; r: number; low: boolean }[] = [];
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = hash(seed * 13 + i), b = hash(seed * 7 + i * 3), c = 1 - Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);
      out.push({ p: [(i - (n - 1) / 2) * 1.25 + (a - 0.5) * 0.5, 0.35 + c * 0.25, (b - 0.5) * 1.6], r: 0.9 + c * 0.6 + a * 0.25, low: true });
    }
    for (let i = 0; i < 4; i++) {
      const a = hash(seed * 31 + i), b = hash(seed * 17 + i * 5);
      out.push({ p: [(i - 1.5) * 1.15 + (a - 0.5) * 0.6, 1.25 + b * 0.5, (b - 0.5) * 0.9], r: 0.85 + a * 0.55, low: false });
    }
    for (let i = 0; i < 5; i++) {
      const a = hash(seed * 53 + i), b = hash(seed * 29 + i * 7);
      out.push({ p: [(a - 0.5) * 5.6, 1.9 + b * 0.7, (b - 0.5) * 1.2], r: 0.45 + a * 0.35, low: false });
    }
    return out;
  }, [seed]);
  return (
    <group position={p} scale={s}>
      {puffs.map((q, i) => (
        <mesh key={i} geometry={puffGeo} material={q.low ? base : top} position={q.p} scale={[q.r * 1.15, q.r * (q.low ? 0.62 : 0.9), q.r]} userData={{ noCast: true }} />
      ))}
    </group>
  );
};
export const CloudField: React.FC<{ n?: number; y?: number; spread?: number; depth?: [number, number]; drift?: number; s?: number; seed?: number }> = ({ n = 10, y = 14, spread = 90, depth = [-40, -120], drift = 0.6, s = 2.2, seed = 3 }) => {
  const t = useSec();
  return <>{Array.from({ length: n }).map((_, i) => {
    const x = ((hash(seed + i) - 0.5) * spread + t * drift + spread / 2) % spread - spread / 2;
    return <Cloud key={i} p={[x, y + hash(seed + i * 2) * 8, depth[0] + (depth[1] - depth[0]) * hash(seed + i * 5)]} s={s * (0.7 + hash(i + seed) * 0.6)} seed={i + seed} />;
  })}</>;
};
// rolling hills on the horizon (big flattened domes, cooler and lighter with distance)
export const Hills: React.FC<{ z?: number; n?: number; colors?: string[]; y?: number }> = ({ z = -90, n = 9, colors = ["#7fae5c", "#8fb87a", "#9fc2a0"], y = 0 }) => (
  <>{Array.from({ length: n }).map((_, i) => {
    const w = 30 + hash(i) * 30, h = 8 + hash(i + 4) * 10;
    return <mesh key={i} position={[(i - n / 2) * 26 + hash(i + 9) * 10, y - 2, z - hash(i + 2) * 40]} scale={[w, h, 18]} receiveShadow><sphereGeometry args={[1, 24, 12, 0, TAU, 0, Math.PI / 2]} /><Cel c={colors[i % colors.length]} /></mesh>;
  })}</>
);
export const Tree: React.FC<{ p: V3; s?: number; kind?: "round" | "pine"; seed?: number }> = ({ p, s = 1, kind = "round", seed = 1 }) => {
  const g = ["#4f8f3a", "#5fa046", "#3f7c34"][seed % 3];
  return (
    <group position={p} scale={s}>
      <CCyl r={0.16} r2={0.12} h={1.6} p={[0, 0.8, 0]} c="#7a5236" />
      {kind === "pine"
        ? [0, 1, 2].map((i) => <mesh key={i} position={[0, 1.6 + i * 0.75, 0]} castShadow receiveShadow><coneGeometry args={[1.3 - i * 0.35, 1.5, 9]} /><Cel c={g} /></mesh>)
        : [[0, 2.3, 0, 1.25], [-0.6, 1.9, 0.2, 0.85], [0.6, 2.0, -0.1, 0.9], [0.1, 3.0, 0.1, 0.8]].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} castShadow receiveShadow><icosahedronGeometry args={[r, 1]} /><Cel c={g} flat /></mesh>))}
      <Blob p={[0, 0, 0]} w={2.2} d={2.2} o={0.25} />
    </group>
  );
};

// ======================================================================================
// TOWN PIECES
// ======================================================================================
const gableGeo = (w: number, d: number, h: number, over = 0.3) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - over, 0); s.lineTo(0, h); s.lineTo(w / 2 + over, 0); s.lineTo(w / 2 + over, -0.12); s.lineTo(0, h - 0.16); s.lineTo(-w / 2 - over, -0.12); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d + over * 2, bevelEnabled: false });
  g.translate(0, 0, -(d + over * 2) / 2);
  return g;
};
const gableFill = (w: number, d: number, h: number) => {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h - 0.1); s.lineTo(w / 2, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
};
const brickCache: Record<string, THREE.Texture> = {};
const brickFor = (w: number) => {
  const k = w.toFixed(1);
  if (!brickCache[k]) { const t = bricks("#a0523a").clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 1.7, 1.2 / 1.8); t.needsUpdate = true; brickCache[k] = t; }
  return brickCache[k];
};
export const House2: React.FC<{ p: V3; rotY?: number; w?: number; d?: number; h?: number; floors?: number; wall?: string; roof?: string; shutter?: string; seed?: number }> = ({
  p, rotY = 0, w = 7, d = 6, h = 3, floors = 2, wall = "#f1e2c6", roof = "#b9543a", shutter = "#3f7a5a", seed = 1,
}) => {
  const H = h * floors, rh = w * 0.42;
  const roofG = useMemo(() => gableGeo(w, d, rh), [w, d, rh]);
  const fillG = useMemo(() => gableFill(w, d, rh), [w, d, rh]);
  const cols = Math.max(2, Math.round(w / 2.2));
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <CBox s={[w, H, d]} p={[0, H / 2, 0]} c={wall} k="plaster" />
      {seed % 2
        ? <mesh position={[0, 0.6, 0]} castShadow receiveShadow><boxGeometry args={[w + 0.1, 1.2, d + 0.1]} /><meshStandardMaterial map={brickFor(w)} roughness={0.85} userData={{ surf: "mapped" }} /></mesh>
        : <CBox s={[w + 0.08, 0.5, d + 0.08]} p={[0, 0.25, 0]} c={mixc(wall, "#5a4a3a", 0.45)} k="stone" />}
      <mesh geometry={fillG} position={[0, H, 0]} castShadow receiveShadow><Cel c={wall} /></mesh>
      <mesh geometry={roofG} position={[0, H, 0]} castShadow receiveShadow><Cel c={roof} /></mesh>
      <CBox s={[0.6, 1.6, 0.6]} p={[w * 0.25, H + rh * 0.7, -d * 0.15]} c={mixc(wall, "#7a5a4a", 0.4)} />
      {Array.from({ length: floors }).flatMap((_, f) => Array.from({ length: cols }).map((__, c) => {
        const x = -w / 2 + (w / cols) * (c + 0.5), y = f * h + h * 0.55;
        const door = f === 0 && c === Math.floor(cols / 2) && seed % 2 === 0;
        return door ? (
          <group key={f + ":" + c} position={[x, 0, d / 2 + 0.02]}>
            <CBox s={[1.2, 2.2, 0.08]} p={[0, 1.1, 0]} c="#6b3f2a" />
            <CBox s={[1.4, 0.12, 0.2]} p={[0, 2.3, 0.05]} c="#f4efe2" />
          </group>
        ) : (
          <group key={f + ":" + c} position={[x, y, d / 2 + 0.02]}>
            {/* deep window: stone surround, reveals, glass set back with reflections, mullions, sill + lintel, shutters */}
            <mesh position={[0, 0, 0.005]}><planeGeometry args={[1.0, 1.2]} /><meshPhysicalMaterial color="#25384f" roughness={0.04} metalness={0.4} clearcoat={1} envMapIntensity={1.5} userData={{ surf: "none" }} /></mesh>
            <mesh position={[0.12, -0.15, 0.003]}><planeGeometry args={[0.7, 0.7]} /><meshStandardMaterial color="#e8dcc4" roughness={0.9} transparent opacity={0.25} userData={{ surf: "none" }} /></mesh>
            {[[-0.55, 0], [0.55, 0]].map(([sx], k2) => <CBox key={"rv" + k2} s={[0.1, 1.3, 0.16]} p={[sx, 0, 0.08]} c={mixc(wall, "#d8d0c0", 0.5)} k="stone" />)}
            <CBox s={[1.2, 0.1, 0.16]} p={[0, 0.65, 0.08]} c={mixc(wall, "#d8d0c0", 0.5)} k="stone" />
            <CBox s={[1.3, 0.09, 0.24]} p={[0, -0.65, 0.12]} c="#e8e2d4" k="stone" />
            <CBox s={[0.04, 1.2, 0.04]} p={[0, 0, 0.03]} c="#f4efe2" />
            <CBox s={[1.0, 0.04, 0.04]} p={[0, 0.15, 0.03]} c="#f4efe2" />
            {[-0.86, 0.86].map((sx) => <group key={sx}>
              <CBox s={[0.5, 1.26, 0.05]} p={[sx, 0, 0.05]} c={shutter} k="wood" />
              {[-0.4, -0.2, 0, 0.2, 0.4].map((ly) => <mesh key={ly} position={[sx, ly, 0.078]}><boxGeometry args={[0.44, 0.03, 0.01]} /><meshStandardMaterial color={mixc(shutter, "#000000", 0.25)} roughness={0.7} /></mesh>)}
            </group>)}
          </group>
        );
      }))}
    </group>
  );
};
export const StoneWall: React.FC<{ p: V3; len?: number; rotY?: number; h?: number }> = ({ p, len = 10, rotY = 0, h = 0.8 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {Array.from({ length: Math.round(len / 0.55) }).flatMap((_, i) => [0, 1].map((r) => (
      <CBox key={i + ":" + r} s={[0.5, h / 2 - 0.03, 0.45]} p={[-len / 2 + i * 0.55 + (r ? 0.27 : 0), h / 4 + (r * h) / 2, 0]} c={["#a59a8c", "#b8ad9c", "#968b7e"][(i + r) % 3]} />
    )))}
    <CBox s={[len + 0.1, 0.1, 0.55]} p={[0, h + 0.03, 0]} c="#c9bfae" />
  </group>
);
export const LampPost: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <CCyl r={0.16} r2={0.2} h={0.5} p={[0, 0.25, 0]} c="#2e3440" k="metal" metal={0.7} rough={0.45} />
    <CCyl r={0.06} r2={0.09} h={4.0} p={[0, 2.2, 0]} c="#2e3440" k="metal" metal={0.7} rough={0.45} />
    <CBox s={[0.9, 0.06, 0.06]} p={[0.4, 4.15, 0]} c="#2e3440" k="metal" metal={0.7} rough={0.45} />
    {/* lantern: dark cap, warm glowing glass, small halo */}
    <mesh position={[0.82, 4.12, 0]}><coneGeometry args={[0.26, 0.16, 4]} /><meshPhysicalMaterial color="#2e3440" roughness={0.45} metalness={0.7} /></mesh>
    <mesh position={[0.82, 3.94, 0]}><cylinderGeometry args={[0.13, 0.09, 0.22, 4]} /><meshStandardMaterial color="#ffd89a" emissive="#ffc46a" emissiveIntensity={2.2} toneMapped={false} userData={{ surf: "none" }} /></mesh>
    <mesh position={[0.82, 3.92, 0]} layers={LAYER_FX}><sphereGeometry args={[0.32, 16, 12]} /><meshBasicMaterial color="#ffc87a" transparent opacity={0.16} depthWrite={false} toneMapped={false} /></mesh>
  </group>
);
// sidewalk planter: concrete trough, soil, a rounded shrub with small flowers
export const Planter: React.FC<{ p: V3; flower?: string }> = ({ p, flower = "#e8546a" }) => (
  <group position={p}>
    <CBox s={[1.4, 0.5, 0.6]} p={[0, 0.25, 0]} c="#b9b2a6" k="concrete" />
    <CBox s={[1.3, 0.05, 0.5]} p={[0, 0.48, 0]} c="#4a3626" k="ground" />
    {[-0.4, 0, 0.4].map((x, i) => <mesh key={x} position={[x, 0.72, 0]} scale={[0.32, 0.28, 0.26]} castShadow><icosahedronGeometry args={[1, 1]} /><Cel c={["#3f7a34", "#4f8a3c", "#3a6e30"][i]} k="fabric" /></mesh>)}
    {Array.from({ length: 9 }).map((_, i) => <mesh key={"f" + i} position={[-0.5 + i * 0.125, 0.86 + hash(i) * 0.12, (hash(i + 3) - 0.5) * 0.3]}><sphereGeometry args={[0.04, 8, 6]} /><Cel c={i % 3 ? flower : "#f4f0e0"} /></mesh>)}
  </group>
);
// a road along X: asphalt, light shoulders, solid edge lines, dashed centre line, kerbs + sidewalks
export const Road: React.FC<{ len?: number; w?: number; centre?: "dash" | "solid" | "none"; sidewalk?: boolean; z?: number }> = ({ len = 120, w = 7.5, centre = "dash", sidewalk = true, z = 0 }) => (
  <group position={[0, 0, z]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><planeGeometry args={[len, w]} /><Cel c="#6f727a" k="asphalt" rough={0.85} /></mesh>
    {/* tar-sealed cracks + a repaired patch */}
    {Array.from({ length: 14 }).map((_, i) => <mesh key={"cr" + i} rotation={[-Math.PI / 2, 0, hash(i + 3) * 3]} position={[-len / 2 + 4 + i * (len / 14), 0.012, (hash(i) - 0.5) * w * 0.7]} layers={LAYER_FX}><planeGeometry args={[1.2 + hash(i + 1) * 1.5, 0.03]} /><meshBasicMaterial color="#3a3c42" transparent opacity={0.7} /></mesh>)}
    {[-1, 1].map((sd) => <mesh key={sd} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, sd * (w / 2 - 0.35)]} layers={LAYER_FX}><planeGeometry args={[len, 0.14]} /><meshBasicMaterial color="#f6f6f2" /></mesh>)}
    {centre === "dash" ? Array.from({ length: Math.round(len / 6) }).map((_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-len / 2 + i * 6 + 1.5, 0.015, 0]} layers={LAYER_FX}><planeGeometry args={[3, 0.14]} /><meshBasicMaterial color="#f6f6f2" /></mesh>) : null}
    {centre === "solid" ? <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} layers={LAYER_FX}><planeGeometry args={[len, 0.14]} /><meshBasicMaterial color="#f2c230" /></mesh> : null}
    {sidewalk ? [-1, 1].map((sd) => (
      <group key={"s" + sd}>
        <CBox s={[len, 0.18, 0.25]} p={[0, 0.09, sd * (w / 2 + 0.12)]} c="#b9b6b0" k="stone" />
        <CBox s={[len, 0.16, 2.6]} p={[0, 0.08, sd * (w / 2 + 1.55)]} c="#d8d2c6" k="concrete" />
        {/* paving slab joints */}
        {Array.from({ length: Math.round(len / 1.2) }).map((_, i) => <mesh key={"j" + i} rotation={[-Math.PI / 2, 0, 0]} position={[-len / 2 + i * 1.2, 0.162, sd * (w / 2 + 1.55)]} layers={LAYER_FX}><planeGeometry args={[0.025, 2.6]} /><meshBasicMaterial color="#a49d90" /></mesh>)}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.162, sd * (w / 2 + 1.55)]} layers={LAYER_FX}><planeGeometry args={[len, 0.025]} /><meshBasicMaterial color="#a49d90" /></mesh>
      </group>
    )) : [-1, 1].map((sd) => <mesh key={"h" + sd} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, sd * (w / 2 + 1.0)]}><planeGeometry args={[len, 2]} /><Cel c="#a89a80" /></mesh>)}
  </group>
);
export const Grass: React.FC<{ size?: number; c?: string; y?: number }> = ({ size = 400, c = "#7cb35a", y = 0 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow><planeGeometry args={[size, size]} /><Cel c={c} /></mesh>
);


// ---------- street furniture + shop fronts ----------
export const Bench: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[0, 1, 2].map((i) => <CBox key={i} s={[1.8, 0.06, 0.14]} p={[0, 0.48, -0.18 + i * 0.18]} c="#8a5a3a" />)}
    {[0, 1].map((i) => <CBox key={"b" + i} s={[1.8, 0.14, 0.05]} p={[0, 0.75 + i * 0.18, -0.3]} r={[-0.15, 0, 0]} c="#8a5a3a" />)}
    {[-0.75, 0.75].map((x) => <CBox key={x} s={[0.08, 0.48, 0.5]} p={[x, 0.24, -0.05]} c="#2a2f3a" />)}
  </group>
);
export const Bin: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}><CCyl r={0.26} r2={0.3} h={0.85} p={[0, 0.42, 0]} c="#3f7a5a" /><CCyl r={0.32} h={0.06} p={[0, 0.87, 0]} c="#2a4a3a" /></group>
);
export const Bollard: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><CCyl r={0.1} h={0.8} p={[0, 0.4, 0]} c="#3a4250" /><CCyl r={0.105} h={0.08} p={[0, 0.62, 0]} c="#f2f2ee" /></group>;
// generic traffic sign (no text): "stop" octagon, "warn" triangle, "info" blue disc
export const RoadSign: React.FC<{ p: V3; kind?: "stop" | "warn" | "info"; rotY?: number }> = ({ p, kind = "warn", rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <CCyl r={0.04} h={2.4} p={[0, 1.2, 0]} c="#9aa2ae" />
    {kind === "warn" ? <>
      <mesh position={[0, 2.5, 0.03]}><circleGeometry args={[0.42, 3]} /><Cel c="#d0322a" side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 2.47, 0.04]}><circleGeometry args={[0.3, 3]} /><Cel c="#f4f4f0" side={THREE.DoubleSide} /></mesh>
    </> : kind === "stop" ? <>
      <mesh position={[0, 2.5, 0.03]} rotation={[0, 0, Math.PI / 8]}><circleGeometry args={[0.38, 8]} /><Cel c="#d0322a" side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 2.5, 0.04]}><planeGeometry args={[0.42, 0.1]} /><Cel c="#f4f4f0" side={THREE.DoubleSide} /></mesh>
    </> : <>
      <mesh position={[0, 2.5, 0.03]}><circleGeometry args={[0.36, 24]} /><Cel c="#2f6fbf" side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 2.5, 0.04]} rotation={[0, 0, Math.PI / 4]}><planeGeometry args={[0.32, 0.08]} /><Cel c="#f4f4f0" side={THREE.DoubleSide} /></mesh>
    </>}
  </group>
);
export const Hedge: React.FC<{ p: V3; len?: number; rotY?: number }> = ({ p, len = 4, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {Array.from({ length: Math.round(len / 0.7) }).map((_, i) => <mesh key={i} position={[-len / 2 + i * 0.7, 0.45, 0]} scale={[0.55, 0.5 + hash(i) * 0.12, 0.45]} castShadow receiveShadow><icosahedronGeometry args={[1, 1]} /><Cel c={["#4f8f3a", "#5a9a40"][i % 2]} /></mesh>)}
  </group>
);
// a shop: ground floor glass front + striped awning, a flat over it with balconies and flower boxes
export const Shop: React.FC<{ p: V3; rotY?: number; w?: number; wall?: string; awning?: [string, string]; seed?: number }> = ({ p, rotY = 0, w = 7, wall = "#e9d3b0", awning = ["#c0392b", "#f4efe2"], seed = 1 }) => {
  const H = 6.2, d = 6;
  const roofG = useMemo(() => gableGeo(w, d, w * 0.35), [w]);
  const fillG = useMemo(() => gableFill(w, d, w * 0.35), [w]);
  const n = Math.max(3, Math.round(w / 0.9));
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <CBox s={[w, H, d]} p={[0, H / 2, 0]} c={wall} />
      <mesh geometry={fillG} position={[0, H, 0]} castShadow><Cel c={wall} /></mesh>
      <mesh geometry={roofG} position={[0, H, 0]} castShadow><Cel c={["#a8483a", "#b9543a", "#7a8a9a"][seed % 3]} /></mesh>
      {/* shop window + door */}
      <CBox s={[w * 0.86, 2.2, 0.08]} p={[0, 1.3, d / 2 + 0.02]} c="#2f4b6e" />
      <CBox s={[w * 0.9, 0.18, 0.18]} p={[0, 2.45, d / 2 + 0.06]} c="#f4efe2" />
      {[-1, 0, 1].map((k) => <CBox key={k} s={[0.1, 2.2, 0.12]} p={[k * w * 0.29, 1.3, d / 2 + 0.06]} c="#f4efe2" />)}
      {/* striped awning, sloping out */}
      <group position={[0, 2.9, d / 2 + 0.55]} rotation={[0.45, 0, 0]}>
        {Array.from({ length: n }).map((_, i) => <CBox key={i} s={[w * 0.92 / n, 0.05, 1.2]} p={[-w * 0.46 + (i + 0.5) * (w * 0.92 / n), 0, 0]} c={awning[i % 2]} />)}
      </group>
      {/* first floor: two French windows with balconies + flower boxes */}
      {[-w * 0.25, w * 0.25].map((x, i) => (
        <group key={i} position={[x, 4.4, d / 2]}>
          <CBox s={[1.0, 1.6, 0.06]} p={[0, 0, 0.02]} c="#2f4b6e" />
          <CBox s={[1.6, 0.1, 0.7]} p={[0, -0.85, 0.35]} c="#9aa2ae" />
          {Array.from({ length: 7 }).map((_, k) => <CBox key={k} s={[0.04, 0.6, 0.04]} p={[-0.75 + k * 0.25, -0.55, 0.68]} c="#2a2f3a" />)}
          <CBox s={[1.6, 0.05, 0.05]} p={[0, -0.25, 0.68]} c="#2a2f3a" />
          <CBox s={[0.9, 0.2, 0.22]} p={[0, -0.7, 0.6]} c="#8a5a3a" />
          {[-0.3, 0, 0.3].map((fx) => <mesh key={fx} position={[fx, -0.52, 0.6]} scale={0.13}><icosahedronGeometry args={[1, 0]} /><Cel c={["#d0322a", "#f2c230", "#c060b0"][(i + Math.round(fx * 10)) % 3]} /></mesh>)}
        </group>
      ))}
    </group>
  );
};

// ======================================================================================
// ENVIRONMENTS
// ======================================================================================
// 1) road through a small town (or a race track with track:true)
export const TownEnv: React.FC<{ track?: boolean; roadZ?: number; seed?: number }> = ({ track = false, roadZ = 0, seed = 2 }) => (
  <group>
    <SkyDome />
    <CloudField n={9} y={18} />
    <Grass />
    <Hills />
    <Road z={roadZ} centre={track ? "none" : "dash"} sidewalk={!track} w={track ? 11 : 7.5} />
    {track ? <>
      {/* red/white kerbs, tyre walls, pit wall + grandstand */}
      {Array.from({ length: 40 }).map((_, i) => [-1, 1].map((sd) => <CBox key={i + ":" + sd} s={[1.5, 0.08, 0.6]} p={[-60 + i * 3 + (sd > 0 ? 1.5 : 0), 0.04, roadZ + sd * 5.9]} c={i % 2 ? "#d0322a" : "#f4f4f2"} />))}
      {Array.from({ length: 30 }).map((_, i) => <CCyl key={"t" + i} r={0.35} h={0.9} p={[-45 + i * 3, 0.45, roadZ - 7.4]} c={["#2a2a30", "#3a3a44"][i % 2]} />)}
      <CBox s={[90, 1.1, 0.4]} p={[0, 0.55, roadZ + 7.4]} c="#e6e8ec" />
      <group position={[0, 0, roadZ - 16]}>
        {[0, 1, 2, 3, 4].map((r) => <CBox key={r} s={[60, 0.7, 1.4]} p={[0, 0.35 + r * 0.7, -r * 1.4]} c={r % 2 ? "#d8dde4" : "#c9cfd8"} />)}
        {Array.from({ length: 40 }).map((_, i) => <CBox key={"p" + i} s={[0.45, 0.6, 0.4]} p={[-28 + i * 1.4, 1.3 + (i % 5) * 0.7, -(i % 5) * 1.4]} c={["#d0322a", "#3f6fae", "#f2c230", "#4f8a3c", "#e6e6e6"][i % 5]} />)}
        <CBox s={[62, 0.3, 9]} p={[0, 5.2, -3]} c="#3a4250" />
      </group>
    </> : <>
      {Array.from({ length: 9 }).map((_, i) => (i % 3 === 1
        ? <Shop key={i} p={[-48 + i * 12 + hash(i + seed) * 2, 0, roadZ - 10.5]} w={7 + hash(i) * 2} seed={i + seed} wall={["#e9d3b0", "#f3ead9", "#e8c9a6"][i % 3]} awning={[["#c0392b", "#f4efe2"], ["#2f6fbf", "#f4efe2"], ["#3f7a5a", "#f4efe2"]][i % 3] as [string, string]} />
        : <House2 key={i} p={[-48 + i * 12 + hash(i + seed) * 2, 0, roadZ - 11 - hash(i) * 2]} w={6 + hash(i + 1) * 3} d={6} floors={1 + (i % 2)} seed={i + seed}
          wall={["#f1e2c6", "#e9d3b0", "#f3ead9", "#e8c9a6"][i % 4]} roof={["#b9543a", "#a8483a", "#c06a48"][i % 3]} shutter={["#3f7a5a", "#3f6fae", "#7a4a3a"][i % 3]} />
      ))}
      {/* white picket fences + mailboxes in front of the houses */}
      {Array.from({ length: 9 }).map((_, i) => i % 3 === 1 ? null : (
        <group key={"pf" + i} position={[-48 + i * 12 + hash(i + seed) * 2, 0, roadZ - 7.2]}>
          {Array.from({ length: 12 }).map((_, k) => <CBox key={k} s={[0.1, 0.9, 0.06]} p={[-3 + k * 0.55, 0.45, 0]} c="#f4f2ea" />)}
          {[0.3, 0.7].map((y) => <CBox key={y} s={[6.2, 0.07, 0.05]} p={[0, y, -0.05]} c="#f4f2ea" />)}
          <group position={[3.6, 0, 0.3]}><CCyl r={0.04} h={1.0} p={[0, 0.5, 0]} c="#3a4250" /><CBox s={[0.3, 0.22, 0.45]} p={[0, 1.1, 0]} c={["#2f6fbf", "#c0392b", "#3f7a5a"][i % 3]} /></group>
        </group>
      ))}
      {/* street furniture on the far sidewalk */}
      {Array.from({ length: 6 }).map((_, i) => <Bench key={"be" + i} p={[-30 + i * 13, 0.16, roadZ - 4.0]} />)}
      {Array.from({ length: 6 }).map((_, i) => <Bin key={"bi" + i} p={[-27.6 + i * 13, 0.16, roadZ - 4.3]} />)}
      {Array.from({ length: 12 }).map((_, i) => <Bollard key={"bo" + i} p={[-32 + i * 1.6, 0.16, roadZ - 3.2]} />)}
      <RoadSign p={[-14, 0.16, roadZ - 3.4]} kind="warn" />
      <RoadSign p={[22, 0.16, roadZ - 3.4]} kind="info" />
      <RoadSign p={[8, 0.16, roadZ + 3.4]} kind="stop" rotY={Math.PI} />
      {Array.from({ length: 5 }).map((_, i) => <Hedge key={"he" + i} p={[-44 + i * 20, 0.16, roadZ - 6.3]} len={5} />)}
      {/* zebra crossing + manholes */}
      {Array.from({ length: 7 }).map((_, i) => <mesh key={"z" + i} rotation={[-Math.PI / 2, 0, 0]} position={[4, 0.016, roadZ - 3.0 + i * 1.0]} layers={LAYER_FX}><planeGeometry args={[3, 0.5]} /><meshBasicMaterial color="#f6f6f2" /></mesh>)}
      {Array.from({ length: 10 }).map((_, i) => <group key={"dg" + i} position={[-45 + i * 10, 0.018, roadZ - 3.45]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} layers={LAYER_FX}><planeGeometry args={[0.7, 0.35]} /><meshBasicMaterial color="#3a3d46" /></mesh>
        {[0, 1, 2, 3].map((k2) => <mesh key={k2} rotation={[-Math.PI / 2, 0, 0]} position={[-0.24 + k2 * 0.16, 0.001, 0]} layers={LAYER_FX}><planeGeometry args={[0.05, 0.3]} /><meshBasicMaterial color="#8a8d96" /></mesh>)}
      </group>)}
      {[-18, 14, 30].map((x) => <mesh key={"mh" + x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.017, roadZ + 1.6]} layers={LAYER_FX}><circleGeometry args={[0.35, 20]} /><meshBasicMaterial color="#5a5d66" /></mesh>)}
      {Array.from({ length: 6 }).map((_, i) => <StoneWall key={"w" + i} p={[-40 + i * 16, 0.16, roadZ - 5.3]} len={9} h={0.7} />)}
      {Array.from({ length: 10 }).map((_, i) => <Tree key={"tr" + i} p={[-50 + i * 11 + hash(i + 5) * 4, 0, roadZ - 8.5 - hash(i + 2) * 2]} s={0.9 + hash(i) * 0.5} kind={i % 3 === 0 ? "pine" : "round"} seed={i} />)}
      {Array.from({ length: 7 }).map((_, i) => <LampPost key={"l" + i} p={[-36 + i * 12, 0.16, roadZ - 4.6]} />)}
      {Array.from({ length: 6 }).map((_, i) => <Planter key={"pt" + i} p={[-33 + i * 12, 0.16, roadZ - 5.0]} flower={["#e8546a", "#f2c230", "#8a5ad0"][i % 3]} />)}
    </>}
  </group>
);
// 2) canyon / mountain: stratified cliffs (terracotta / ochre), a river far below, a riveted steel truss bridge
const strataGeo = (len: number, depth: number, h: number, seed: number) => {
  const s = new THREE.Shape();
  s.moveTo(-len / 2, 0);
  const n = 40;
  for (let i = 0; i <= n; i++) s.lineTo(-len / 2 + (len * i) / n, h * (0.95 + 0.35 * hash(seed + i)) + Math.sin(i * 0.7 + seed) * h * 0.2);
  s.lineTo(len / 2, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
};
// the cliff wall behind the road: ONE continuous sculpted rock face (Blender-style subdivided mesh + displacement):
// multi-octave noise buttresses, ridged-noise gullies, eroded strata ledges (smoothstep, no steps), a weathered skyline,
// smooth normals and per-vertex colours that blend between strata, with mineral staining and a cool blue-violet tint in
// the recesses (sky light in the cracks). The surface pattern ("stone") adds the fine mineral grain + roughness.
const wallCache: Record<string, THREE.BufferGeometry> = {};
const ridged = (x: number, y: number) => 1 - Math.abs(vn2(x, y) * 2 - 1);
const fbm4 = (x: number, y: number) => fbm2(x, y) * 0.8 + vn2(x * 8.7 + 2, y * 8.7 + 7) * 0.2;
const cliffGeo = (len: number, H: number, seed: number, snow: boolean, cols: string[]) => {
  const key = [len, H, seed, snow, "v2"].join(":");
  if (wallCache[key]) return wallCache[key];
  const nx = 240, ny = 44;
  const g = new THREE.PlaneGeometry(len, H, nx, ny);
  g.translate(0, H / 2, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const depth = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y0 = pos.getY(i);
    // weathered skyline: the top rows are lifted/lowered by smooth noise, fading into the face
    const sky = (fbm2(x / 9 + seed, 1.3) - 0.5) * 5.5 + (vn2(x / 2.2, 2) - 0.5) * 0.9;
    const yn0 = y0 / H;
    const y = y0 + sky * Math.pow(yn0, 3);
    pos.setY(i, y);
    const yn = y0 / H;
    const butt = fbm2(x / 11 + seed, yn * 0.8);                                    // big buttresses
    const gully = ridged(x / 5.3 + 11, yn * 0.6 + seed);                           // vertical gullies (ridged)
    const mid = fbm4(x / 2.6 + 7, yn * 4 + seed);                                 // mid-scale lumps
    const band = yn * 4.2 + (fbm2(x / 20, 3 + seed) - 0.5) * 1.4 + x * 0.01;
    const f = band - Math.floor(band);
    const ledge = (1 - THREE.MathUtils.smoothstep(f, 0.0, 0.28)) * THREE.MathUtils.smoothstep(f, 0.0, 0.04) * 0.75; // eroded cornice
    const fine = (fbm4(x * 1.7 + 3, yn * 14 + seed) - 0.5) * 0.45;                // fine mineral relief / fractured faces
    const d = -yn * 6 + (butt - 0.5) * 5.0 - (1 - gully) * 1.8 + (mid - 0.5) * 1.3 + ledge + fine;
    pos.setZ(i, d);
    depth[i] = d + yn * 6;
  }
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(), c2 = new THREE.Color(), cool = new THREE.Color("#6f7280");
  const ci = (b: number) => cols[((b % cols.length) + cols.length) % cols.length];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), yn = pos.getY(i) / H;
    const bf = yn * 4.2 + (fbm2(x / 20, 3 + seed) - 0.5) * 1.4 + x * 0.01 + (vn2(x / 3, yn * 6) - 0.5) * 0.4;
    const b0 = Math.floor(bf), fr = bf - b0;
    c.set(ci(b0)).lerp(c2.set(ci(b0 + 1)), THREE.MathUtils.smoothstep(fr, 0.6, 1.0) * 0.7);
    if (snow && yn > 0.8) c.lerp(c2.set("#eef3f8"), THREE.MathUtils.smoothstep(yn, 0.8, 0.9));
    c.lerp(c2.set("#5e4632"), Math.max(0, (vn2(x / 4 + 3, yn * 3) - 0.45) * 0.6));   // mineral / iron staining streaks
    c.multiplyScalar(0.92 + (vn2(x * 0.9, yn * 20) - 0.5) * 0.12);
    c.lerp(cool, Math.max(0, Math.min(1, -depth[i] / 2.6)) * 0.28);                   // recesses: bluish sky-lit shadow
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return (wallCache[key] = g);
};
// a mesa / butte: a 48-sided, finely subdivided frustum sculpted by noise (lobes, gullies), with eroded rounded strata
// cornices, a weathered top and smooth per-vertex strata colours (snow cap optional). Smooth-shaded.
const mesaCache: Record<string, THREE.BufferGeometry> = {};
const MESA_COLS = ["#9a7354", "#b8956c", "#8a6a4e", "#c4aa82", "#7e5e44", "#a8865e"];
const mesaGeo = (seed: number, W: number, H: number, snow: boolean) => {
  const key = [seed, W.toFixed(2), H.toFixed(2), snow, "v2"].join(":");
  if (mesaCache[key]) return mesaCache[key];
  const bands = 5;
  const g = new THREE.CylinderGeometry(W * 0.74, W * 1.3, H, 48, 36, false);
  g.translate(0, H / 2, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const yn = y / H;
    if (r > 1e-3) {
      const a = Math.atan2(z, x);
      const ca = Math.cos(a), sa = Math.sin(a);
      const n = fbm2(ca * 1.4 + seed * 3.1 + 10, yn * 1.5 + sa * 1.4 + 10) * 0.7 + ridged(ca * 4 + 9 + seed, sa * 4 + yn * 0.8) * 0.3;
      const band = yn * bands, f = band - Math.floor(band);
      const ledge = (1 - THREE.MathUtils.smoothstep(f, 0.0, 0.25)) * THREE.MathUtils.smoothstep(f, 0.0, 0.05) * 0.06;
      const m = 0.8 + n * 0.4 + ledge;
      pos.setX(i, x * m); pos.setZ(i, z * m);
    }
    if (yn > 0.999) pos.setY(i, y + (fbm2(x * 0.25 + seed, z * 0.25) - 0.5) * 1.0);
  }
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const yc = pos.getY(i) / H;
    const bf = yc * bands + (vn2(pos.getX(i) * 0.3, pos.getZ(i) * 0.3) - 0.5) * 0.4;
    const b = Math.floor(bf), fr = bf - b;
    c.set(MESA_COLS[(((b + seed) % MESA_COLS.length) + MESA_COLS.length) % MESA_COLS.length])
      .lerp(c2.set(MESA_COLS[(((b + 1 + seed) % MESA_COLS.length) + MESA_COLS.length) % MESA_COLS.length]), THREE.MathUtils.smoothstep(fr, 0.65, 1) * 0.7);
    if (snow && yc > 0.84) c.lerp(c2.set("#f2f5fa"), THREE.MathUtils.smoothstep(yc, 0.84, 0.92));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return (mesaCache[key] = g);
};
// loose rock / boulder: subdivided icosphere displaced by 3D-ish noise (rounded, weathered, no hard facets)
const rockCache: Record<number, THREE.BufferGeometry> = {};
export const rockGeo = (seed: number) => {
  const k = Math.floor(seed) % 8;
  if (rockCache[k]) return rockCache[k];
  const g = new THREE.IcosahedronGeometry(1, 4);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm2(v.x * 1.3 + k * 7 + v.z * 0.7, v.y * 1.3 + k * 3) * 0.8 + vn2(v.x * 4 + v.y * 2 + k, v.z * 4) * 0.2;
    const flat = v.y < -0.2 ? 0.55 + 0.45 * (1 + v.y) : 1;            // flattened base, sits on the ground
    v.multiplyScalar((0.72 + n * 0.5) * 1).setY(v.y * flat * (0.75 + k * 0.03));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return (rockCache[k] = g);
};
export const CanyonEnv: React.FC<{ snow?: boolean; river?: boolean; bridge?: boolean; wallZ?: number }> = ({ snow = false, river = true, bridge = true, wallZ = -26 }) => {
  const t = useSec();
  const cols = ["#9c6a48", "#b98e62", "#cfae84", "#86603f", "#ad8257", "#70503a", "#c09a70"];
  return (
    <group>
      <SkyDome top="#2c6fcf" horizon="#e4ecf3" />
      <CloudField n={7} y={30} />
      {/* ledge with the road */}
      <CBox s={[160, 1, 12]} p={[0, -0.5, 0]} c="#9c7c5c" k="ground" />
      <Road w={6.5} sidewalk={false} z={1.5} />
      {/* the cliff wall behind: stacked strata, each set back a little */}
      <mesh geometry={cliffGeo(170, 13, 3, snow, cols)} position={[0, -0.2, wallZ + 1.2]} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} userData={{ surf: "stone" }} /></mesh>
      {/* loose rocks on the ledge + at the foot of the wall */}
      {Array.from({ length: 40 }).map((_, i) => <mesh geometry={rockGeo(i + 3)} key={"lr" + i} position={[-78 + i * 4 + hash(i + 31) * 3, 0.12, -6 - hash(i + 33) * 8]} rotation={[hash(i) * 3, hash(i + 1) * 3, 0]} scale={0.15 + hash(i + 35) * 0.35} castShadow receiveShadow><Cel k="stone" c={["#8f7458", "#7c6249", "#a88a66", "#6a5240"][i % 4]} /></mesh>)}
      {/* boulders + shrubs on the ledge */}
      {Array.from({ length: 16 }).map((_, i) => <mesh geometry={rockGeo(i + 3)} key={"bo" + i} position={[-70 + i * 9 + hash(i) * 4, 0.25, -4.5 - hash(i + 3) * 3]} scale={[0.6 + hash(i) * 0.9, 0.4 + hash(i + 1) * 0.6, 0.6 + hash(i + 2) * 0.6]} castShadow receiveShadow><Cel k="stone" c={["#8f7458", "#a88a66", "#7c6249"][i % 3]} /></mesh>)}
      {/* dry desert shrubs: clumps of small faceted tufts in olive / straw tones */}
      {Array.from({ length: 26 }).map((_, i) => <group key={"sh" + i} position={[-75 + i * 5.8 + hash(i + 8) * 3, 0.05, -3.2 - hash(i + 5) * 5]} scale={0.3 + hash(i) * 0.3}>
        {[0, 1, 2, 3].map((k2) => <mesh key={k2} position={[(hash(i * 4 + k2) - 0.5) * 1.2, 0.35 + hash(i + k2) * 0.25, (hash(i * 7 + k2) - 0.5) * 1.2]} scale={[0.55, 0.45 + hash(k2 + i) * 0.3, 0.55]} castShadow><icosahedronGeometry args={[1, 2]} /><Cel c={snow ? "#5f8a5a" : ["#9a8a52", "#8a7a46", "#a89a60", "#7a7040"][(i + k2) % 4]} k="fabric" /></mesh>)}
      </group>)}
      {/* far mesas / buttes: faceted, noise-displaced rock with strata ledges (no smooth cylinders) */}
      {Array.from({ length: 6 }).map((_, i) => {
        const W = 9 + hash(i) * 6, H = 14 + hash(i + 3) * 12;
        return (
          <mesh key={"m" + i} geometry={mesaGeo(i, W, H, snow)} position={[-70 + i * 28, 0, -70 - hash(i) * 30]} rotation={[0, hash(i + 9) * 3, 0]} scale={[1.6, 1, 1]} castShadow receiveShadow>
            <meshStandardMaterial vertexColors roughness={0.9} userData={{ surf: "stone" }} />
          </mesh>
        );
      })}
      {/* the drop in front + river far below with foam */}
      <CBox s={[160, 30, 1]} p={[0, -15.8, 5.6]} c="#7e6048" k="stone" />
      <mesh geometry={cliffGeo(170, 30, 7, false, cols)} position={[0, -30.6, 12.0]} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.92} userData={{ surf: "stone" }} /></mesh>
      {/* rock face below the ledge: jutting strata + boulders, so the drop is never a flat wall */}
      {Array.from({ length: 26 }).map((_, i) => <mesh geometry={rockGeo(i + 3)} key={"rf" + i} position={[-80 + i * 6.3 + hash(i + 2) * 3, -2 - hash(i + 4) * 22, 6.8 + hash(i + 6) * 1.4]} scale={[2.5 + hash(i) * 3, 1.2 + hash(i + 1) * 2.2, 1.4 + hash(i + 3)]} castShadow receiveShadow><Cel k="stone" c={["#866650", "#9c7a5a", "#735641", "#ae8e68"][i % 4]} /></mesh>)}
      {Array.from({ length: 14 }).map((_, i) => Math.abs(-70 + i * 10.5) <= 14 ? null : <mesh geometry={rockGeo(i + 3)} key={"eb" + i} position={[-70 + i * 10.5 + hash(i + 9) * 4, 0.2, 5.4 - hash(i + 1)]} scale={[0.5 + hash(i) * 0.7, 0.35 + hash(i + 2) * 0.4, 0.5 + hash(i + 4) * 0.5]} castShadow receiveShadow><Cel k="stone" c={["#8f7458", "#7a6250", "#a88a66"][i % 3]} /></mesh>)}
      {river ? <>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -30, 30]} receiveShadow><planeGeometry args={[200, 48]} /><Cel c="#3f8fc4" /></mesh>
        {Array.from({ length: 30 }).map((_, i) => <mesh key={"f" + i} rotation={[-Math.PI / 2, 0, 0]} position={[((hash(i) * 200 + t * 3) % 200) - 100, -29.9, 10 + hash(i + 7) * 40]} layers={LAYER_FX}><planeGeometry args={[2 + hash(i) * 3, 0.18]} /><meshBasicMaterial color="#f2f8ff" /></mesh>)}
      </> : null}
      {bridge ? <TrussBridge p={[-24, 0, 18]} len={26} /> : null}
      {Array.from({ length: 12 }).map((_, i) => <Tree key={"b" + i} p={[-60 + i * 11, 0, -4 - hash(i) * 2]} s={0.5 + hash(i) * 0.3} kind={snow ? "pine" : "round"} seed={i} />)}
    </group>
  );
};
export const TrussBridge: React.FC<{ p: V3; len?: number; rotY?: number }> = ({ p, len = 24, rotY = Math.PI / 2 }) => {
  const n = Math.round(len / 3);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <CBox s={[len, 0.4, 4]} p={[0, 0, 0]} c="#7d8088" />
      {[-1, 1].map((sd) => (
        <group key={sd} position={[0, 0, sd * 2]}>
          <CBox s={[len, 0.25, 0.25]} p={[0, 3, 0]} c="#c0392b" />
          <CBox s={[len, 0.25, 0.25]} p={[0, 0.3, 0]} c="#c0392b" />
          {Array.from({ length: n + 1 }).map((_, i) => <CBox key={i} s={[0.2, 2.8, 0.2]} p={[-len / 2 + i * (len / n), 1.65, 0]} c="#c0392b" />)}
          {Array.from({ length: n }).map((_, i) => <CBox key={"d" + i} s={[Math.hypot(len / n, 2.7), 0.18, 0.18]} p={[-len / 2 + (i + 0.5) * (len / n), 1.65, 0]} r={[0, 0, (i % 2 ? 1 : -1) * Math.atan2(2.7, len / n)]} c="#a83228" />)}
          {Array.from({ length: n * 3 }).map((_, i) => <mesh key={"r" + i} position={[-len / 2 + (i / 3) * (len / n), 3.14, 0.14]}><sphereGeometry args={[0.05, 6, 4]} /><Cel c="#6a1a14" /></mesh>)}
        </group>
      ))}
      {[-len / 2, len / 2].map((x) => <CBox key={x} s={[1.2, 30, 3]} p={[x, -15, 0]} c="#9a8a78" />)}
    </group>
  );
};
// 3) workshop interior: skirting, door, stairs + mezzanine, shelves with tins, pegboard with tools, benches, daylight
// the view out of the workshop windows (background depth plane): sky, a hazy hill line, rooftops, a brick chimney and
// trees, painted once into a wide strip; each window shows its own slice of it
const outsideTex = (() => { let t: THREE.CanvasTexture | null = null; return () => t ?? (t = (() => {
  const W = 1024, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#7fb2e6"); sky.addColorStop(0.62, "#d6e6f2"); sky.addColorStop(1, "#e9eef0");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 7; i++) { const x = r() * W, y = 20 + r() * 50; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 16, y - Math.sin(k) * 6, 26, 12, 0, 0, Math.PI * 2); g.fill(); } }
  g.fillStyle = "#b9cbc4"; g.beginPath(); g.moveTo(0, H * 0.66); for (let x = 0; x <= W; x += 16) g.lineTo(x, H * 0.62 - Math.sin(x * 0.009) * 14 - Math.sin(x * 0.023) * 6); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  for (let x = -10; x < W; x += 34 + r() * 40) {   // rooftops
    const w = 40 + r() * 60, h = 30 + r() * 46, y = H - h;
    g.fillStyle = ["#a9b4bf", "#b8b0a4", "#9eaab6", "#c2b6a2"][Math.floor(r() * 4)]; g.fillRect(x, y, w, h);
    g.fillStyle = ["#8a5a4a", "#7a8590", "#94604c"][Math.floor(r() * 3)];
    g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + w / 2, y - 14 - r() * 10); g.lineTo(x + w + 4, y); g.fill();
    g.fillStyle = "rgba(60,70,90,0.35)"; for (let k = 0; k < 3; k++) g.fillRect(x + 6 + k * (w / 3), y + 10, 7, 9);
  }
  g.fillStyle = "#9a5a44"; g.fillRect(610, 60, 16, 140); g.fillStyle = "#7a4636"; g.fillRect(606, 56, 24, 8);   // brick chimney
  g.fillStyle = "rgba(230,230,235,0.7)"; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(632 + k * 14, 46 - k * 6, 12 + k * 3, 8 + k * 2, 0, 0, Math.PI * 2); g.fill(); }
  for (let x = 20; x < W; x += 70 + r() * 90) {   // trees in front of the houses
    g.fillStyle = ["#6f9a5a", "#5f8a4e", "#7aa364"][Math.floor(r() * 3)];
    const y = H - 18 - r() * 16; g.beginPath(); g.ellipse(x, y, 18 + r() * 10, 22 + r() * 10, 0, 0, Math.PI * 2); g.fill();
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = THREE.RepeatWrapping; return tx;
})()); })();
const WindowView: React.FC<{ i: number }> = ({ i }) => {
  const tex = useMemo(() => { const t = outsideTex().clone(); t.needsUpdate = true; t.repeat.set(0.25, 1); t.offset.set(i * 0.25, 0); return t; }, [i]);
  return <>
    <mesh position={[0, 0, 0.0]}><planeGeometry args={[3.4, 3.0]} /><meshBasicMaterial map={tex} fog={false} /></mesh>
    {/* faint sheen of the glass over the view */}
    <mesh position={[0, 0, 0.012]} layers={LAYER_FX}><planeGeometry args={[3.4, 3.0]} /><meshBasicMaterial color="#e8f3ff" transparent opacity={0.12} depthWrite={false} fog={false} /></mesh>
  </>;
};
export const WorkshopEnv: React.FC<{ back?: number; clearCentre?: boolean; tidy?: boolean }> = ({ back = -9, clearCentre = false, tidy = false }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 40]} /><Cel c="#8c867c" k="concrete" rough={0.78} /></mesh>
    {[-4, 4].map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.005, 0]} layers={LAYER_FX}><planeGeometry args={[0.15, 30]} /><meshBasicMaterial color="#f2c230" /></mesh>)}
    {Array.from({ length: 12 }).map((_, i) => <mesh key={"sx" + i} rotation={[-Math.PI / 2, 0, 0]} position={[-27 + i * 5, 0.004, 0]} layers={LAYER_FX}><planeGeometry args={[0.03, 40]} /><meshBasicMaterial color="#9fa3aa" /></mesh>)}
    {Array.from({ length: 8 }).map((_, i) => <mesh key={"sz" + i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, back + 1 + i * 5]} layers={LAYER_FX}><planeGeometry args={[60, 0.03]} /><meshBasicMaterial color="#9fa3aa" /></mesh>)}
    {[[-1.5, 2], [2.6, -1.2], [-6, 4.5], [7, 3]].map(([x, z], i) => <mesh key={"oil" + i} rotation={[-Math.PI / 2, 0, i]} position={[x, 0.006, back + 9 + z]} scale={[1 + i * 0.3, 0.6 + i * 0.1, 1]} layers={LAYER_FX}><circleGeometry args={[0.5, 18]} /><meshBasicMaterial color="#7a7e88" transparent opacity={0.35} /></mesh>)}
    {/* back wall with skirting, windows + daylight shafts */}
    <CBox s={[40, 9, 0.4]} p={[0, 4.5, back]} c="#ddd2bd" k="plaster" />
    <CBox s={[40, 1.0, 0.5]} p={[0, 0.5, back + 0.05]} c="#6b7a8a" />
    {[-10, -4, 2, 8].map((x, wi) => (
      <group key={x} position={[x, 5.2, back + 0.22]}>
        <WindowView i={wi} />
        {[-0.85, 0.85].map((mx) => <CBox key={mx} s={[0.08, 3.0, 0.14]} p={[mx, 0, 0.02]} c="#f4efe2" />)}
        <CBox s={[3.4, 0.08, 0.14]} p={[0, 0.5, 0.02]} c="#f4efe2" />
        <CBox s={[3.6, 0.15, 0.2]} p={[0, -1.55, 0.05]} c="#f4efe2" />
        <CBox s={[0.12, 3.0, 0.14]} c="#f4efe2" />
        <mesh position={[1.2, -3.0, 2.5]} rotation={[-0.75, 0, 0.15]} layers={LAYER_FX}><planeGeometry args={[3.2, 7]} /><meshBasicMaterial color="#fff6dc" transparent opacity={0.12} depthWrite={false} /></mesh>
      </group>
    ))}
    {/* side wall with skirting + door */}
    <CBox s={[0.4, 9, 30]} p={[-15, 4.5, back + 15]} c="#e0d6c2" k="plaster" />
    <CBox s={[0.5, 1.0, 30]} p={[-14.95, 0.5, back + 15]} c="#6b7a8a" />
    <CBox s={[0.12, 3.2, 1.6]} p={[-14.75, 1.6, back + 4]} c="#3f6fae" />
    {/* pegboard with tool silhouettes painted behind real tools */}
    <group position={[-7.5, 2.6, back + 0.25]}>
      <CBox s={[5, 2.4, 0.06]} c="#c9a77a" />
      {/* open-end spanners (C head = half torus) */}
      {[[-1.9, 0.9], [-1.5, 0.7]].map(([x, L], i) => <group key={"sp" + i} position={[x, 0, 0.07]}>
        <CBox s={[0.1, L, 0.03]} c="#9aa2ae" />
        {[1, -1].map((e) => <mesh key={e} position={[0, (e * L) / 2 + e * 0.05, 0]} rotation={[0, 0, e > 0 ? 0 : Math.PI]}><torusGeometry args={[0.09, 0.035, 6, 14, Math.PI * 1.3]} /><Cel c="#9aa2ae" /></mesh>)}
      </group>)}
      {/* hammer */}
      <group position={[-0.7, -0.05, 0.07]}><CBox s={[0.08, 0.9, 0.04]} c="#8a5a3a" /><CBox s={[0.42, 0.13, 0.08]} p={[0, 0.48, 0]} c="#3a3f4a" /></group>
      {/* screwdrivers */}
      {[[0.1, "#c0392b"], [0.5, "#f2c230"], [0.9, "#2f6fbf"]].map(([x, c], i) => <group key={"sd" + i} position={[x as number, 0, 0.07]}>
        <mesh position={[0, 0.25, 0]}><capsuleGeometry args={[0.07, 0.25, 4, 10]} /><Cel c={c as string} /></mesh>
        <CCyl r={0.018} h={0.5} p={[0, -0.18, 0]} c="#cfd3da" />
      </group>)}
      {/* pliers */}
      <group position={[1.6, 0, 0.07]}>
        {[-1, 1].map((sd) => <CBox key={sd} s={[0.06, 0.75, 0.03]} p={[sd * 0.07, -0.15, 0]} r={[0, 0, sd * 0.12]} c="#c0392b" />)}
        <CBox s={[0.16, 0.25, 0.04]} p={[0, 0.32, 0]} c="#9aa2ae" />
      </group>
    </group>
    {/* shelves with tins */}
    <group position={[9.5, 0, back + 0.8]}>
      {[0.9, 1.9, 2.9].map((y) => <CBox key={y} s={[4, 0.08, 0.9]} p={[0, y, 0]} c="#8a5a3a" k="wood" />)}
      {[-1.95, 1.95].map((x) => <CBox key={x} s={[0.08, 3.2, 0.9]} p={[x, 1.6, 0]} c="#6a4a2e" k="wood" />)}
      {Array.from({ length: 15 }).map((_, i) => <CCyl key={i} r={0.18} h={0.4} p={[-1.6 + (i % 5) * 0.8, 1.14 + Math.floor(i / 5), 0]} c={["#d0322a", "#3f6fae", "#f2c230", "#4f8a3c", "#e6e6e6"][i % 5]} />)}
    </group>
    {/* stairs to a mezzanine on the right */}
    <group position={[14, 0, back + 6]}>
      {Array.from({ length: 10 }).map((_, i) => <CBox key={i} s={[2.2, 0.3, 0.6]} p={[0, 0.15 + i * 0.4, -i * 0.5]} c="#9aa2ae" />)}
      <CBox s={[2.2, 0.3, 6]} p={[0, 4.2, -7.5]} c="#9aa2ae" />
      <CBox s={[0.08, 1.0, 5.5]} p={[-1.1, 4.8, -7.5]} c="#c0392b" />
    </group>
    {/* work benches */}
    {[[-8, back + 3.2], [6, back + 3.4]].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <CBox s={[4, 0.14, 1.4]} p={[0, 1.0, 0]} c="#8a5a3a" k="wood" />
        {[-1.8, 1.8].flatMap((lx) => [-0.6, 0.6].map((lz) => <CBox key={lx + ":" + lz} s={[0.12, 1.0, 0.12]} p={[lx, 0.5, lz]} c="#3a4250" />))}
        <CBox s={[0.5, 0.3, 0.4]} p={[1.2, 1.25, 0]} c="#c0392b" />
      </group>
    ))}
    {/* roller door (open) on the left of the back wall, outside: sky + a tree */}
    <group position={[-12, 0, back + 0.1]}>
      <CBox s={[4.4, 4.6, 0.1]} p={[0, 2.3, -0.3]} c="#9fd0f4" e="#b8e0ff" ei={0.4} />
      <mesh position={[0.6, 1.4, -0.25]} scale={[1.2, 1.4, 0.2]}><icosahedronGeometry args={[1, 1]} /><Cel c="#5fa046" /></mesh>
      {Array.from({ length: 6 }).map((_, i) => <CBox key={i} s={[4.6, 0.12, 0.2]} p={[0, 4.75 + i * 0.13, 0]} c="#9aa2ae" />)}
      {[-2.3, 2.3].map((x) => <CBox key={x} s={[0.25, 5.4, 0.3]} p={[x, 2.7, 0]} c="#6b7a8a" />)}
    </group>
    {clearCentre ? null : <>
    {/* two-post car lift: posts, solid top beam, swing arms with rubber pads */}
    <group position={[0, 0, back + 5.5]}>
      {[-2.2, 2.2].map((x) => <group key={x}>
        <CBox s={[0.42, 4.3, 0.42]} p={[x, 2.15, 0]} c="#2f6fbf" />
        <CBox s={[0.8, 0.18, 0.8]} p={[x, 0.09, 0]} c="#2a2f3a" />
        <CBox s={[0.3, 0.5, 0.5]} p={[x * 0.9, 0.55, 0]} c="#3a4250" />
        {[-1, 1].map((sd) => <group key={sd} position={[x * 0.9, 0.42, 0]} rotation={[0, sd * (x > 0 ? 0.5 : -0.5) + (x > 0 ? Math.PI : 0), 0]}>
          <CBox s={[1.5, 0.1, 0.16]} p={[0.75, 0, 0]} c="#f2c230" />
          <CBox s={[0.8, 0.1, 0.12]} p={[1.3, 0.02, 0]} c="#e0b020" />
          <CCyl r={0.12} h={0.1} p={[1.65, 0.1, 0]} c="#1e1e24" />
        </group>)}
      </group>)}
      <CBox s={[4.9, 0.42, 0.46]} p={[0, 4.2, 0]} c="#2f6fbf" />
      <CBox s={[4.2, 0.08, 0.1]} p={[0, 3.9, 0.2]} c="#1e1e24" />
    </group>
    </>}
    {/* red tool cabinet, tyre stack, oil drums, compressor + hose reel, wall clock, posters */}
    <group position={[-3.2, 0, back + 1.0]}>
      <CBox s={[1.6, 1.1, 0.7]} p={[0, 0.65, 0]} c="#c0392b" />
      {[0.35, 0.6, 0.85, 1.05].map((y) => <CBox key={y} s={[1.5, 0.02, 0.02]} p={[0, y, 0.36]} c="#7a1a14" />)}
      {[-0.6, 0.6].flatMap((x) => [-0.25, 0.25].map((z) => <CCyl key={x + ":" + z} r={0.07} h={0.08} p={[x, 0.05, z]} c="#1e1e24" />))}
    </group>
    <group position={[12.5, 0, back + 3.6]}>{[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 0.16 + i * 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.45, 0.16, 10, 24]} /><Cel c="#26262e" k="rubber" rough={0.9} /></mesh>)}</group>
    {[[11.2, "#2f6fbf"], [12.0, "#c0392b"], [11.6, "#3f7a5a"]].map(([x, c], i) => <group key={"dr" + i} position={[x as number, 0, back + 1.4 + (i === 2 ? 0.7 : 0)]}><CCyl r={0.33} h={0.95} p={[0, 0.48, 0]} c={c as string} /><CCyl r={0.335} h={0.04} p={[0, 0.3, 0]} c="#1e1e24" /><CCyl r={0.335} h={0.04} p={[0, 0.66, 0]} c="#1e1e24" /></group>)}
    <group position={[-12.6, 0, back + 6]}><CCyl r={0.35} h={1.2} p={[0, 0.5, 0]} rot={[0, 0, Math.PI / 2]} c="#c0392b" /><CBox s={[0.5, 0.4, 0.4]} p={[0, 1.25, 0]} c="#3a4250" /><mesh position={[0.6, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.25, 0.06, 8, 20]} /><Cel c="#f2c230" /></mesh></group>
    <group position={[3.5, 6.2, back + 0.25]}><CCyl r={0.45} h={0.08} rot={[Math.PI / 2, 0, 0]} c="#f4f4f0" /><CBox s={[0.04, 0.32, 0.02]} p={[0, 0.12, 0.06]} c="#1e1e24" /><CBox s={[0.24, 0.04, 0.02]} p={[0.1, 0, 0.06]} c="#1e1e24" /></group>
    {[[-1.0, "#f2c230"], [6.0, "#2f6fbf"]].map(([x, c], i) => <group key={"po" + i} position={[x as number, 2.6, back + 0.23]}>
      <CBox s={[1.4, 1.9, 0.03]} c="#f4f4f0" />
      <CBox s={[1.2, 1.1, 0.03]} p={[0, 0.25, 0.01]} c={c as string} />
      {i === 0
        ? <group position={[0, 0.25, 0.04]}><mesh><torusGeometry args={[0.26, 0.07, 8, 24]} /><Cel c="#1e1e24" /></mesh>{Array.from({ length: 8 }).map((_, k2) => <mesh key={k2} position={[Math.cos((k2 / 8) * TAU) * 0.36, Math.sin((k2 / 8) * TAU) * 0.36, 0]} rotation={[0, 0, (k2 / 8) * TAU]}><boxGeometry args={[0.12, 0.1, 0.03]} /><Cel c="#1e1e24" /></mesh>)}</group>
        : <group position={[0, 0.25, 0.04]}><mesh><torusGeometry args={[0.3, 0.09, 8, 24]} /><Cel c="#1e1e24" /></mesh><mesh><circleGeometry args={[0.13, 20]} /><Cel c="#f4f4f0" /></mesh></group>}
      {[0, 1, 2].map((k2) => <CBox key={k2} s={[1.0 - k2 * 0.2, 0.06, 0.02]} p={[0, -0.5 - k2 * 0.13, 0.02]} c="#9aa2ae" />)}
    </group>)}
    {/* ceiling beams + hanging lamps */}
    {/* no beam on the centre line: in 9:16 it read as a dark post dropping into the subject */}
    {[-9, 9].map((x) => <CBox key={x} s={[0.4, 0.5, 30]} p={[x, 8.6, back + 15]} c="#5a6474" k="metal" />)}
    {[-6, 6].map((x) => <group key={"lamp" + x} position={[x, 7.2, back + 6]}><CCyl r={0.02} h={1.6} p={[0, 0.8, 0]} c="#2a2a30" /><mesh rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.55, 0.45, 20, 1, true]} /><Cel c="#3f6fae" side={THREE.DoubleSide} k="metal" /></mesh><GlowBulb p={[0, -0.12, 0]} r={0.16} intensity={16} dist={13} /></group>)}
    {/* middle ground: a hatchback up on the lift, tool trolley, pallets + crates, cones, a hose on the floor */}
    {clearCentre ? null : <Car pos={[0, 0.62, back + 5.5]} rotY={Math.PI / 2} model="hatch" color="#3f6fae" />}
    {/* `tidy`: trolley + crates removed (close car shots where they only appear as blurred blocks at the frame edge) */}
    {tidy ? null : <>
    <group position={[4.6, 0, back + 8.2]} rotation={[0, -0.4, 0]}>
      <CBox s={[1.2, 0.9, 0.6]} p={[0, 0.65, 0]} c="#c0392b" />
      {[0.4, 0.62, 0.84].map((y) => <CBox key={y} s={[1.1, 0.03, 0.02]} p={[0, y, 0.31]} c="#d8dce4" k="metal" />)}
      <CBox s={[1.3, 0.06, 0.7]} p={[0, 1.13, 0]} c="#3a4250" k="metal" />
      {[-0.5, 0.5].flatMap((x) => [-0.22, 0.22].map((z) => <CCyl key={x + ":" + z} r={0.08} h={0.06} p={[x, 0.08, z]} rot={[Math.PI / 2, 0, 0]} c="#1e1e24" k="rubber" />))}
      <CBox s={[0.5, 0.12, 0.25]} p={[-0.2, 1.22, 0]} c="#f2c230" />
    </group>
    <group position={[-7.2, 0, back + 8.6]} rotation={[0, 0.25, 0]}>
      {[0, 1].map((i) => <group key={i} position={[0, i * 0.16, 0]}>{[-0.5, 0, 0.5].map((z) => <CBox key={z} s={[1.2, 0.1, 0.18]} p={[0, 0.05, z]} c="#b08a5a" k="wood" />)}<CBox s={[0.12, 0.06, 1.2]} p={[-0.5, 0.12, 0]} c="#9a7448" k="wood" /><CBox s={[0.12, 0.06, 1.2]} p={[0.5, 0.12, 0]} c="#9a7448" k="wood" /></group>)}
      <CBox s={[1.0, 0.8, 0.9]} p={[0, 0.72, 0]} c="#c49a62" k="wood" />
      <CBox s={[0.7, 0.55, 0.6]} p={[0.1, 1.4, 0.05]} r={[0, 0.3, 0]} c="#b78c55" k="wood" />
    </group>
    </>}
    {[[-4.8, back + 10.5], [5.6, back + 11.2], [8.2, back + 9.5]].map(([x, z], i) => <group key={"cone" + i} position={[x, 0, z]}><CBox s={[0.5, 0.05, 0.5]} p={[0, 0.025, 0]} c="#e0562a" k="rubber" /><CCyl r={0.04} r2={0.2} h={0.6} p={[0, 0.33, 0]} c="#ef6a2a" seg={16} k="rubber" /><CCyl r={0.115} r2={0.15} h={0.1} p={[0, 0.3, 0]} c="#f4f4f0" seg={16} /></group>)}
    <mesh position={[-2.4, 0.04, back + 9.5]} rotation={[-Math.PI / 2, 0, 0.4]}><torusGeometry args={[0.7, 0.035, 8, 40]} /><Cel c="#f2c230" k="rubber" /></mesh>
  </group>
);
// 4) the sea: bright water with sparkle + foam, a far coast
// ---- sea depth planes: far headland + lighthouse and islands (background), sail boats (middle), buoy + gulls (foreground)
const seaRockGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => g ?? (g = (() => {
  const geo = new THREE.SphereGeometry(1, 48, 24, 0, TAU, 0, Math.PI / 2);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.16 * Math.sin(x * 5.1 + z * 3.3) + 0.09 * Math.sin(x * 11.7 - z * 8.2) + 0.05 * Math.sin(y * 17 + x * 9);
    p.setXYZ(i, x * n, y * (0.85 + 0.3 * Math.max(0, n - 1) * 3), z * n);
  }
  geo.computeVertexNormals(); return geo; })()); })();
const Headland: React.FC<{ p: V3; s: V3; c?: string; grass?: string; light?: boolean }> = ({ p, s, c = "#8d7a66", grass = "#7fa05e", light = false }) => (
  <group position={p}>
    <mesh geometry={seaRockGeo()} scale={s} receiveShadow castShadow><Cel c={c} k="stone" /></mesh>
    <mesh geometry={seaRockGeo()} scale={[s[0] * 0.86, s[1] * 0.18, s[2] * 0.86]} position={[0, s[1] * 0.86, 0]}><Cel c={grass} k="paint" /></mesh>
    {light ? <group position={[s[0] * 0.3, s[1] * 0.92, 0]}>
      {[0, 1, 2, 3].map((i) => <CCyl key={i} r={1.05 - i * 0.07} r2={0.98 - i * 0.07} h={1.6} p={[0, 0.8 + i * 1.6, 0]} c={i % 2 ? "#c0392b" : "#f4f2ea"} />)}
      <CCyl r={0.8} h={0.9} p={[0, 7.0, 0]} c="#f6e6a8" e="#ffe9a0" ei={0.6} />
      <mesh position={[0, 7.9, 0]}><coneGeometry args={[0.95, 0.9, 16]} /><Cel c="#2f3440" /></mesh>
      <CBox s={[3.2, 1.6, 2.2]} p={[-2.2, 0.8, 0.4]} c="#f1e9d8" />
      <mesh position={[-2.2, 1.9, 0.4]} rotation={[0, 0, 0]}><coneGeometry args={[2.0, 0.8, 4]} /><Cel c="#a8483a" /></mesh>
    </group> : null}
  </group>
);
const SailBoat: React.FC<{ p: V3; s?: number; rotY?: number; sail?: string; hull?: string; ph?: number }> = ({ p, s = 1, rotY = 0, sail = "#f4f2ea", hull = "#f4f2ea", ph = 0 }) => {
  const t = useSec();
  return (
    <group position={[p[0], p[1] + Math.sin(t * 1.3 + ph) * 0.06, p[2]]} rotation={[Math.sin(t * 1.1 + ph) * 0.04, rotY, Math.sin(t * 0.9 + ph) * 0.05]} scale={s}>
      <mesh position={[0, 0.25, 0]} scale={[2.2, 0.5, 0.7]} castShadow><sphereGeometry args={[1, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2]} /><Cel c={hull} k="gloss" /></mesh>
      <CBox s={[4.2, 0.08, 1.2]} p={[0, 0.27, 0]} c="#b98a5a" k="wood" />
      <CCyl r={0.05} h={5.2} p={[0.2, 2.8, 0]} c="#d8dce4" metal={0.8} />
      <mesh position={[0.25, 2.9, 0]}><shapeGeometry args={[(() => { const sh = new THREE.Shape(); sh.moveTo(0, -2.3); sh.lineTo(0, 2.4); sh.quadraticCurveTo(-1.0, 0, -1.9, -2.3); sh.closePath(); return sh; })()]} /><Cel c={sail} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0.15, 2.4, 0]}><shapeGeometry args={[(() => { const sh = new THREE.Shape(); sh.moveTo(0, 2.6); sh.lineTo(1.7, -1.9); sh.lineTo(0, -1.7); sh.closePath(); return sh; })()]} /><Cel c={sail} side={THREE.DoubleSide} /></mesh>
    </group>
  );
};
export const Buoy: React.FC<{ p: V3; c?: string }> = ({ p, c = "#d0322a" }) => {
  const t = useSec();
  return (
    <group position={[p[0], p[1] + Math.sin(t * 1.7) * 0.08, p[2]]} rotation={[Math.sin(t * 1.3) * 0.08, 0, Math.sin(t * 1.1 + 1) * 0.1]}>
      <mesh position={[0, 0, 0]}><sphereGeometry args={[0.75, 24, 12, 0, TAU, 0, Math.PI / 2]} /><Cel c={c} k="paint" /></mesh>
      <CCyl r={0.5} r2={0.2} h={1.6} p={[0, 1.0, 0]} c={c} k="paint" />
      <CCyl r={0.36} h={0.24} p={[0, 0.9, 0]} c="#f4f2ea" />
      <CCyl r={0.12} h={0.3} p={[0, 1.95, 0]} c="#ffe08a" e="#ffd060" ei={0.5} />
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={LAYER_FX}><ringGeometry args={[0.78, 1.15 + Math.sin(t * 2) * 0.08, 32]} /><meshBasicMaterial color="#e8f4ff" transparent opacity={0.6} /></mesh>
    </group>
  );
};
export const Gulls: React.FC<{ c: V3; n?: number; r?: number }> = ({ c, n = 4, r = 5 }) => {
  const t = useSec();
  return <>{Array.from({ length: n }).map((_, i) => {
    const a = t * (0.35 + hash(i) * 0.15) + i * 1.7, fl = Math.sin(t * 7 + i * 2) * 0.5;
    return <group key={i} position={[c[0] + Math.cos(a) * r * (0.7 + hash(i + 3) * 0.6), c[1] + Math.sin(t * 0.8 + i) * 0.6 + hash(i + 5) * 2, c[2] + Math.sin(a) * r * 0.5]} rotation={[0, -a, 0]} scale={1.0}>
      <CBox s={[0.7, 0.16, 0.16]} c="#f4f4f2" />
      {[-1, 1].map((sd) => <mesh key={sd} position={[0, 0.05, sd * 0.45]} rotation={[sd * (0.3 + fl), 0, 0]}><boxGeometry args={[0.32, 0.03, 0.9]} /><Cel c="#e8eaee" /></mesh>)}
    </group>;
  })}</>;
};
export const SeaEnv: React.FC<{ coast?: boolean }> = ({ coast = true }) => {
  const t = useSec();
  return (
    <group>
      <SkyDome top="#2a6ccc" horizon="#e2ebf3" />
      <CloudField n={9} y={16} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]} receiveShadow><planeGeometry args={[600, 600]} /><Cel c="#2f86c4" /></mesh>
      {Array.from({ length: 60 }).map((_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[(hash(i) - 0.5) * 120 + Math.sin(t * 0.5 + i) * 0.6, -0.2, -4 - hash(i + 3) * 80]} layers={LAYER_FX}><planeGeometry args={[1.2 + hash(i + 9) * 2.5, 0.09]} /><meshBasicMaterial color={i % 3 ? "#e8f4ff" : "#9fd0f4"} /></mesh>)}
      {coast ? <Hills z={-160} n={10} colors={["#8fb87a", "#a7c48e", "#9cb8a8"]} y={-0.25} /> : null}
      {/* background: a headland with a lighthouse and two islands, close enough to read through the haze */}
      {coast ? <>
        <Headland p={[-46, -0.6, -92]} s={[30, 14, 16]} light />
        <Headland p={[38, -0.6, -118]} s={[24, 9, 12]} c="#94826c" />
        <Headland p={[6, -0.6, -150]} s={[40, 7, 14]} c="#9a8a78" grass="#8aa874" />
      </> : null}
      {/* middle: a few sail boats between the liner and the coast */}
      <SailBoat p={[-22, -0.2, -38]} s={1.1} rotY={0.4} ph={0} />
      <SailBoat p={[18, -0.2, -52]} s={1.0} rotY={-0.6} sail="#f2c14e" ph={1.3} />
      <SailBoat p={[-6, -0.2, -64]} s={0.9} rotY={2.6} sail="#e8f0f8" hull="#2f6fbf" ph={2.1} />
    </group>
  );
};
// 5) open sky (for aircraft): sky dome, cloud decks below and above, patchwork fields far below
// value noise for terrain (JS side)
const vn2 = (x: number, z: number) => {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const h = (a: number, b: number) => hash(a * 157.31 + b * 311.7 + 0.5);
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return (h(xi, zi) * (1 - u) + h(xi + 1, zi) * u) * (1 - v) + (h(xi, zi + 1) * (1 - u) + h(xi + 1, zi + 1) * u) * v;
};
const fbm2 = (x: number, z: number) => vn2(x, z) * 0.55 + vn2(x * 2.1 + 5, z * 2.1 + 3) * 0.28 + vn2(x * 4.3 + 9, z * 4.3 + 1) * 0.17;
/** gentle rolling relief (metres above groundY) */
export const terrainH = (x: number, z: number) => (fbm2(x / 70, z / 70) - 0.5) * 16 + (fbm2(x / 22 + 40, z / 22) - 0.5) * 3;
// organic field pattern: Voronoi cells on a domain-warped plane (irregular, curved hedgerows, no chessboard), a sinuous
// river and two dirt farm tracks. Every query is pure JS so trees / farms can be placed against it.
const FIELD = 30;
export const riverX = (z: number) => 34 * Math.sin(z / 55 + 0.6) + 12 * Math.sin(z / 21 + 2.0) - 18;
const trackZ = (x: number) => -40 + 18 * Math.sin(x / 47 + 1.3) + 6 * Math.sin(x / 17);
const trackX = (z: number) => 70 + 14 * Math.sin(z / 39 + 0.4);
const plotOf = (x: number, z: number) => {
  const wx = x + (fbm2(x / 40 + 11, z / 40) - 0.5) * 22, wz = z + (fbm2(x / 40, z / 40 + 7) - 0.5) * 22;
  const gx = Math.floor(wx / FIELD), gz = Math.floor(wz / FIELD);
  let d1 = 1e9, d2 = 1e9, id = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const cx = gx + i, cz = gz + j;
    const px = (cx + 0.15 + hash(cx * 71 + cz * 13) * 0.7) * FIELD, pz = (cz + 0.15 + hash(cx * 29 + cz * 53 + 7) * 0.7) * FIELD;
    const d = Math.hypot(wx - px, wz - pz);
    if (d < d1) { d2 = d1; d1 = d; id = cx * 1000 + cz; } else if (d < d2) d2 = d;
  }
  const r = hash(id * 0.37 + 3);
  const river = Math.abs(x - riverX(z));
  const track = Math.min(Math.abs(z - trackZ(x)), Math.abs(x - trackX(z)));
  const edge = d2 - d1 < 1.6;
  const kind = r < 0.2 ? "forest" : r < 0.36 ? "wheat" : r < 0.5 ? "plough" : r < 0.68 ? "green" : r < 0.86 ? "meadow" : "rape";
  const ang = hash(id + 9) * Math.PI;
  return { kind, edge, u: x * Math.cos(ang) + z * Math.sin(ang), v: -x * Math.sin(ang) + z * Math.cos(ang), r, river, track };
};
const PLOT_COL: Record<string, [string, string]> = {
  forest: ["#2f5a2a", "#3a6630"], wheat: ["#d6b860", "#c9a64a"], plough: ["#8a6a4a", "#755a3c"],
  green: ["#6fa844", "#5f9a38"], meadow: ["#8fbf5a", "#7cb04e"], rape: ["#d9cf4a", "#c8c042"],
};
export const ReliefTerrain: React.FC<{ y?: number; w?: number; d?: number; z0?: number }> = ({ y = -80, w = 420, d = 300, z0 = -70 }) => {
  const { geo, pines, broad, farms } = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d, 200, 150);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, z0);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color(), c2 = new THREE.Color(), hedge = new THREE.Color("#2f5a2a");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const P = plotOf(x, z);
      const carve = 2.6 * (1 - Math.min(1, Math.max(0, (P.river - 4) / 6)));
      pos.setY(i, terrainH(x, z) - carve + (P.edge && P.river > 9 && P.track > 2.5 ? 0.6 : 0) - (P.track < 2 ? 0.15 : 0));
      const [a, b] = PLOT_COL[P.kind];
      c.set(a); c2.set(b);
      // crop rows / mowing stripes inside each plot, at each field's own angle = the plot "texture"
      const rows = P.kind === "forest" ? fbm2(x / 3, z / 3) : 0.5 + 0.5 * Math.sin(P.u * (P.kind === "plough" ? 2.6 : 1.3));
      c.lerp(c2, rows * 0.75);
      c.multiplyScalar(0.9 + fbm2(x / 9, z / 9) * 0.2);
      if (P.edge) c.copy(hedge);
      if (P.track < 2.2) c.set("#b49a6c").multiplyScalar(0.92 + fbm2(x / 2, z / 2) * 0.16);
      if (P.river < 9) c.lerp(new THREE.Color("#6f7a4a"), Math.min(1, (9 - P.river) / 4));   // muddy banks
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    // trees: dense pine stands in the forest plots, a few broadleaf trees along the hedges
    const pines: [number, number, number, number][] = [], broad: [number, number, number, number][] = [];
    for (let i = 0; i < 5200 && pines.length < 1400; i++) {
      const x = (hash(i * 3 + 1) - 0.5) * w * 0.96, z = z0 + (hash(i * 7 + 2) - 0.5) * d * 0.96;
      const P = plotOf(x, z);
      if (P.kind === "forest" && !P.edge && P.river > 10 && P.track > 3) pines.push([x, terrainH(x, z), z, 0.5 + hash(i + 11) * 1.3]);
    }
    for (let i = 0; i < 9000 && broad.length < 260; i++) {
      const x = (hash(i * 5 + 3) - 0.5) * w * 0.96, z = z0 + (hash(i * 11 + 4) - 0.5) * d * 0.96;
      const P = plotOf(x, z);
      if ((P.edge || (P.river > 7 && P.river < 11)) && P.kind !== "forest" && P.track > 3 && hash(i + 77) < 0.5) broad.push([x, terrainH(x, z) + 0.6, z, 0.5 + hash(i + 13) * 0.9]);
    }
    const farms: [number, number, number, number][] = [];
    for (let i = 0; i < 400 && farms.length < 12; i++) {
      const x = (hash(i + 40) - 0.5) * w * 0.8, z = z0 + (hash(i + 41) - 0.5) * d * 0.8;
      const P = plotOf(x, z);
      if (P.kind === "meadow" && !P.edge && P.river > 14 && P.track > 6) farms.push([x, terrainH(x, z), z, hash(i + 3) * TAU]);
    }
    return { geo: g, pines, broad, farms };
  }, [w, d, z0]);
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={geo} receiveShadow userData={{ noCast: true }}><meshStandardMaterial vertexColors roughness={0.95} userData={{ surf: "ground" }} /></mesh>
      <River z0={z0} d={d} />
      <Pines list={pines} />
      <BroadTrees list={broad} />
      {farms.map(([x, h, z, r], i) => (
        <group key={i} position={[x, h, z]} rotation={[0, r, 0]}>
          <CBox s={[6, 4, 9]} p={[0, 2, 0]} c="#e8dcc4" k="plaster" />
          <mesh position={[0, 4, 0]} geometry={farmRoof()} castShadow><Cel c="#b5442e" k="paint" /></mesh>
          <CBox s={[4, 3, 5]} p={[6, 1.5, 2]} c="#8a6a4a" k="wood" />
        </group>
      ))}
    </group>
  );
};
// river: a ribbon following riverX(z) just under the bank tops, glossy water with a sky reflection
const River: React.FC<{ z0: number; d: number }> = ({ z0, d }) => {
  const geo = useMemo(() => {
    const n = 160, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const z = z0 - d / 2 + (d * i) / n, x = riverX(z);
      const y = terrainH(x, z) - 1.6;
      const dx = riverX(z + 0.5) - riverX(z - 0.5), L = Math.hypot(dx, 1), nx = 1 / L, nz = -dx / L;
      const w = 5.2 + 1.2 * Math.sin(z / 13);
      pos.push(x - nx * w, y, z - nz * w, x + nx * w, y, z + nz * w);
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, [z0, d]);
  return <mesh geometry={geo} receiveShadow userData={{ noCast: true }}><meshPhysicalMaterial color="#3f86b8" roughness={0.06} metalness={0.15} clearcoat={1} envMapIntensity={1.6} side={THREE.DoubleSide} userData={{ surf: "none" }} /></mesh>;
};
let _farmRoof: THREE.BufferGeometry | null = null;
const farmRoof = () => (_farmRoof ??= gableGeo(6, 9, 2.4, 0.4));
// instanced stylised pines: trunk + two stacked cones, varied height / tint
const Pines: React.FC<{ list: [number, number, number, number][] }> = ({ list }) => {
  const meshes = useMemo(() => {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 6).translate(0, 1.1, 0), new THREE.MeshStandardMaterial({ color: "#5a3e2a", roughness: 0.9 }), list.length);
    const low = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 4.6, 8).translate(0, 3.9, 0), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }), list.length);
    const high = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 3.6, 8).translate(0, 6.6, 0), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }), list.length);
    (low.material as THREE.MeshStandardMaterial).userData.surf = "fabric";
    (high.material as THREE.MeshStandardMaterial).userData.surf = "fabric";
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach(([x, y, z, s], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i) * TAU);
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * (0.9 + hash(i + 5) * 0.4), s));
      trunk.setMatrixAt(i, m); low.setMatrixAt(i, m); high.setMatrixAt(i, m);
      c.set(["#2f6a34", "#26582c", "#3a7a3c", "#2c5f3a"][i % 4]).multiplyScalar(0.85 + hash(i + 9) * 0.3);
      low.setColorAt(i, c); high.setColorAt(i, c.clone().multiplyScalar(1.12));
    });
    [trunk, low, high].forEach((x) => { x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; });
    return [trunk, low, high];
  }, [list]);
  return <>{meshes.map((x, i) => <primitive key={i} object={x} />)}</>;
};
const BroadTrees: React.FC<{ list: [number, number, number, number][] }> = ({ list }) => {
  const meshes = useMemo(() => {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 2.4, 6).translate(0, 1.2, 0), new THREE.MeshStandardMaterial({ color: "#5a3e2a", roughness: 0.9 }), list.length);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.4, 1).translate(0, 3.8, 0), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, flatShading: true }), list.length);
    (crown.material as THREE.MeshStandardMaterial).userData.surf = "fabric";
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach(([x, y, z, s], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i) * TAU);
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s));
      trunk.setMatrixAt(i, m); crown.setMatrixAt(i, m);
      crown.setColorAt(i, c.set(["#4f8a3c", "#5f9a40", "#3f7a34"][i % 3]));
    });
    [trunk, crown].forEach((x) => { x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; });
    return [trunk, crown];
  }, [list]);
  return <>{meshes.map((x, i) => <primitive key={i} object={x} />)}</>;
};
export const SkyEnv: React.FC<{ groundY?: number }> = ({ groundY = -80 }) => (
  <group>
    <SkyDome top="#1658c0" horizon="#cddff0" bottom="#cfe0d0" />
    <CloudField n={12} y={-14} spread={150} depth={[-12, -110]} drift={2.2} s={3.4} seed={5} />
    <CloudField n={6} y={18} spread={150} depth={[-30, -130]} drift={1.2} s={2.6} seed={11} />
    <CloudField n={9} y={-40} spread={180} depth={[-20, -140]} drift={1.6} s={1.8} seed={23} />
    <ReliefTerrain y={groundY} />
  </group>
);

// ======================================================================================
// VEHICLES
// ======================================================================================
type P2 = [number, number];
const interp = (pts: P2[], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let k = 1; k < pts.length; k++) if (x <= pts[k][0]) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k]; return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-6, x1 - x0); }
  return pts[pts.length - 1][1];
};
const smooth = (a: number[], passes = 3) => { let v = a.slice(); for (let p = 0; p < passes; p++) v = v.map((y, k) => (k === 0 || k === v.length - 1 ? y : 0.25 * v[k - 1] + 0.5 * y + 0.25 * v[k + 1])); return v; };
const spow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
// loft a rounded section (superellipse, exponent n) along X. Stations: x, bottom, top, half-width at bottom / top.
export const loftGeo = (st: { x: number; b: number; t: number; wb: number; wt: number }[], n: number, radial = 36, flatBottom = true) => {
  const pos: number[] = [], idx: number[] = [];
  st.forEach((S) => {
    const yc = (S.t + S.b) / 2, hh = (S.t - S.b) / 2;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU, c = Math.cos(a), sn = Math.sin(a);
      const e = 2 / (sn < 0 && flatBottom ? n * 1.8 : n);
      const y = yc + hh * spow(sn, e);
      const k = (y - S.b) / Math.max(1e-6, S.t - S.b);
      pos.push(S.x, y, (S.wb + (S.wt - S.wb) * k) * spow(c, 2 / n));
    }
  });
  const R = radial + 1;
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < radial; j++) { const a = i * R + j, b = a + R; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  [0, st.length - 1].forEach((ii, e) => { const S = st[ii]; const c0 = pos.length / 3; pos.push(S.x, (S.t + S.b) / 2, 0); for (let j = 0; j < radial; j++) { const a = ii * R + j; e ? idx.push(c0, a + 1, a) : idx.push(c0, a, a + 1); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};

export type CarModel = "bmw" | "911" | "jetfire" | "corvair" | "saab" | "hatch";
type CarSpec = {
  L: number; W: number; Wg: number; r: number; tw: number; wb: number; bottom: number; n: number;
  top: P2[]; gh: P2[]; bpillar?: number; roof?: string;
  lamps: { y: number; z: number; r?: number; w?: number; h?: number }[]; tail: { y: number; z: number; w: number; h: number }[];
  grille?: { y: number; w: number; h: number; kidney?: boolean }; chrome?: boolean; frog?: boolean; fenderFlare?: number;
};
export const CAR_SPECS: Record<CarModel, CarSpec> = {
  bmw: { L: 4.23, W: 1.59, Wg: 1.36, r: 0.31, tw: 0.19, wb: 2.5, bottom: 0.26, n: 5, chrome: true,
    top: [[-2.11, 0.32], [-2.13, 0.66], [-2.02, 0.8], [-1.15, 0.84], [-1.02, 0.86], [1.0, 0.86], [1.95, 0.8], [2.1, 0.74], [2.12, 0.32]],
    gh: [[-1.1, 0.86], [-0.72, 1.4], [0.38, 1.41], [0.98, 0.86]], bpillar: -0.16,
    lamps: [{ y: 0.6, z: 0.6, r: 0.085 }, { y: 0.6, z: 0.4, r: 0.07 }], tail: [{ y: 0.62, z: 0.55, w: 0.28, h: 0.12 }], grille: { y: 0.6, w: 0.32, h: 0.2, kidney: true } },
  "911": { L: 4.29, W: 1.78, Wg: 1.3, r: 0.32, tw: 0.24, wb: 2.27, bottom: 0.24, n: 3.2, frog: true, fenderFlare: 0.07,
    top: [[-2.13, 0.32], [-2.16, 0.68], [-2.05, 0.82], [-1.0, 0.9], [0.8, 0.86], [1.6, 0.76], [2.05, 0.6], [2.15, 0.46], [2.14, 0.3]],
    gh: [[-1.95, 0.84], [-0.5, 1.3], [0.22, 1.31], [0.86, 0.86]], bpillar: -0.2,
    lamps: [{ y: 0.8, z: 0.6, r: 0.1 }], tail: [{ y: 0.66, z: 0, w: 1.5, h: 0.1 }] },
  jetfire: { L: 4.6, W: 1.8, Wg: 1.5, r: 0.33, tw: 0.2, wb: 2.84, bottom: 0.27, n: 6, chrome: true, roof: "#efece4",
    top: [[-2.3, 0.32], [-2.33, 0.78], [-1.3, 0.81], [1.0, 0.81], [2.25, 0.78], [2.32, 0.7], [2.31, 0.32]],
    gh: [[-1.28, 0.81], [-0.78, 1.31], [0.42, 1.32], [0.98, 0.81]],
    lamps: [{ y: 0.6, z: 0.66, r: 0.075 }, { y: 0.6, z: 0.47, r: 0.075 }], tail: [{ y: 0.62, z: 0.6, w: 0.34, h: 0.1 }], grille: { y: 0.55, w: 1.0, h: 0.18 } },
  corvair: { L: 4.5, W: 1.7, Wg: 1.42, r: 0.32, tw: 0.2, wb: 2.74, bottom: 0.26, n: 5, chrome: true,
    top: [[-2.25, 0.32], [-2.27, 0.74], [-1.4, 0.8], [1.1, 0.8], [2.2, 0.72], [2.26, 0.62], [2.25, 0.32]],
    gh: [[-1.4, 0.8], [-0.8, 1.29], [0.35, 1.3], [0.95, 0.8]],
    lamps: [{ y: 0.58, z: 0.62, r: 0.085 }], tail: [{ y: 0.6, z: 0.55, w: 0.2, h: 0.14 }], grille: { y: 0.62, w: 1.4, h: 0.05 } },
  saab: { L: 4.35, W: 1.68, Wg: 1.42, r: 0.31, tw: 0.2, wb: 2.47, bottom: 0.28, n: 3.6, chrome: false,
    top: [[-2.15, 0.34], [-2.18, 0.76], [-1.75, 0.9], [0.9, 0.92], [1.8, 0.8], [2.15, 0.68], [2.16, 0.34]],
    gh: [[-1.85, 0.9], [-0.9, 1.42], [0.25, 1.43], [0.92, 0.92]], bpillar: -0.25,
    lamps: [{ y: 0.58, z: 0.52, w: 0.4, h: 0.16 }], tail: [{ y: 0.66, z: 0.55, w: 0.3, h: 0.16 }], grille: { y: 0.56, w: 0.5, h: 0.12 } },
  hatch: { L: 4.28, W: 1.79, Wg: 1.5, r: 0.33, tw: 0.22, wb: 2.63, bottom: 0.32, n: 5.5, chrome: false,
    top: [[-2.12, 0.38], [-2.15, 0.96], [-1.6, 1.0], [0.9, 0.93], [1.95, 0.8], [2.12, 0.64], [2.13, 0.36]],
    gh: [[-2.05, 0.98], [-1.85, 1.43], [-0.1, 1.47], [0.96, 0.94]], bpillar: -0.55,
    lamps: [{ y: 0.74, z: 0.58, w: 0.42, h: 0.12 }], tail: [{ y: 0.8, z: 0.58, w: 0.34, h: 0.15 }], grille: { y: 0.5, w: 0.9, h: 0.2 } },
};
// ---- car trim helpers (cached) ----
const trimCache: Record<string, THREE.BufferGeometry> = {};
// wrap-around bumper: a rounded "U" in plan (outer face at x = 0, returns running back along both flanks), extruded
// vertically and bevelled, so in profile it hugs the body corner instead of sticking out as a separate bar
export const wrapBumperGeo = (half: number, depth: number, r: number, h: number) => {
  const k = ["wb", half.toFixed(3), depth, r, h].join(":");
  if (trimCache[k]) return trimCache[k];
  const sh = new THREE.Shape();
  sh.moveTo(-depth, -half); sh.lineTo(-r, -half); sh.quadraticCurveTo(0, -half, 0, -half + r);
  sh.lineTo(0, half - r); sh.quadraticCurveTo(0, half, -r, half); sh.lineTo(-depth, half); sh.lineTo(-depth, -half);
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: Math.min(0.025, h * 0.25), bevelSize: Math.min(0.02, h * 0.2), bevelSegments: 3, curveSegments: 14 });
  g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0); g.computeVertexNormals();
  return (trimCache[k] = g);
};
// a trapezoid (bottom width wb, top width wt, height h) with softly rounded corners: rear / front glass that follows
// the tumblehome of the roof instead of a flat rectangle poking out of the silhouette
const trapGeo = (wb: number, wt: number, h: number, r: number) => {
  const k = ["tg", wb.toFixed(3), wt.toFixed(3), h.toFixed(3), r].join(":");
  if (trimCache[k]) return trimCache[k];
  const P = [[-wb / 2, -h / 2], [wb / 2, -h / 2], [wt / 2, h / 2], [-wt / 2, h / 2]].map(([x, y]) => new THREE.Vector2(x, y));
  const sh = new THREE.Shape();
  P.forEach((p, i) => {
    const a = P[(i + 3) % 4], b = P[(i + 1) % 4];
    const pa = p.clone().add(a.clone().sub(p).setLength(r)), pb = p.clone().add(b.clone().sub(p).setLength(r));
    if (i === 0) sh.moveTo(pa.x, pa.y); else sh.lineTo(pa.x, pa.y);
    sh.quadraticCurveTo(p.x, p.y, pb.x, pb.y);
  });
  sh.closePath();
  return (trimCache[k] = new THREE.ShapeGeometry(sh, 8));
};
// kidney / grille opening: rounded rectangle outline (chrome lip) as an extruded ring
const ringRectGeo = (w: number, h: number, r: number, t: number, d: number) => {
  const k = ["rr", w, h, r, t, d].join(":");
  if (trimCache[k]) return trimCache[k];
  const rr = (W: number, H: number, R: number) => { const s2 = new THREE.Shape(); s2.moveTo(-W / 2 + R, -H / 2); s2.lineTo(W / 2 - R, -H / 2); s2.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + R); s2.lineTo(W / 2, H / 2 - R); s2.quadraticCurveTo(W / 2, H / 2, W / 2 - R, H / 2); s2.lineTo(-W / 2 + R, H / 2); s2.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - R); s2.lineTo(-W / 2, -H / 2 + R); s2.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + R, -H / 2); return s2; };
  const o = rr(w, h, r); const hole = rr(w - 2 * t, h - 2 * t, Math.max(0.004, r - t)); o.holes.push(new THREE.Path(hole.getPoints(12)));
  const g = new THREE.ExtrudeGeometry(o, { depth: d, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2, curveSegments: 10 });
  g.computeVertexNormals();
  return (trimCache[k] = g);
};
// the side profiles above are closed outlines (rear-bottom → roof line → front-bottom); the loft only needs the top line
Object.values(CAR_SPECS).forEach((sp) => { sp.top = sp.top.slice(1, -1); });
// thick tyre with a rounded rubber profile + rim (spokes or hubcap)
export const CarWheel: React.FC<{ r?: number; w?: number; spin?: number; spokes?: number; rim?: string; hubcap?: boolean }> = ({ r = 0.31, w = 0.2, spin = 0, spokes = 6, rim = "#d8dce4", hubcap = false }) => {
  const tyre = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const ri = r * 0.66, n = 14;
    pts.push(new THREE.Vector2(ri, -w / 2));
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI; pts.push(new THREE.Vector2(r - w * 0.28 + Math.cos(a) * w * 0.28, Math.sin(a) * w / 2)); }
    pts.push(new THREE.Vector2(ri, w / 2));
    return new THREE.LatheGeometry(pts, 40);
  }, [r, w]);
  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      <group rotation={[0, spin, 0]}>
        <mesh geometry={tyre} castShadow><Cel c="#2c2c34" /></mesh>
        <mesh position={[0, w * 0.47, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r * 0.8, r * 0.84, 40]} /><Cel c="#4a4b55" side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, w * 0.32, 0]}><cylinderGeometry args={[r * 0.66, r * 0.66, 0.04, 32]} /><Cel c="#4a4f5a" /></mesh>
        {hubcap ? <mesh position={[0, w * 0.36, 0]} scale={[1, 0.25, 1]}><sphereGeometry args={[r * 0.55, 24, 10, 0, TAU, 0, Math.PI / 2]} /><Cel c={rim} /></mesh>
          : Array.from({ length: spokes }).map((_, i) => (
            <mesh key={i} position={[Math.cos((i / spokes) * TAU) * r * 0.34, w * 0.37, Math.sin((i / spokes) * TAU) * r * 0.34]} rotation={[0, -(i / spokes) * TAU, 0]}><boxGeometry args={[r * 0.6, 0.04, r * 0.11]} /><Cel c={rim} /></mesh>))}
        <mesh position={[0, w * 0.4, 0]}><cylinderGeometry args={[r * 0.12, r * 0.14, 0.05, 16]} /><Cel c="#eef0f4" /></mesh>
      </group>
    </group>
  );
};
const Tube: React.FC<{ a: V3; b: V3; r?: number; c: string }> = ({ a, b, r = 0.035, c }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), mid = va.clone().add(vb).multiplyScalar(0.5), d = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <mesh position={mid.toArray() as V3} quaternion={q} castShadow><cylinderGeometry args={[r, r, d.length(), 10]} /><Cel c={c} /></mesh>;
};
// a flat strip from a to b, `w` wide, lying on a surface whose outward normal is n (pillars, trims)
const Band: React.FC<{ a: V3; b: V3; w?: number; th?: number; n: V3; c: string }> = ({ a, b, w = 0.09, th = 0.025, n, c }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), mid = va.clone().add(vb).multiplyScalar(0.5);
  const d = vb.clone().sub(va), L = d.length(); d.normalize();
  const nn = new THREE.Vector3(...n).normalize();
  const wd = new THREE.Vector3().crossVectors(d, nn).normalize();
  const nz = new THREE.Vector3().crossVectors(wd, d).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(wd, d, nz));
  return <mesh position={mid.toArray() as V3} quaternion={q} castShadow><boxGeometry args={[w, L, th]} /><Cel c={c} /></mesh>;
};
const tone = (c: string) => { const l = new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }).l; return l > 0.85 ? mixc(c, "#b0b6c0", 0.25) : c; };
const carGeo = (S: CarSpec) => {
  const N = 90, xR = S.top[0][0], xF = S.top[S.top.length - 1][0];
  const xs = Array.from({ length: N + 1 }, (_, i) => xR + ((xF - xR) * i) / N);
  const top = smooth(xs.map((x) => interp(S.top, x)), 4);
  const R = S.r + 0.08;
  const bot = smooth(xs.map((x) => { let y = S.bottom; for (const xw of [S.wb / 2, -S.wb / 2]) if (Math.abs(x - xw) < R) y = Math.max(y, S.r + Math.sqrt(R * R - (x - xw) ** 2) - 0.03); return y; }), 1);
  const hwAt = (x: number) => { const u = Math.abs((2 * (x - xR)) / (xF - xR) - 1); const k = Math.max(0, (u - 0.9) / 0.1); return (S.W / 2) * Math.sqrt(Math.max(0.8, 1 - 0.2 * k * k)); };
  const body = loftGeo(xs.map((x, i) => ({ x, b: Math.min(bot[i], top[i] - 0.06), t: top[i], wb: hwAt(x) * 0.97, wt: hwAt(x) * 0.92 })), S.n);
  const g0 = S.gh[0][0], g3 = S.gh[3][0], M = 50;
  const gx = Array.from({ length: M + 1 }, (_, i) => g0 + ((g3 - g0) * i) / M);
  const roof = smooth(gx.map((x) => interp(S.gh, x)), 3);
  const belt = gx.map((x) => interp(S.top, x) - 0.03);
  const ghW = S.Wg / 2;
  // ---- the cabin: ONE surface (same rounded section, tumblehome towards the roof). Window quads are cut out of the
  // body-colour shell and given to the glass instead, so roof + A/B/C pillars are just the metal left between windows.
  const RAD = 72, nC = 4;
  const sec = gx.map((x, i) => ({ x, b: belt[i] - 0.02, t: Math.max(belt[i] + 0.02, roof[i]), wb: Math.min(ghW, hwAt(x) * 0.9), wt: ghW * 0.74 }));
  const pos: number[] = [];
  sec.forEach((S2) => {
    const yc = (S2.t + S2.b) / 2, hh = (S2.t - S2.b) / 2;
    for (let j = 0; j <= RAD; j++) {
      const a = (j / RAD) * TAU, c = Math.cos(a), sn = Math.sin(a);
      const y = yc + hh * spow(sn, 2 / nC), k = (y - S2.b) / Math.max(1e-6, S2.t - S2.b);
      pos.push(S2.x, y, (S2.wb + (S2.wt - S2.wb) * k) * spow(c, 2 / nC));
    }
  });
  const g1 = S.gh[1][0], g2 = S.gh[2][0], bp = S.bpillar;
  // which part of the cabin is glass? (x along the car, a = angle around the section: 0 = right side, π/2 = top, π = left side)
  const region = (x: number, a: number) => {
    const aa = ((a % TAU) + TAU) % TAU;
    const side = (aa > TAU - 0.3 || aa < 0.82) || (aa > Math.PI - 0.82 && aa < Math.PI + 0.3);
    const top = aa > 1.08 && aa < Math.PI - 1.08;
    if (side && x > g0 + 0.1 && x < g3 - 0.14 && !(bp != null && Math.abs(x - bp) < 0.05)) {
      // the side window's upper edge follows the roof slope near the ends, so the pillars stay a constant width
      return "glass";
    }
    if (top && ((x > g2 + 0.05 && x < g3 - 0.07) || (x > g0 + 0.07 && x < g1 - 0.05))) return "glass";
    return "shell";
  };
  const shellIdx: number[] = [], glassIdx: number[] = [];
  const RR = RAD + 1;
  for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < RAD; j++) {
    const a0 = i * RR + j, b0 = a0 + RR;
    const xm = (sec[i].x + sec[i + 1].x) / 2, am = ((j + 0.5) / RAD) * TAU;
    (region(xm, am) === "glass" ? glassIdx : shellIdx).push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
  }
  // close both ends of the cabin shell
  [0, sec.length - 1].forEach((ii, e) => { const S2 = sec[ii]; const c0 = pos.length / 3; pos.push(S2.x, (S2.t + S2.b) / 2, 0); for (let j = 0; j < RAD; j++) { const a0 = ii * RR + j; e ? shellIdx.push(c0, a0 + 1, a0) : shellIdx.push(c0, a0, a0 + 1); } });
  const all = new THREE.BufferGeometry();
  all.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); all.setIndex([...shellIdx, ...glassIdx]); all.computeVertexNormals();
  const mk = (idx: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", all.getAttribute("position")); g.setAttribute("normal", all.getAttribute("normal")); g.setIndex(idx); return g; };
  const cabin = mk(shellIdx), glass = mk(glassIdx);
  // fender lips: half-ring around each arch, flush with the body side
  const lip = new THREE.TorusGeometry(R + 0.005, 0.024, 8, 24, Math.PI);
  // dark inner wheel-house liner (upper half-cylinder) so each arch has real depth
  const liner = new THREE.CylinderGeometry(R - 0.01, R - 0.01, 0.42, 24, 1, true, Math.PI / 2, Math.PI);
  liner.rotateX(Math.PI / 2);
  // where is the body surface? top / bottom at x, and the half-width of the section at height y
  const topAt = (x: number) => interp(S.top, x);
  const botAt = (x: number) => { let y = S.bottom; for (const xw of [S.wb / 2, -S.wb / 2]) if (Math.abs(x - xw) < R) y = Math.max(y, S.r + Math.sqrt(R * R - (x - xw) ** 2) - 0.03); return Math.min(y, topAt(x) - 0.06); };
  const zAt = (x: number, y: number) => {
    const b = botAt(x), t = topAt(x), hw = hwAt(x), yc = (t + b) / 2, hh = (t - b) / 2;
    if (y <= b || y >= t) return 0;
    const v = (y - yc) / hh, nn = v < 0 ? S.n * 1.8 : S.n;
    const sinA = Math.pow(Math.abs(v), nn / 2), cosA = Math.sqrt(Math.max(0, 1 - sinA * sinA));
    const k = (y - b) / (t - b);
    return (hw * 0.97 + (hw * 0.92 - hw * 0.97) * k) * Math.pow(cosA, 2 / S.n);
  };
  return { body, glass, cabin, lip, liner, hwAt, topAt, botAt, zAt, xF, xR, R };
};
// ---- real headlamp optics: chrome bezel, parabolic reflector bowl, bulb + cap, domed fluted glass lens ----
const lampCache: Record<string, { bowl: THREE.BufferGeometry; lens: THREE.BufferGeometry; R: number; th: number }> = {};
const lampGeo = (r: number) => {
  const k = r.toFixed(3);
  if (lampCache[k]) return lampCache[k];
  const depth = r * 0.9;
  const pts = Array.from({ length: 14 }, (_, i) => { const u = i / 13; const x = 0.12 * r + u * r * 0.88; return new THREE.Vector2(x, -depth * (1 - (x / r) ** 2)); });
  const bowl = new THREE.LatheGeometry(pts, 36);
  const th = 0.55, R = r / Math.sin(th);
  const lens = new THREE.SphereGeometry(R, 36, 10, 0, Math.PI * 2, 0, th);
  return (lampCache[k] = { bowl, lens, R, th });
};
export const HeadLamp: React.FC<{ r: number }> = ({ r }) => {
  const { bowl, lens, R, th } = lampGeo(r);
  const depth = r * 0.9;
  return (
    <group position={[0, 0, depth + 0.01]}>
      {/* lamp bucket: short body-mounted housing that holds the reflector in front of the panel */}
      <mesh position={[0, 0, -depth / 2 - 0.006]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r * 1.1, r * 1.16, depth + 0.012, 36, 1, true]} /><meshPhysicalMaterial color="#202228" roughness={0.45} metalness={0.6} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0, -depth - 0.01]}><circleGeometry args={[r * 1.12, 36]} /><meshStandardMaterial color="#0e0f12" roughness={0.8} /></mesh>
      {/* parabolic reflector (axis = local +z, opening forward) */}
      <mesh geometry={bowl} rotation={[Math.PI / 2, 0, 0]}><meshPhysicalMaterial color="#b9c0ca" roughness={0.12} metalness={1} side={THREE.DoubleSide} envMapIntensity={1.4} /></mesh>
      {/* bulb + its chrome shield cap */}
      <mesh position={[0, 0, -r * 0.45]}><sphereGeometry args={[r * 0.11, 14, 10]} /><meshStandardMaterial color="#fff6e0" emissive="#fff0cc" emissiveIntensity={1.4} toneMapped={false} /></mesh>
      <mesh position={[0, 0, -r * 0.3]}><sphereGeometry args={[r * 0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#d8dde4" roughness={0.1} metalness={1} /></mesh>
      {/* domed glass lens with fluting (thin vertical prisms) */}
      <mesh geometry={lens} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -R * Math.cos(th) + 0.004]}><meshPhysicalMaterial color="#ffffff" roughness={0.02} metalness={0} clearcoat={1} transparent opacity={0.14} depthWrite={false} envMapIntensity={2} userData={{ surf: "none" }} /></mesh>
      {Array.from({ length: 7 }).map((_, i) => { const x = (i - 3) * r * 0.24; const hh = 2 * Math.sqrt(Math.max(0, r * r * 0.8 - x * x)); return <mesh key={i} position={[x, 0, 0.012]}><boxGeometry args={[r * 0.03, hh, 0.003]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.25} depthWrite={false} /></mesh>; })}
      {/* chrome bezel ring + rubber seat */}
      <mesh position={[0, 0, 0.004]}><torusGeometry args={[r * 1.06, r * 0.09, 12, 36]} /><meshPhysicalMaterial color="#eef1f5" roughness={0.08} metalness={1} envMapIntensity={1.5} /></mesh>
      
    </group>
  );
};
export const RectLamp: React.FC<{ w: number; h: number; warm: boolean }> = ({ w, h, warm }) => (
  <group>
    {/* recessed housing, chrome reflector strip with segments, bulb glow, clear lens */}
    <mesh position={[0, 0, -0.015]}><boxGeometry args={[w + 0.03, h + 0.03, 0.03]} /><meshStandardMaterial color="#121318" roughness={0.6} /></mesh>
    <mesh position={[0, 0, 0.001]}><planeGeometry args={[w, h]} /><meshPhysicalMaterial color="#e6eaf0" roughness={0.1} metalness={1} envMapIntensity={1.5} /></mesh>
    {Array.from({ length: Math.max(2, Math.round(w / 0.09)) }).map((_, i, a) => <mesh key={i} position={[-w / 2 + (i + 0.5) * (w / a.length), 0, 0.004]}><circleGeometry args={[Math.min(h * 0.32, w / a.length * 0.32), 18]} /><meshBasicMaterial color={warm ? "#fff4d6" : "#eaf6ff"} toneMapped={false} /></mesh>)}
    <mesh position={[0, 0, 0.012]}><boxGeometry args={[w, h, 0.012]} /><meshPhysicalMaterial color="#ffffff" roughness={0.03} clearcoat={1} transparent opacity={0.35} depthWrite={false} userData={{ surf: "none" }} /></mesh>
  </group>
);

// a full car: lofted body, arches wrapping the tyres (tyres inside the body line), glass with interior, framed lamps,
// grille, bumpers with relief, mirrors, door lines; `hood` / `trunk` 0..1 open them.
// deterministic Spanish-style plate per car (4 digits + 3 consonants), e.g. "4829 KLP"
export const plateFor = (seed: string) => {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const L = "BCDFGHJKLMNPRSTVWXYZ";
  const d = String(1000 + (h % 9000));
  return d + " " + L[(h >>> 8) % 20] + L[(h >>> 13) % 20] + L[(h >>> 18) % 20];
};
// a real 3D European number plate: thin dark/chrome frame, reflective white plate with the EU band and legible text
export const NumberPlate: React.FC<{ text: string; w?: number }> = ({ text, w = 0.52 }) => {
  const h = w * (110 / 520);
  return (
    <group>
      <mesh position={[0, 0, -0.004]}><boxGeometry args={[w + 0.024, h + 0.024, 0.012]} /><meshPhysicalMaterial color="#1f2329" metalness={0.85} roughness={0.25} userData={{ surf: "none" }} /></mesh>
      <mesh position={[0, 0, 0.0035]}><planeGeometry args={[w, h]} /><meshPhysicalMaterial map={plateTex(text)} roughness={0.22} metalness={0.15} clearcoat={0.8} clearcoatRoughness={0.15} transparent alphaTest={0.5} userData={{ surf: "none" }} /></mesh>
    </group>
  );
};
export const Car: React.FC<{ pos?: V3; rotY?: number; color?: string; model?: CarModel; spin?: number; hood?: N; trunk?: N; roll?: number; plate?: string; children?: React.ReactNode }> = ({
  pos = [0, 0, 0], rotY = 0, color = "#c0392b", model = "hatch", spin = 0, hood = 0, trunk = 0, roll = 0, plate, children,
}) => {
  const plateText = plate ?? plateFor(model + color);
  const t = useSec();
  const S = CAR_SPECS[model];
  const G = useMemo(() => carGeo(S), [model]);
  const col = tone(color), roofCol = tone(S.roof ?? color);
  const xF = G.xF + 0.03, xR = G.xR - 0.03, ghW = S.Wg / 2;
  const belt = (x: number) => interp(S.top, x) - 0.03;
  const trim = S.chrome ? "#e8ecf2" : "#2a2c34";
  const hOpen = clamp(val(hood, t)), tOpen = clamp(val(trunk, t));
  // pillars as flat body-colour bands lying on the glass (normal leans out and up with the tumblehome)
  const pillar = (x0: number, x1: number, r: number) => [-1, 1].map((sd) => {
    const z0 = Math.min(ghW, G.hwAt(x0) * 0.9), z1 = ghW * 0.74;
    return <Band key={x0 + ":" + sd} a={[x0, belt(x0) + 0.01, sd * (z0 + 0.004)]} b={[x1, interp(S.gh, x1) - 0.01, sd * (z1 + 0.004)]} w={r * 2.6} th={0.022} n={[0, 0.35, sd]} c={roofCol} />;
  });
  const xs = S.gh[3][0], seatX = (S.gh[1][0] + S.gh[2][0]) / 2;
  return (
    <group position={pos} rotation={[0, rotY, roll]}>
      <mesh geometry={G.body} castShadow receiveShadow><Cel c={col} /></mesh>
      {/* glass: see-through with the interior visible */}
      <mesh geometry={G.cabin} castShadow receiveShadow><Cel c={roofCol} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={G.glass}><meshToonMaterial color="#3e6690" gradientMap={celRamp(2)} transparent opacity={0.7} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      {/* side repeaters on the front wings + roof antenna */}
      {[-1, 1].map((sd) => { const x = S.wb / 2 + S.r + 0.12, y = G.topAt(x) - 0.14; return <mesh key={"rep" + sd} position={[x, y, sd * (G.zAt(x, y) + 0.004)]} rotation={[0, 0, 0]}><boxGeometry args={[0.08, 0.035, 0.012]} /><Glow c="#ffa630" /></mesh>; })}
      <CCyl r={0.008} h={0.4} p={[S.gh[1][0] + 0.1, interp(S.gh, S.gh[1][0] + 0.1) + 0.18, ghW * 0.4]} rot={[0, 0, 0.35]} c="#1e1e24" />
      {/* interior: two front seats, rear bench, dashboard, steering wheel + column, gear lever */}
      <group>
        {[-0.32, 0.32].map((z) => <group key={z} position={[seatX + 0.15, 0, z]}>
          <CBox s={[0.45, 0.12, 0.42]} p={[0, belt(seatX) - 0.12, 0]} c="#3a2e2a" />
          <CBox s={[0.12, 0.5, 0.42]} p={[-0.22, belt(seatX) + 0.12, 0]} r={[0, 0, 0.18]} c="#3a2e2a" />
        </group>)}
        <CBox s={[0.4, 0.12, 1.0]} p={[seatX - 0.75, belt(seatX) - 0.12, 0]} c="#3a2e2a" />
        <CBox s={[0.3, 0.18, ghW * 1.7]} p={[xs - 0.18, belt(xs) - 0.02, 0]} c="#2a2c34" />
        <group position={[xs - 0.42, belt(xs) + 0.1, 0.33]} rotation={[0, 0, 1.1]}>
          <mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.16, 0.022, 8, 24]} /><Cel c="#1e1e24" /></mesh>
          <CCyl r={0.02} h={0.35} p={[0, -0.17, 0]} c="#1e1e24" />
        </group>
        <CCyl r={0.015} h={0.22} p={[seatX + 0.45, belt(seatX) - 0.02, 0]} rot={[0, 0, -0.3]} c="#1e1e24" />
      </group>
      {/* arches: body-colour lips wrapping the top of each tyre (the tyre sits inside the body line) */}
      {[S.wb / 2, -S.wb / 2].flatMap((x) => [-1, 1].map((sd) => (
        null
      )))}
      {[S.wb / 2, -S.wb / 2].flatMap((x) => [-1, 1].map((sd) => (
        <mesh key={"lin" + x + sd} geometry={G.liner} position={[x, S.r, sd * (G.hwAt(x) * 0.95 - 0.2)]}><Cel c="#121318" side={THREE.DoubleSide} /></mesh>
      )))}
      {/* belt-line rubber strip along the bottom of the windows */}
      {S.chrome ? [-1, 1].map((sd) => <mesh key={"belt" + sd} position={[(S.gh[0][0] + S.gh[3][0]) / 2, belt((S.gh[0][0] + S.gh[3][0]) / 2) - 0.012, sd * Math.min(ghW, G.hwAt(0) * 0.9) * 1.0]}><boxGeometry args={[S.gh[3][0] - S.gh[0][0] - 0.2, 0.018, 0.012]} /><Cel c="#e8ecf2" /></mesh>) : null}
      {/* door handles */}
      {[-1, 1].flatMap((sd) => [S.gh[3][0] - 0.35, (S.bpillar ?? 0) - 0.35].map((x) => <mesh key={"h" + sd + x} position={[x, belt(x) - 0.12, sd * G.hwAt(x) * 0.985]}><boxGeometry args={[0.16, 0.035, 0.03]} /><Cel c={S.chrome ? "#e8ecf2" : "#2a2c34"} /></mesh>))}
      {/* European number plates front + rear, centred in the plate recess */}
      {[[G.xF, 1], [G.xR, -1]].map(([x, d]) => <group key={"pl" + d} position={(d as number) > 0 ? [(x as number) + (S.chrome ? 0.12 : 0.13), G.botAt(x as number) + (S.chrome ? 0.12 : 0.13), 0] : [(x as number) - 0.012, G.botAt(x as number) + 0.27, 0]} rotation={[0, (d as number) > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
        <NumberPlate text={plateText} />
      </group>)}
      {/* door lines + mirrors on stalks */}
      {[-1, 1].flatMap((sd) => [S.gh[3][0] - 0.05, S.bpillar ?? (S.gh[0][0] + S.gh[3][0]) / 2].map((x) => (
        <mesh key={"d" + sd + x} position={[x, (belt(x) + S.bottom + 0.22) / 2, sd * G.hwAt(x) * 0.975]}><boxGeometry args={[0.014, belt(x) - S.bottom - 0.25, 0.012]} /><Cel c="#202228" /></mesh>
      )))}
      {/* door mirrors: slim stalk from the window corner, aerodynamic housing in body colour, real mirror glass facing back */}
      {[-1, 1].map((sd) => { const mx = S.gh[3][0] - 0.12, my = belt(mx) + 0.02, mz = G.zAt(mx, my - 0.04); return <group key={"m" + sd} position={[mx, my, sd * mz]}>
        <mesh position={[0, 0, sd * 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.012, 0.016, 0.07, 10]} /><Cel c={S.chrome ? trim : "#1e1f24"} /></mesh>
        <group position={[-0.01, 0.035, sd * 0.1]}>
          <mesh scale={[0.045, 0.048, 0.085]} castShadow><sphereGeometry args={[1, 18, 12, 0, Math.PI]} /><Cel c={S.chrome ? trim : col} /></mesh>
          <mesh position={[-0.002, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[0.085, 0.055, 1]}><circleGeometry args={[1, 24]} /><meshStandardMaterial color="#1e1f24" roughness={0.6} side={THREE.DoubleSide} /></mesh>
          <mesh position={[-0.004, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[0.076, 0.047, 1]}><circleGeometry args={[1, 24]} /><meshPhysicalMaterial color="#cfd8e2" roughness={0.03} metalness={1} envMapIntensity={2.2} userData={{ surf: "none" }} /></mesh>
        </group>
      </group>; })}
      {/* wrap-around bumpers: a rounded U in plan whose returns run back along the flanks just proud of the body, so in
          profile they read as part of the car (no bar sticking out). Plastic era: body-colour cover + black rubber lip +
          thin chrome strip. Chrome era: slim polished blade with a rubber insert and small over-riders. */}
      {[G.xF, G.xR].map((x, i) => {
        const dir = i ? -1 : 1, by = G.botAt(x) + (S.chrome ? 0.12 : 0.11);
        const half = Math.max(0.3, G.zAt(x - dir * 0.32, by) + 0.014);
        const face = x + dir * (S.chrome ? 0.05 : 0.06);
        const hh = S.chrome ? 0.075 : 0.2, depth = 0.4, rad = Math.min(0.2, half * 0.35);
        return <group key={"bp" + i} position={[face, by, 0]} rotation={[0, i ? Math.PI : 0, 0]}>
          <mesh geometry={wrapBumperGeo(half, depth, rad, hh)} castShadow receiveShadow>{S.chrome ? <meshPhysicalMaterial color="#eef1f5" roughness={0.08} metalness={1} envMapIntensity={1.6} /> : <Cel c={col} />}</mesh>
          {S.chrome
            ? <>
              {/* black rubber insert along the blade */}
              <mesh geometry={wrapBumperGeo(half + 0.004, depth - 0.02, rad, 0.018)} position={[0.004, 0, 0]}><meshStandardMaterial color="#141519" roughness={0.85} /></mesh>
              {[-1, 1].map((sd) => <mesh key={sd} position={[0.02, -0.01, sd * half * 0.55]} castShadow><capsuleGeometry args={[0.03, 0.09, 6, 12]} /><meshPhysicalMaterial color="#eef1f5" roughness={0.08} metalness={1} /></mesh>)}
            </>
            : <>
              <mesh geometry={wrapBumperGeo(half + 0.006, depth - 0.04, rad, 0.07)} position={[0.01, -0.12, 0]} castShadow><meshStandardMaterial color="#1a1c22" roughness={0.8} userData={{ surf: "rubber" }} /></mesh>
              <mesh geometry={wrapBumperGeo(half + 0.003, depth - 0.06, rad, 0.016)} position={[0.004, 0.05, 0]}><meshPhysicalMaterial color="#eef1f5" roughness={0.06} metalness={1} /></mesh>
              {i ? [-1, 1].map((sd) => <mesh key={sd} position={[0.004, -0.03, sd * half * 0.78]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.12, 0.03]} /><meshPhysicalMaterial color="#b01a14" roughness={0.2} clearcoat={1} /></mesh>) : null}
            </>}
        </group>;
      })}
      {/* lamps: framed round lamps (classics) or LED units, inner reflector + lens */}
      {S.lamps.flatMap((l, i) => [-1, 1].map((sd) => {
        const lr = l.r ?? Math.max(l.w ?? 0.3, l.h ?? 0.12) / 2;
        const maxZ = Math.max(...S.lamps.map((q) => q.z));
        // frog lamps sit sunk into the wing tops; face lamps are scaled in so they stay inside the nose outline
        const fx = G.xF - 0.42, fy = G.topAt(fx) - 0.035;
        const kz = S.frog ? Math.min(1, (G.zAt(fx, fy - 0.05) * 0.8) / maxZ) : Math.min(1, (G.zAt(G.xF, l.y) - lr - 0.04) / maxZ);
        return (
        <group key={"l" + i + sd} position={S.frog ? [fx, fy, sd * l.z * kz] : [G.xF + 0.004, l.y, sd * l.z * kz]} rotation={S.frog ? [0, Math.PI / 2, -0.55] : [0, Math.PI / 2, 0]}>
          {l.r ? <HeadLamp r={l.r} /> : <RectLamp w={l.w ?? 0.3} h={l.h ?? 0.12} warm={false} />}
        </group>); }))}
      {S.tail.flatMap((l, i) => (l.z === 0 ? [0] : [-1, 1]).map((sd) => {
        const room = G.zAt(G.xR, l.y) - 0.04;
        const w = l.z === 0 ? Math.min(l.w, room * 2) : Math.min(l.w, room * 0.7), z = l.z === 0 ? 0 : Math.min(l.z, room - w / 2);
        return (
        <group key={"t" + i + sd} position={[G.xR - 0.004, l.y, sd * z]} rotation={[0, -Math.PI / 2, 0]}>
          {/* 3D lamp: black housing, chrome reflector cups behind a translucent red lens, white reversing segment */}
          <mesh position={[0, 0, 0.012]}><boxGeometry args={[w + 0.03, l.h + 0.03, 0.03]} /><meshStandardMaterial color="#121318" roughness={0.6} /></mesh>
          {Array.from({ length: Math.max(1, Math.round(w / 0.1)) }).map((_, k, arr) => <mesh key={k} position={[-w / 2 + (k + 0.5) * (w / arr.length), 0, 0.022]} rotation={[-Math.PI / 2, 0, 0]}><cylinderGeometry args={[Math.min(l.h * 0.38, w / arr.length * 0.4), Math.min(l.h * 0.2, 0.02), 0.02, 18]} /><meshPhysicalMaterial color="#f2f4f7" roughness={0.08} metalness={1} /></mesh>)}
          {/* split optic: outer red (tail/brake), amber indicator, inner clear reversing lamp, with thin dividers */}
          <mesh position={[-w * 0.2, 0, 0.038]}><boxGeometry args={[w * 0.58, l.h, 0.024]} /><meshPhysicalMaterial color="#d0201a" emissive="#ff2a1a" emissiveIntensity={0.55} roughness={0.08} clearcoat={1} transparent opacity={0.82} userData={{ surf: "none" }} /></mesh>
          <mesh position={[w * 0.19, 0, 0.038]}><boxGeometry args={[w * 0.2, l.h, 0.024]} /><meshPhysicalMaterial color="#f08a1a" emissive="#ff8a1a" emissiveIntensity={0.25} roughness={0.08} clearcoat={1} transparent opacity={0.85} userData={{ surf: "none" }} /></mesh>
          <mesh position={[w * 0.4, 0, 0.038]}><boxGeometry args={[w * 0.2, l.h, 0.024]} /><meshPhysicalMaterial color="#e8ecf2" roughness={0.06} clearcoat={1} transparent opacity={0.75} userData={{ surf: "none" }} /></mesh>
          {[0.09, 0.3].map((f) => <mesh key={f} position={[w * f, 0, 0.051]}><boxGeometry args={[0.006, l.h, 0.004]} /><meshStandardMaterial color="#121318" /></mesh>)}
        </group>); }))}
      {/* rear detail: tailgate shut lines, rear window rubber frame, exhaust */}
      {(() => {
        const yb = G.botAt(G.xR) + 0.26, yt = G.topAt(G.xR) - 0.06, hz = Math.max(0.3, G.zAt(G.xR, (yb + yt) / 2) - 0.1);
        const [r0, r1] = [S.gh[0], S.gh[1]];
        const sl = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]), sa = Math.atan2(r1[1] - r0[1], r1[0] - r0[0]);
        // glass width follows the glasshouse: full width at the belt, tumblehome-narrowed at the roof
        const rwB = 2 * Math.min(ghW, G.hwAt(r0[0] + 0.05) * 0.9) * 0.86, rwT = 2 * ghW * 0.74 * 0.86;
        return <>
          {[[0, yb, hz * 2, 0.008], [0, yt, hz * 2, 0.008]].map(([z, y, w, h], k) => <mesh key={"sl" + k} position={[G.xR - 0.003, y, z]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[w, h]} /><meshBasicMaterial color="#121318" /></mesh>)}
          {[-1, 1].map((sd) => <mesh key={"sv" + sd} position={[G.xR - 0.003, (yb + yt) / 2, sd * hz]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.008, yt - yb]} /><meshBasicMaterial color="#121318" /></mesh>)}
          <group position={[(r0[0] + r1[0]) / 2 - 0.004, (r0[1] + r1[1]) / 2, 0]} rotation={[0, 0, sa - Math.PI / 2]}>
            <mesh rotation={[0, -Math.PI / 2, 0]} geometry={trapGeo(rwB + 0.02, rwT + 0.02, sl * 0.82, 0.05)}><meshStandardMaterial color="#111216" roughness={0.7} side={THREE.DoubleSide} userData={{ surf: "none" }} /></mesh>
            <mesh position={[-0.003, 0, 0]} rotation={[0, -Math.PI / 2, 0]} geometry={trapGeo(rwB, rwT, sl * 0.79, 0.04)}><meshPhysicalMaterial color="#1b2530" roughness={0.08} metalness={0.1} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={2.4} side={THREE.DoubleSide} userData={{ surf: "none" }} /></mesh>
            {/* rear headrests barely visible through the dark tint, high-level brake light */}
            {[-1, 1].map((sd) => <mesh key={"hr" + sd} position={[0.02, -sl * 0.2, sd * rwB * 0.26]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[ghW * 0.36, sl * 0.2]} /><meshBasicMaterial color="#0d1218" transparent opacity={0.35} /></mesh>)}
            <mesh position={[-0.008, sl * 0.36, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[rwT * 0.4, 0.022]} /><meshStandardMaterial color="#c0201a" emissive="#ff2a1a" emissiveIntensity={0.6} userData={{ surf: "none" }} /></mesh>
          </group>
          <group position={[G.xR - 0.06, G.botAt(G.xR) + 0.06, -hz * 0.75]} rotation={[0, 0, Math.PI / 2]}>
            <mesh><cylinderGeometry args={[0.04, 0.04, 0.2, 18, 1, true]} /><meshPhysicalMaterial color="#e8ecf0" roughness={0.12} metalness={1} side={THREE.DoubleSide} /></mesh>
            <mesh position={[0, 0.099, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.036, 16]} /><meshBasicMaterial color="#0a0a0c" side={THREE.DoubleSide} /></mesh>
          </group>
        </>;
      })()}
      {/* grille: frame + horizontal slats */}
      {S.grille ? (S.grille.kidney
        ? [-1, 1].map((sd) => <group key={"k" + sd} position={[G.xF - 0.004, S.grille!.y + 0.01, sd * 0.085]} rotation={[0, Math.PI / 2, 0]}>
            {/* sunk kidney: chrome lip as a real rounded ring, a dark recess set back into the nose, vertical slats in depth */}
            <mesh geometry={ringRectGeo(0.13, S.grille!.h + 0.03, 0.04, 0.012, 0.012)}><meshPhysicalMaterial color="#e6ebf1" roughness={0.1} metalness={1} envMapIntensity={1.8} /></mesh>
            <mesh position={[0, 0, -0.01]}><planeGeometry args={[0.11, S.grille!.h + 0.01]} /><meshStandardMaterial color="#0e0f13" roughness={0.9} userData={{ surf: "none" }} /></mesh>
            {[-0.036, -0.018, 0, 0.018, 0.036].map((x) => <mesh key={x} position={[x, 0, 0.0]}><boxGeometry args={[0.006, S.grille!.h, 0.02]} /><meshPhysicalMaterial color="#9aa1aa" roughness={0.25} metalness={1} /></mesh>)}
          </group>)
        : <group position={[G.xF + 0.004, S.grille.y, 0]} rotation={[0, Math.PI / 2, 0]} scale={[Math.min(1, (G.zAt(G.xF, S.grille.y) * 2 - 0.1) / (S.grille.w + 0.05)), 1, 1]}>
            <mesh><planeGeometry args={[S.grille.w + 0.05, S.grille.h + 0.05]} /><Cel c={trim} /></mesh>
            <mesh position={[0, 0, 0.004]}><planeGeometry args={[S.grille.w, S.grille.h]} /><Cel c="#121318" /></mesh>
            {Array.from({ length: Math.max(1, Math.round(S.grille.h / 0.05)) }).map((_, i) => <mesh key={i} position={[0, -S.grille!.h / 2 + 0.03 + i * 0.05, 0.008]}><planeGeometry args={[S.grille!.w, 0.012]} /><Cel c={trim} /></mesh>)}
          </group>) : null}
      {/* opening bonnet / boot lid (+ dark bay) */}
      {hOpen > 0.01 ? <group position={[S.gh[3][0] + 0.05, belt(S.gh[3][0]) + 0.03, 0]} rotation={[0, 0, -hOpen * 1.0]}>
        <CBox s={[xF - S.gh[3][0] - 0.1, 0.05, S.W * 0.86]} p={[(xF - S.gh[3][0]) / 2, 0, 0]} c={col} />
      </group> : null}
      {hOpen > 0.01 ? (() => { const cx = (xF + S.gh[3][0]) / 2, y = belt(cx) + 0.035; return <group>
        <CBox s={[xF - S.gh[3][0] - 0.25, 0.04, S.W * 0.8]} p={[cx, y, 0]} c="#22252e" />
        <CBox s={[0.7, 0.28, 0.5]} p={[cx - 0.05, y + 0.16, 0]} c="#8e96a3" />
        <CBox s={[0.72, 0.1, 0.42]} p={[cx - 0.05, y + 0.34, 0]} c="#c0392b" />
        <CBox s={[0.26, 0.2, 0.18]} p={[cx + 0.1, y + 0.12, S.W * 0.28]} c="#1e1e24" />
        <CCyl r={0.12} h={0.08} p={[cx + 0.3, y + 0.3, -S.W * 0.22]} c="#3a4250" />
        <CCyl r={0.07} h={0.16} p={[cx - 0.3, y + 0.12, S.W * 0.28]} c="#f2c230" />
      </group>; })() : null}
      {tOpen > 0.01 ? <group position={[S.gh[0][0] - 0.05, belt(S.gh[0][0]) + 0.03, 0]} rotation={[0, 0, tOpen * 1.0]}>
        <CBox s={[S.gh[0][0] - xR - 0.1, 0.05, S.W * 0.86]} p={[-(S.gh[0][0] - xR) / 2, 0, 0]} c={col} />
      </group> : null}
      {/* tyres sit fully inside the body line, under the arches */}
      {[S.wb / 2, -S.wb / 2].flatMap((x) => [-1, 1].map((sd) => (
        <group key={x + ":" + sd} position={[x, S.r, sd * (G.hwAt(x) * 0.95 - S.tw / 2 - 0.03)]} rotation={[0, sd < 0 ? Math.PI : 0, 0]}><CarWheel r={S.r} w={S.tw} spin={t * spin} hubcap={model === "jetfire" || model === "corvair"} /></group>
      )))}
      {[S.wb / 2, -S.wb / 2].flatMap((x) => [-1, 1].map((sd) => <Blob key={"bl" + x + sd} p={[x, 0, sd * (S.W / 2 - 0.2)]} w={0.8} d={0.4} o={0.45} />))}
      <Blob p={[0, 0, 0]} w={S.L * 0.95} d={S.W * 0.9} o={0.25} />
      {children}
    </group>
  );
};

// ---------- F1 (turbo era): monocoque, low nose, multi-plane wings, side pods, airbox, open cockpit, wide tyres + visible suspension ----------
export const F1: React.FC<{ pos?: V3; rotY?: number; color?: string; accent?: string; spin?: number }> = ({ pos = [0, 0, 0], rotY = 0, color = "#f2c230", accent = "#1e1e24", spin = 20 }) => {
  const t = useSec();
  const mono = useMemo(() => {
    const xs = Array.from({ length: 61 }, (_, i) => -1.75 + (4.1 * i) / 60);
    const top = smooth(xs.map((x) => interp([[-1.75, 0.62], [-0.6, 0.78], [-0.45, 1.08], [-0.15, 1.1], [0.05, 0.74], [0.6, 0.62], [2.35, 0.3]], x)), 3);
    return loftGeo(xs.map((x, i) => ({ x, b: 0.14, t: top[i], wb: x > 0.6 ? 0.36 - 0.24 * ((x - 0.6) / 1.75) : 0.38, wt: x > 0.6 ? 0.26 - 0.18 * ((x - 0.6) / 1.75) : x > -0.5 && x < 0.1 ? 0.15 : 0.3 })), 3.2);
  }, []);
  const pod = useMemo(() => {
    const xs = Array.from({ length: 31 }, (_, i) => -1.4 + (1.95 * i) / 30);
    return loftGeo(xs.map((x) => { const u = (x + 1.4) / 1.95; return { x, b: 0.14, t: 0.5 + 0.1 * Math.sin(u * Math.PI) - (u > 0.85 ? (u - 0.85) * 1.6 : 0), wb: 0.27, wt: 0.24 }; }), 4);
  }, []);
  const wheels: [number, number, number, number][] = [[1.6, 0.33, 0.3, 0.92], [-1.5, 0.4, 0.46, 0.86]];
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh geometry={mono} castShadow receiveShadow><Cel c={color} /></mesh>
      {[-1, 1].map((sd) => <mesh key={sd} geometry={pod} position={[0, 0, sd * 0.66]} castShadow receiveShadow><Cel c={color} /></mesh>)}
      <CBox s={[2.6, 0.03, 0.1]} p={[0.9, 0.5, 0]} c={accent} />
      {/* open cockpit: helmet + roll hoop + mirrors */}
      <mesh position={[0.18, 0.93, 0]} castShadow><sphereGeometry args={[0.15, 20, 14]} /><Cel c="#f4f4f2" /></mesh>
      <CBox s={[0.1, 0.06, 0.22]} p={[0.3, 0.95, 0]} c="#1e1e24" />
      {[-1, 1].map((sd) => <group key={"mi" + sd}><CCyl r={0.012} h={0.18} p={[0.45, 0.82, sd * 0.32]} c="#1e1e24" /><CBox s={[0.04, 0.06, 0.12]} p={[0.45, 0.92, sd * 0.34]} c={color} /></group>)}
      {/* front wing: 2 planes + end plates; rear wing: 3 planes on pylons + big end plates */}
      {[0, 1, 2].map((i) => <CBox key={"fw" + i} s={[0.42 - i * 0.1, 0.04, 2.1]} p={[2.25 - i * 0.22, 0.13 + i * 0.075, 0]} r={[0, 0, 0.06 + i * 0.14]} c={i === 1 ? accent : color} />)}
      {[-1.06, 1.06].map((z) => <CBox key={"fe" + z} s={[0.72, 0.34, 0.035]} p={[2.08, 0.23, z]} c={accent} />)}
      {[-0.2, 0.2].map((z) => <CBox key={"fp" + z} s={[0.06, 0.16, 0.035]} p={[2.15, 0.22, z]} c="#2a2a30" />)}
      {/* roll hoop behind the driver + steering wheel */}
      {[-1, 1].map((sd) => <CCyl key={"rh" + sd} r={0.03} h={0.42} p={[-0.18, 1.02, sd * 0.13]} rot={[sd * 0.25, 0, 0]} c="#2a2a30" />)}
      <mesh position={[-0.18, 1.22, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.03, 8, 16, Math.PI]} /><Cel c="#2a2a30" /></mesh>
      <mesh position={[0.42, 0.86, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.09, 0.018, 8, 18]} /><Cel c="#1e1e24" /></mesh>
      {[0, 1, 2].map((i) => <CBox key={"rw" + i} s={[0.36 - i * 0.06, 0.04, 1.15]} p={[-2.05 + i * 0.14, 1.08 + i * 0.08, 0]} r={[0, 0, -0.1 - i * 0.12]} c={i === 0 ? color : accent} />)}
      {[-0.6, 0.6].map((z) => <CBox key={"re" + z} s={[0.65, 0.6, 0.03]} p={[-1.95, 1.0, z]} c={accent} />)}
      {[-0.12, 0.12].map((z) => <CBox key={"py" + z} s={[0.06, 0.45, 0.04]} p={[-1.88, 0.8, z]} c="#2a2a30" />)}
      {/* exposed turbo + exhaust */}
      <mesh position={[-1.78, 0.6, 0.2]} castShadow><sphereGeometry args={[0.14, 14, 10]} /><Cel c="#c46a3a" emissive="#ff5a1e" ei={0.3} /></mesh>
      <CCyl r={0.07} h={0.4} p={[-2.0, 0.5, 0.2]} rot={[0, 0, Math.PI / 2]} c="#5a4a3a" />
      {/* suspension wishbones (upper + lower) to each wheel hub + tyres */}
      {wheels.flatMap(([x, r, w, z]) => [-1, 1].flatMap((sd) => [
        <Tube key={"wu" + x + sd} a={[x - 0.25, 0.48, sd * 0.3]} b={[x, r + 0.1, sd * (z - w / 2 - 0.02)]} r={0.022} c="#2a2a30" />,
        <Tube key={"wl" + x + sd} a={[x + 0.25, 0.22, sd * 0.3]} b={[x, r - 0.1, sd * (z - w / 2 - 0.02)]} r={0.022} c="#2a2a30" />,
        <group key={"w" + x + sd} position={[x, r, sd * z]} rotation={[0, sd < 0 ? Math.PI : 0, 0]}><CarWheel r={r} w={w} spin={t * spin} spokes={6} rim="#d8dce4" /></group>,
        <Blob key={"b" + x + sd} p={[x, 0, sd * z]} w={0.9} d={0.5} o={0.5} />,
      ]))}
      <Blob p={[0, 0, 0]} w={4.4} d={1.8} o={0.25} />
    </group>
  );
};

// ---------- aircraft: lathe fuselage, wings with an airfoil section, taper + dihedral, tail, framed canopy, props, gear ----------
// wing from root to tip along +Z: chord tapers, leading edge sweeps back, tip rises with dihedral
export const wingGeo = (span: number, root: number, tip: number, sweep = 0.2, dihedral = 0.06, thick = 0.12, segs = 12) => {
  const af = (u: number) => { const yt = 5 * thick * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4); return yt; };
  const M = 16, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const s = i / segs, c = root + (tip - root) * s, xLE = -sweep * s * span, y = Math.tan(dihedral) * s * span, z = s * span;
    for (let j = 0; j <= M * 2; j++) {
      const top = j <= M, u = top ? 1 - j / M : (j - M) / M, yt = af(Math.max(1e-4, u)) * c;
      pos.push(xLE - u * c + c * 0.25, y + (top ? yt : -yt), z);
    }
  }
  const R = M * 2 + 1;
  for (let i = 0; i < segs; i++) for (let j = 0; j < M * 2; j++) { const a = i * R + j, b = a + R; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const latheX = (prof: P2[], seg = 40) => { const g = new THREE.LatheGeometry(prof.map(([x, r]) => new THREE.Vector2(Math.max(0.001, r), x)), seg); g.rotateZ(-Math.PI / 2); return g; };
const Propeller: React.FC<{ r: number; n?: number; spin: number; hub?: string }> = ({ r, n = 3, spin, hub = "#d8dce4" }) => (
  <group rotation={[spin, 0, 0]}>
    {/* polished chrome spinner (cone + back plate), the old hub colour stays as a thin ring */}
    <mesh rotation={[0, 0, -Math.PI / 2]} position={[r * 0.08, 0, 0]} castShadow><coneGeometry args={[r * 0.15, r * 0.42, 32]} /><meshPhysicalMaterial color="#eef1f5" roughness={0.05} metalness={1} clearcoat={1} envMapIntensity={1.4} /></mesh>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[r * 0.15, r * 0.15, r * 0.12, 32]} /><meshPhysicalMaterial color="#d8dde4" roughness={0.08} metalness={1} /></mesh>
    <mesh rotation={[0, 0, Math.PI / 2]} position={[-r * 0.07, 0, 0]}><cylinderGeometry args={[r * 0.155, r * 0.155, r * 0.02, 32]} /><Cel c={hub} /></mesh>
    {Array.from({ length: n }).map((_, i) => (
      // the blade runs along +Y from the hub; its only rotation is the pitch about that same axis (no bend at the tip)
      <group key={i} rotation={[(i / n) * TAU, 0, 0]}>
        <group position={[0, r * 0.12, 0]} rotation={[0, 0.55, 0]}>
          <mesh position={[0, r * 0.44, 0]} scale={[0.028, r * 0.46, r * 0.085]} castShadow><sphereGeometry args={[1, 16, 12]} /><Cel c="#3f434c" /></mesh>
          <mesh position={[0, r * 0.82, 0]} scale={[0.0285, r * 0.08, r * 0.05]}><sphereGeometry args={[1, 12, 8]} /><Cel c="#f2c230" /></mesh>
        </group>
      </group>
    ))}
    <mesh rotation={[0, Math.PI / 2, 0]} layers={LAYER_FX}><circleGeometry args={[r * 0.98, 40]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.1} depthWrite={false} /></mesh>
  </group>
);
const Gear: React.FC<{ p: V3; h?: number; r?: number }> = ({ p, h = 0.9, r = 0.28 }) => (
  <group position={p}>
    <CCyl r={0.04} h={h} p={[0, -h / 2, 0]} c="#3a4250" />
    <group position={[0, -h, 0]} rotation={[0, Math.PI / 2, 0]}><CarWheel r={r} w={0.16} hubcap /></group>
  </group>
);
/** cockpit rim centre of the biplane (aircraft space): seat a pilot at this point (feet ≈ 0.45 below it) */
export const BIPLANE_COCKPIT: V3 = [-0.45, 0.37, 0];
export const Aircraft: React.FC<{ pos?: V3; rot?: V3; s?: number; kind?: "bomber" | "fighter" | "biplane"; color?: string; accent?: string; gear?: boolean; turbo?: N }> = ({
  pos = [0, 0, 0], rot = [0, 0, 0], s = 1, kind = "bomber", color = "#b9c0c8", accent = "#2f4e8a", gear = false, turbo = 0,
}) => {
  const t = useSec();
  const g = clamp(val(turbo, t));
  const spin = t * 50;
  const G = useMemo(() => {
    if (kind === "bomber") return {
      fusProf: [[-4.4, 0.18], [-3.0, 0.44], [-1.0, 0.64], [1.0, 0.68], [3.0, 0.62], [3.6, 0.54]], fus: latheX([[-4.6, 0.04], [-4.2, 0.2], [-3.0, 0.44], [-1.0, 0.64], [1.0, 0.68], [3.0, 0.62], [3.7, 0.53]]),
      nose: latheX([[3.69, 0.535], [3.9, 0.48], [4.1, 0.4], [4.28, 0.27], [4.38, 0.14], [4.42, 0.02]]),
      wa: [6.0, 2.4, 1.0, 0.45, 0.07], wing: wingGeo(6.0, 2.4, 1.0, 0.45, 0.07, 0.2), tail: wingGeo(2.1, 1.1, 0.5, 0.3, 0.02, 0.12), fin: wingGeo(2.3, 2.2, 0.8, 1.1, 0, 0.12),
      wingY: -0.12, wingX: 0.6, tailX: -3.7, finX: -3.5,
    };
    if (kind === "fighter") return {
      fusProf: [[-2.1, 0.25], [-1.0, 0.52], [0.4, 0.68], [1.6, 0.7], [2.3, 0.64]], fus: latheX([[-2.6, 0.05], [-2.2, 0.22], [-1.0, 0.52], [0.4, 0.68], [1.6, 0.7], [2.3, 0.64], [2.45, 0.42], [2.52, 0.05]]),
      wa: [3.0, 1.5, 0.7, 0.15, 0.09], wing: wingGeo(3.0, 1.5, 0.7, 0.15, 0.09, 0.14), tail: wingGeo(1.05, 0.7, 0.35, 0.15, 0.02, 0.1), fin: wingGeo(1.2, 1.0, 0.45, 0.5, 0, 0.1),
      wingY: -0.38, wingX: 0.55, tailX: -2.05, finX: -1.95,
    };
    return { fusProf: [[-1.35, 0.29], [0.2, 0.44], [1.6, 0.48], [1.95, 0.43]], fus: latheX([[-2.2, 0.07], [-1.4, 0.28], [0.2, 0.44], [1.6, 0.48], [2.0, 0.42], [2.12, 0.06]], 40),
      wa: [3.8, 1.1, 1.1, 0, 0.02], wing: wingGeo(3.8, 1.1, 1.1, 0, 0.02, 0.12), tail: wingGeo(1.2, 0.6, 0.4, 0.1, 0, 0.1), fin: wingGeo(1.0, 0.7, 0.35, 0.3, 0, 0.1),
      wingY: 0.55, wingX: 0.75, tailX: -1.65, finX: -1.75 };
  }, [kind]);
  // control surfaces cut into the trailing edge: ailerons on the outer span (slightly deflected), flaps inboard, dark hinge lines
  const ctrl = (x: number, y: number, s0: number, s1: number, defl: number, key: string) => {
    const [span, root, tip, sweep, dih] = G.wa as number[];
    const sm = (s0 + s1) / 2, c = root + (tip - root) * sm, xTE = -sweep * sm * span - 0.75 * c, len = 0.24 * c;
    const zc = sm * span, yy = Math.tan(dih) * zc, L = (s1 - s0) * span;
    return [-1, 1].map((sd) => <group key={key + sd} position={[x + xTE + len / 2, y + yy + 0.012, sd * zc]}>
      <group position={[len / 2, 0, 0]} rotation={[0, 0, -defl]}><mesh position={[-len / 2, 0, 0]} castShadow><boxGeometry args={[len, 0.022, L - 0.04]} /><Cel c={mixc(color, "#000000", 0.06)} k="panel" metal={0.35} rough={0.42} /></mesh></group>
      <mesh position={[len / 2 + 0.006, 0.018, 0]}><boxGeometry args={[0.012, 0.012, L]} /><meshBasicMaterial color="#1a1c22" /></mesh>
      {[-1, 1].map((e) => <mesh key={e} position={[0, 0.012, e * (L / 2 - 0.02)]}><boxGeometry args={[len, 0.014, 0.01]} /><meshBasicMaterial color="#1a1c22" /></mesh>)}
    </group>);
  };
  const Wings: React.FC<{ y: number; x: number; ail?: boolean; flap?: boolean }> = ({ y, x, ail = true, flap = true }) => <>
    <mesh geometry={G.wing} position={[x, y, 0]} castShadow receiveShadow><Cel c={color} k="panel" metal={0.35} rough={0.4} /></mesh>
    <mesh geometry={G.wing} position={[x, y, 0]} scale={[1, 1, -1]} castShadow receiveShadow><Cel c={color} side={THREE.DoubleSide} k="panel" metal={0.35} rough={0.4} /></mesh>
    {ail ? ctrl(x, y, 0.58, 0.95, 0.1, "ail") : null}
    {flap ? ctrl(x, y, kind === "biplane" ? 0.16 : 0.2, 0.52, 0.05, "flap") : null}
  </>;
  // two-tone "cheat line" stripes running along both sides of the fuselage
  const stripes = useMemo(() => {
    const prof = G.fusProf as P2[];
    const mk = (a: number, l: number) => { const g = new THREE.LatheGeometry(prof.map(([x, r]) => new THREE.Vector2(Math.max(0.001, r * 1.012), x)), 6, a, l); g.rotateZ(-Math.PI / 2); return g; };
    return [mk(-0.07, 0.12), mk(Math.PI - 0.05, 0.12), mk(0.08, 0.035), mk(Math.PI + 0.1, 0.035)];
  }, [kind]);
  return (
    <group position={pos} rotation={rot} scale={s}>
      <mesh geometry={G.fus} castShadow receiveShadow><Cel c={color} k="panel" metal={0.35} rough={0.4} /></mesh>
      {stripes.map((g2, i) => <mesh key={"st" + i} geometry={g2}><Cel c={i < 2 ? accent : "#f4f1e8"} k="gloss" rough={0.3} /></mesh>)}
      <Wings y={G.wingY} x={G.wingX} flap={kind !== "biplane"} />
      {kind === "biplane" ? <Wings y={-0.42} x={0.75} ail={false} /> : null}
      <mesh geometry={G.tail} position={[G.tailX, 0.15, 0]} castShadow><Cel c={color} /></mesh>
      <mesh geometry={G.tail} position={[G.tailX, 0.15, 0]} scale={[1, 1, -1]} castShadow><Cel c={color} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={G.fin} position={[G.finX, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow><Cel c={color} side={THREE.DoubleSide} /></mesh>
      {/* national-style roundels avoided: a simple accent band */}
      <mesh position={[G.tailX + 0.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[kind === "bomber" ? 0.5 : 0.42, kind === "bomber" ? 0.5 : 0.42, 0.18, 24, 1, true]} /><Cel c={accent} side={THREE.DoubleSide} /></mesh>
      {kind === "bomber" ? <>
        {"nose" in G && G.nose ? <mesh geometry={G.nose}><meshToonMaterial color="#a9d4f2" gradientMap={celRamp(2)} transparent opacity={0.72} /></mesh> : null}
        {/* cockpit: a low blister sunk into the fuselage so it follows its curve */}
        <mesh position={[2.85, 0.42, 0]} scale={[0.7, 0.3, 0.42]}><sphereGeometry args={[1, 28, 18]} /><meshToonMaterial color="#8fbfe6" gradientMap={celRamp(2)} transparent opacity={0.8} /></mesh>
        <mesh position={[1.8, 0.68, 0]} scale={0.3}><sphereGeometry args={[1, 16, 12]} /><meshToonMaterial color="#9fc8e8" gradientMap={celRamp(2)} transparent opacity={0.6} /></mesh>
        <mesh position={[0.2, -0.64, 0]} scale={0.3}><sphereGeometry args={[1, 16, 12]} /><Cel c="#3a4250" /></mesh>
        {[-0.12, 0.12].map((z) => <CCyl key={z} r={0.025} h={0.6} p={[0.45, -0.66, z]} rot={[0, 0, Math.PI / 2]} c="#1e1e24" />)}
        <mesh position={[-4.4, 0.05, 0]} scale={[0.3, 0.26, 0.26]}><sphereGeometry args={[1, 14, 10]} /><meshToonMaterial color="#9fc8e8" gradientMap={celRamp(2)} transparent opacity={0.6} /></mesh>
        {[-3.4, -1.75, 1.75, 3.4].map((z) => (
          <group key={z} position={[1.2 - Math.abs(z) * 0.08, -0.12 + Math.abs(z) * 0.07 * 0.12, z]}>
            <mesh rotation={[0, 0, -Math.PI / 2]} castShadow><cylinderGeometry args={[0.34, 0.42, 1.7, 24]} /><Cel c={color} /></mesh>
            <mesh position={[-1.4, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.32, 0.06, 1.3, 20]} /><Cel c={color} /></mesh>
            <mesh position={[0.86, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.37, 0.06, 10, 28]} /><Cel c="#3a3f4a" /></mesh>
            <group position={[0.98, 0, 0]}><Propeller r={1.1} spin={spin + z} /></group>
            <mesh position={[-0.5, -0.4, 0]} scale={0.17} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color="#ff5a1e" toneMapped={false} transparent opacity={0.15 + 0.85 * g} /></mesh>
          </group>
        ))}
      </> : null}
      {kind === "fighter" ? <>
        <mesh position={[0.5, 0.62, 0]} scale={[0.75, 0.32, 0.3]}><sphereGeometry args={[1, 20, 14]} /><meshToonMaterial color="#bfe0f6" gradientMap={celRamp(2)} transparent opacity={0.6} /></mesh>
        {[0.25, 0.75].map((x) => <mesh key={x} position={[x, 0.62, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.3, 0.015, 6, 20, Math.PI]} /><Cel c="#2a2a30" /></mesh>)}
        <mesh position={[2.42, -0.08, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.55, 0.09, 10, 30]} /><Cel c="#3a3f4a" /></mesh>
        <group position={[2.58, 0, 0]}><Propeller r={1.3} n={4} spin={spin} /></group>
        <mesh position={[-1.4, -0.3, 0]} scale={0.24} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color="#ff5a1e" toneMapped={false} transparent opacity={0.15 + 0.85 * g} /></mesh>
        {[-0.18, 0.18].map((z) => <mesh key={z} position={[0.5, -0.3, z]} rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}><cylinderGeometry args={[0.07, 0.07, 3.8, 8]} /><meshBasicMaterial color={z < 0 ? "#7fc8ff" : "#ff8a3a"} toneMapped={false} transparent opacity={0.85 * g} /></mesh>)}
      </> : null}
      {kind === "biplane" ? <>
        {[-2.6, -1.2, 1.2, 2.6].flatMap((z) => [0.35, 1.0].map((x) => <CCyl key={z + ":" + x} r={0.025} h={0.97} p={[x, 0.07, z]} c="#5a4a3a" />))}
        <CBox s={[0.3, 0.5, 0.6]} p={[1.9, 0.05, 0]} c="#3a3f4a" />
        {/* side exhausts: three short stacks per side merging into a pipe running aft */}
        {[-1, 1].map((sd) => <group key={"ex" + sd}>
          {[1.35, 1.55, 1.75].map((x) => <mesh key={x} position={[x, -0.08, sd * 0.47]} rotation={[sd * 0.5, 0, 0]}><cylinderGeometry args={[0.035, 0.04, 0.16, 12]} /><meshPhysicalMaterial color="#5a4a40" roughness={0.55} metalness={0.8} userData={{ surf: "cast" }} /></mesh>)}
          <mesh position={[1.05, -0.12, sd * 0.53]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.045, 0.05, 0.95, 14]} /><meshPhysicalMaterial color="#4a3c34" roughness={0.6} metalness={0.8} userData={{ surf: "cast" }} /></mesh>
          <mesh position={[0.56, -0.12, sd * 0.53]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.045, 0.06, 14, 1, true]} /><meshBasicMaterial color="#120c0a" side={THREE.DoubleSide} /></mesh>
        </group>)}
        {/* fixed main gear: V struts with oleo shock absorbers, axle, treaded tyres; tail skid */}
        {[-1, 1].map((sd) => <group key={"mg" + sd}>
          {[[0.55, 0.32], [1.15, 0.32]].map(([x0], k2) => { const a: V3 = [x0, -0.42, sd * 0.28], b: V3 = [0.85, -1.08, sd * 0.72]; const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return <group key={k2} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q}>
            <mesh><cylinderGeometry args={[0.025, 0.025, L, 10]} /><meshPhysicalMaterial color="#3a3f4a" roughness={0.4} metalness={0.8} /></mesh>
            {k2 === 0 ? <><mesh position={[0, -L * 0.12, 0]}><cylinderGeometry args={[0.05, 0.05, L * 0.34, 14]} /><meshPhysicalMaterial color="#eef1f5" roughness={0.08} metalness={1} /></mesh>
              <mesh position={[0, L * 0.1, 0]}><cylinderGeometry args={[0.06, 0.06, L * 0.12, 14]} /><meshStandardMaterial color="#141418" roughness={0.9} /></mesh></> : null}
          </group>; })}
          <group position={[0.85, -1.08, sd * 0.86]}>
            <mesh rotation={[0, 0, 0]}><torusGeometry args={[0.24, 0.085, 14, 36]} /><meshStandardMaterial color="#1e1e22" roughness={0.85} userData={{ surf: "rubber" }} /></mesh>
            {Array.from({ length: 28 }).map((_, k2) => { const a = (k2 / 28) * TAU; return <mesh key={k2} position={[Math.cos(a) * 0.322, Math.sin(a) * 0.322, 0]} rotation={[0, 0, a]}><boxGeometry args={[0.02, 0.03, 0.12]} /><meshStandardMaterial color="#18181c" roughness={0.9} /></mesh>; })}
            <mesh><cylinderGeometry args={[0.17, 0.17, 0.1, 28]} /><meshPhysicalMaterial color="#c9ced6" roughness={0.2} metalness={1} /></mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.11, 28]} /><meshPhysicalMaterial color="#c9ced6" roughness={0.2} metalness={1} /></mesh>
          </group>
        </group>)}
        <mesh position={[0.85, -1.08, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 1.8, 12]} /><meshPhysicalMaterial color="#3a3f4a" roughness={0.4} metalness={0.8} /></mesh>
        <mesh position={[-1.95, -0.2, 0]} rotation={[0, 0, 0.9]}><cylinderGeometry args={[0.02, 0.03, 0.45, 8]} /><meshPhysicalMaterial color="#3a3f4a" roughness={0.4} metalness={0.8} /></mesh>
        {/* open cockpit behind the upper wing: dark well, padded leather coaming, seat back, small windscreen */}
        <group position={BIPLANE_COCKPIT}>
          <mesh position={[0, -0.02, 0]} scale={[1.35, 1, 1]}><cylinderGeometry args={[0.29, 0.25, 0.06, 32]} /><meshStandardMaterial color="#121014" roughness={0.9} userData={{ surf: "none" }} /></mesh>
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.35, 1, 1]} castShadow><torusGeometry args={[0.3, 0.05, 12, 40]} /><Cel c="#5a3422" k="fabric" rough={0.6} /></mesh>
          <CBox s={[0.08, 0.34, 0.44]} p={[-0.36, 0.12, 0]} r={[0, 0, 0.18]} c="#6a3e26" k="fabric" />
          {/* instrument panel facing the pilot: walnut board, four analogue dials with chrome bezels + needles */}
          <group position={[0.3, 0.07, 0]}>
            <mesh><boxGeometry args={[0.03, 0.17, 0.5]} /><meshStandardMaterial color="#4a2e1c" roughness={0.45} userData={{ surf: "wood" }} /></mesh>
            {[[-0.16, 0.02], [-0.05, 0.03], [0.06, 0.03], [0.17, 0.01]].map(([z, y], i) => <group key={i} position={[-0.016, y, z]} rotation={[0, -Math.PI / 2, 0]}>
              <mesh><circleGeometry args={[0.04, 24]} /><meshStandardMaterial color="#f2efe4" roughness={0.6} userData={{ surf: "none" }} /></mesh>
              <mesh position={[0, 0, 0.002]}><torusGeometry args={[0.042, 0.007, 6, 24]} /><meshPhysicalMaterial color="#e8ecf0" roughness={0.1} metalness={1} /></mesh>
              <mesh position={[0.008, 0.008, 0.003]} rotation={[0, 0, -0.8 + i * 0.5]}><planeGeometry args={[0.004, 0.034]} /><meshBasicMaterial color="#c0221a" /></mesh>
              {Array.from({ length: 8 }).map((_, k2) => { const a = -2.2 + k2 * 0.63; return <mesh key={k2} position={[Math.sin(a) * 0.032, Math.cos(a) * 0.032, 0.002]} rotation={[0, 0, -a]}><planeGeometry args={[0.003, 0.009]} /><meshBasicMaterial color="#1e1e24" /></mesh>; })}
            </group>)}
          </group>
          <group position={[0.42, 0.06, 0]} rotation={[0, 0, 0.5]}>
            <mesh position={[-0.32, 0.11, 0]}><cylinderGeometry args={[0.32, 0.32, 0.22, 28, 1, true, Math.PI / 2 - 0.68, 1.36]} /><meshPhysicalMaterial color="#d8ecff" roughness={0.04} transparent opacity={0.32} clearcoat={1} depthWrite={false} userData={{ surf: "none" }} /></mesh>
            <group position={[-0.32, 0.222, 0]} rotation={[Math.PI / 2, 0, 0]}><mesh rotation={[0, 0, -0.68]}><torusGeometry args={[0.32, 0.012, 6, 28, 1.36]} /><meshPhysicalMaterial color="#c9ced6" roughness={0.15} metalness={1} /></mesh></group>
            <CBox s={[0.025, 0.22, 0.025]} p={[-0.07, 0.11, 0.2]} c="#c9ced6" metal={1} rough={0.15} />
            <CBox s={[0.025, 0.22, 0.025]} p={[-0.07, 0.11, -0.2]} c="#c9ced6" metal={1} rough={0.15} />
          </group>
        </group>
        <group position={[2.18, 0, 0]}><Propeller r={1.0} n={2} spin={spin} hub="#8a6a4a" /></group>
        <mesh position={[0.6, 0.0, 0.32]} scale={0.18} layers={LAYER_FX}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color="#ff5a1e" toneMapped={false} transparent opacity={0.15 + 0.85 * g} /></mesh>
      </> : null}
      {gear ? (kind === "bomber"
        ? <>{[-1.75, 1.75].map((z) => <Gear key={z} p={[0.9, -0.3, z]} h={1.0} r={0.4} />)}<Gear p={[-3.9, -0.1, 0]} h={0.4} r={0.18} /></>
        : <>{[-0.9, 0.9].map((z) => <Gear key={z} p={[0.9, -0.4, z]} h={0.8} r={0.3} />)}<Gear p={[-2.2, -0.1, 0]} h={0.3} r={0.12} /></>) : null}
    </group>
  );
};

// ---------- ship: hull with a sharp bow, antifouling / topsides, deck + railings, stepped superstructure, portholes, funnels, smoke, wake ----------
export const Ship: React.FC<{ pos?: V3; s?: number; smoke?: N; speed?: number; hull?: string; funnel?: string }> = ({ pos = [0, 0, 0], s = 1, smoke = 1, speed = 1, hull = "#1f2a3a", funnel = "#e0a83a" }) => {
  const t = useSec();
  const k = clamp(val(smoke, t));
  const L = 13, B = 2.6;
  const half = (x: number) => { const u = (x + L / 2) / L; return (B / 2) * (u > 0.75 ? Math.sqrt(Math.max(0, 1 - ((u - 0.75) / 0.25) ** 2)) : u < 0.08 ? 0.75 + 0.25 * Math.sqrt(u / 0.08) : 1); };
  const hullG = useMemo(() => loftGeo(Array.from({ length: 61 }, (_, i) => { const x = -L / 2 + (L * i) / 60; const w = Math.max(0.02, half(x)); return { x, b: -0.6, t: 1.3 + (x > L * 0.25 ? (x - L * 0.25) * 0.08 : 0), wb: w * 0.75, wt: w }; }), 3.0), []);
  const redG = useMemo(() => loftGeo(Array.from({ length: 61 }, (_, i) => { const x = -L / 2 + (L * i) / 60; const w = Math.max(0.02, half(x)); return { x, b: -0.62, t: 0.15, wb: w * 0.76 + 0.01, wt: w * 0.86 + 0.015 }; }), 3.0), []);
  const deckG = useMemo(() => { const sh = new THREE.Shape(); const n = 40; for (let i = 0; i <= n; i++) { const x = -L / 2 + (L * i) / n; i ? sh.lineTo(x, half(x) * 0.96) : sh.moveTo(x, half(x) * 0.96); } for (let i = n; i >= 0; i--) { const x = -L / 2 + (L * i) / n; sh.lineTo(x, -half(x) * 0.96); } const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g; }, []);
  const bob = Math.sin(t * 1.2) * 0.05;
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]} rotation={[0, 0, Math.sin(t * 0.8) * 0.01]} scale={s}>
      <mesh geometry={hullG} castShadow receiveShadow><Cel c={hull} /></mesh>
      <mesh geometry={redG}><Cel c="#b8392f" /></mesh>
      <mesh geometry={deckG} position={[0, 1.3, 0]} receiveShadow><Cel c="#b8956a" /></mesh>
      {/* railings along the deck edge */}
      {Array.from({ length: 26 }).flatMap((_, i) => { const x = -L / 2 + 0.4 + i * ((L - 0.8) / 25); return [-1, 1].map((sd) => <CCyl key={i + ":" + sd} r={0.02} h={0.5} p={[x, 1.55, sd * half(x) * 0.94]} c="#f4f2ea" />); })}
      {[-1, 1].map((sd) => <mesh key={"rail" + sd} position={[0, 1.8, sd * (B / 2) * 0.94]}><boxGeometry args={[L * 0.94, 0.03, 0.03]} /><Cel c="#f4f2ea" /></mesh>)}
      {/* stepped superstructure with windows */}
      {[[8.0, 0.9, 1.75, 2.1], [6.2, 0.8, 2.6, 1.85], [3.8, 0.7, 3.35, 1.55]].map(([w, h, y, d], i) => (
        <group key={i}>
          <CBox s={[w, h, d]} p={[-0.8, y, 0]} c="#f4f2ea" />
          {Array.from({ length: Math.round(w * 2.2) }).flatMap((_, j) => [-1, 1].map((sd) => <mesh key={j + ":" + sd} position={[-0.8 - w / 2 + 0.3 + j * 0.45, y + 0.06, sd * (d / 2 + 0.005)]}><planeGeometry args={[0.2, 0.2]} /><Cel c="#2f4b6e" side={THREE.DoubleSide} /></mesh>))}
        </group>
      ))}
      {/* portholes on the hull */}
      {Array.from({ length: 18 }).flatMap((_, j) => { const x = -5.4 + j * 0.6; return [-1, 1].map((sd) => <mesh key={"p" + j + sd} position={[x, 0.75, sd * (half(x) + 0.01)]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}><circleGeometry args={[0.07, 12]} /><Cel c="#e6ecf4" /></mesh>); })}
      {/* boot-topping stripe at the waterline (follows the hull) */}
      {Array.from({ length: 40 }).flatMap((_, i) => { const x = -L / 2 + 0.2 + (L - 0.4) * (i / 39); const w = half(x); return w > 0.05 ? [-1, 1].map((sd) => <mesh key={"bt" + i + sd} position={[x, 0.17, sd * (w * 0.86 + 0.018)]}><boxGeometry args={[(L - 0.4) / 39 + 0.02, 0.05, 0.01]} /><Cel c="#f4f2ea" /></mesh>) : []; })}
      {/* davits holding the lifeboats */}
      {[-3.6, -1.2, 1.2].flatMap((x) => [-1, 1].flatMap((sd) => [-0.35, 0.35].map((dx) => <CBox key={"dv" + x + sd + dx} s={[0.05, 0.5, 0.05]} p={[x + dx, 3.25, sd * 1.0]} c="#f4f2ea" />)))}
      {/* deck crane forward + anchor */}
      <group position={[4.2, 1.3, 0]}><CCyl r={0.08} h={1.2} p={[0, 0.6, 0]} c="#c0392b" /><CBox s={[1.4, 0.07, 0.07]} p={[0.5, 1.25, 0]} r={[0, 0, 0.35]} c="#c0392b" /><CCyl r={0.01} h={0.8} p={[1.1, 1.05, 0]} c="#1e1e24" /></group>
      {[-1, 1].map((sd) => { const ax = 5.3, w = half(ax); return <group key={"an" + sd} position={[ax, 0.95, sd * (w * 0.93 + 0.02)]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}>
        <mesh position={[0, 0.2, 0]}><circleGeometry args={[0.08, 14]} /><Cel c="#111216" /></mesh>
        <CBox s={[0.06, 0.38, 0.04]} p={[0, -0.02, 0.01]} c="#2a2a30" />
        <mesh position={[0, -0.2, 0.01]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.15, 0.03, 6, 14, Math.PI]} /><Cel c="#2a2a30" /></mesh>
        <CBox s={[0.22, 0.04, 0.04]} p={[0, 0.14, 0.01]} c="#2a2a30" />
      </group>; })}
      {/* lifeboats hanging from davits along both sides of the boat deck */}
      {[-3.8, -2.2, -0.6, 1.0].flatMap((x) => [-1, 1].map((sd) => <group key={"lb" + x + sd} position={[x, 3.15, sd * 1.06]}>
        <mesh scale={[0.6, 0.17, 0.2]} castShadow><sphereGeometry args={[1, 16, 10]} /><Cel c="#f4f2ea" /></mesh>
        <mesh position={[0, 0.06, 0]} scale={[0.56, 0.03, 0.17]}><sphereGeometry args={[1, 16, 8]} /><Cel c="#c0392b" /></mesh>
        {[-0.45, 0.45].map((dx) => <group key={dx}><CBox s={[0.04, 0.45, 0.04]} p={[dx, 0.25, -sd * 0.08]} c="#f4f2ea" /><CBox s={[0.04, 0.04, 0.18]} p={[dx, 0.46, 0]} c="#f4f2ea" /></group>)}
      </group>))}

      {/* funnels with bands + smoke */}
      {[-1.8, 0.8].map((x) => (
        <group key={x}>
          <CCyl r={0.46} r2={0.42} h={2.2} p={[x, 4.4, 0]} c={funnel} />
          <CCyl r={0.465} h={0.42} p={[x, 5.3, 0]} c="#1f1f26" />
          <CCyl r={0.465} h={0.12} p={[x, 4.6, 0]} c="#f4f2ea" />
          {Array.from({ length: 6 }).map((_, i) => { const u = (t * 0.4 + i / 6) % 1; return k > 0.02 ? <mesh key={i} position={[x - u * 3.2, 5.8 + u * 2.4, (hash(i + x * 3) - 0.5) * 0.4]} scale={(0.45 + u * 1.2) * k} layers={LAYER_FX}><sphereGeometry args={[1, 14, 10]} /><Cel c={u < 0.3 ? "#8e929c" : "#c9ccd4"} steps={1} opacity={0.9 * (1 - u)} /></mesh> : null; })}
        </group>
      ))}
      {[-5.0, 4.6].map((x) => <CCyl key={x} r={0.05} h={4.6} p={[x, 3.6, 0]} c="#6a5a4a" />)}
      {/* pennant on the fore mast, ensign at the stern */}
      <mesh position={[4.35, 5.7, 0]} rotation={[0, 0, Math.sin(t * 4) * 0.08]}><planeGeometry args={[0.55, 0.16]} /><Cel c="#c0392b" side={THREE.DoubleSide} /></mesh>
      <CCyl r={0.02} h={0.9} p={[-6.2, 1.75, 0]} c="#6a5a4a" />
      <group position={[-6.45, 2.0, 0]} rotation={[0, 0, Math.sin(t * 3) * 0.05]}>
        {[0, 1, 2].map((k2) => <mesh key={k2} position={[0, 0.12 - k2 * 0.12, 0]}><planeGeometry args={[0.5, 0.12]} /><Cel c={["#1e1e24", "#f4f2ea", "#c0392b"][k2]} side={THREE.DoubleSide} /></mesh>)}
      </group>
      {/* white foam: a V from the bow along the hull + a widening wake behind the stern (FX) */}
      {speed > 0 ? <>
        {Array.from({ length: 14 }).flatMap((_, i) => [-1, 1].map((sd) => {
          const u = i / 13, x = L / 2 - 0.3 - u * 7, z = sd * (half(L / 2 - 0.3 - u * 7) + 0.15 + u * 2.4);
          return <mesh key={"v" + i + sd} position={[x, -0.2, z]} rotation={[-Math.PI / 2, 0, -sd * 0.33]} layers={LAYER_FX}><planeGeometry args={[0.9, 0.22 - u * 0.1]} /><meshBasicMaterial color="#f4faff" transparent opacity={0.95 - u * 0.6} /></mesh>;
        }))}
        {Array.from({ length: 16 }).map((_, i) => { const u = (t * 0.35 * speed + i / 16) % 1; return <mesh key={"wk" + i} position={[-L / 2 - u * 16, -0.2, (hash(i) - 0.5) * (1.2 + u * 5)]} rotation={[-Math.PI / 2, 0, (hash(i + 4) - 0.5) * 0.6]} layers={LAYER_FX}><planeGeometry args={[1.6 + u * 1.5, 0.35 + u * 0.4]} /><meshBasicMaterial color="#f4faff" transparent opacity={0.85 * (1 - u)} /></mesh>; })}
        {[-1, 1].map((sd) => Array.from({ length: 10 }).map((_, i) => { const u = i / 9; return <mesh key={"wv" + sd + i} position={[-L / 2 - u * 18, -0.2, sd * (B / 2 + u * 6)]} rotation={[-Math.PI / 2, 0, sd * 0.32]} layers={LAYER_FX}><planeGeometry args={[2.0, 0.16]} /><meshBasicMaterial color="#e8f4ff" transparent opacity={0.8 * (1 - u)} /></mesh>; }))}
      </> : null}
    </group>
  );
};

// 5) "tech reveal" stage (reference: Kinetic Studios' build-up shots): an infinite dark floor with a fine radial
// measuring grid (rings + spokes) that fades into black, a soft pool of light under the subject and a cool rim.
// Reads as an engineering showroom / CAD viewport; the subject carries the image, nothing else competes.
export const TechStage: React.FC<{ r?: number; accent?: string }> = ({ r = 40, accent = "#7fd6ff" }) => {
  const grid = useMemo(() => {
    const N = 2048, c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d")!; const k = N / (2 * r), cx = N / 2;
    g.fillStyle = "#000"; g.fillRect(0, 0, N, N);
    g.strokeStyle = "#fff";
    for (let d = 2; d < r; d += 2) {                       // a ring every 2 units, brighter every 10, fading out
      const a = Math.exp(-d * 0.05) * (d % 10 === 0 ? 1 : 0.45);
      g.globalAlpha = a; g.lineWidth = d % 10 === 0 ? 3 : 1.6;
      g.beginPath(); g.arc(cx, cx, d * k, 0, Math.PI * 2); g.stroke();
    }
    for (let i = 0; i < 24; i++) {                        // radial spokes, kept off the centre
      const an = (i / 24) * Math.PI * 2;
      const gr = g.createLinearGradient(cx + Math.cos(an) * 3 * k, cx + Math.sin(an) * 3 * k, cx + Math.cos(an) * r * k, cx + Math.sin(an) * r * k);
      gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.globalAlpha = 1; g.strokeStyle = gr; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(cx + Math.cos(an) * 3 * k, cx + Math.sin(an) * 3 * k); g.lineTo(cx + Math.cos(an) * r * k, cx + Math.sin(an) * r * k); g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, [r]);
  return (
    <group>
      {/* glossy black epoxy floor: real reflections + shadows, the grid glows faintly through */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[r, 96]} />
        <meshStandardMaterial color="#14171c" roughness={0.32} metalness={0.2} emissive={accent} emissiveMap={grid} emissiveIntensity={0.55} envMapIntensity={0.8} userData={{ surf: "none" }} />
      </mesh>
      {/* black cyclorama so reflections / IBL never pick up a room */}
      <mesh><sphereGeometry args={[r * 1.6, 32, 16]} /><meshBasicMaterial color="#030405" side={THREE.BackSide} /></mesh>
    </group>
  );
};
