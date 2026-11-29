// Pilot 1 — high-detail building blocks: studio reflections, honeycomb grilles, DC motor,
// coiled-coil heating element on notched mica, handle controls, ribbed strain relief, printed labels.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LAYER_INK, V3 } from "../engine/Stage";

// ---------- materials ----------
export const Mat: React.FC<{
  color: string; rough?: number; metal?: number; clear?: number; map?: THREE.Texture | null;
  emissive?: string; ei?: number; side?: THREE.Side; opacity?: number; env?: number;
}> = ({ color, rough = 0.38, metal = 0, clear = 0.5, map, emissive, ei = 0, side, opacity, env = 1 }) => (
  <meshPhysicalMaterial
    color={map ? "#ffffff" : color} map={map ?? null} roughness={rough} metalness={metal} clearcoat={clear} clearcoatRoughness={0.2}
    emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? ei : 0} envMapIntensity={env}
    side={side ?? THREE.FrontSide} transparent={opacity !== undefined} opacity={opacity ?? 1} depthWrite={opacity === undefined}
  />
);

// studio reflections for every pilot scene (metals were flat and dark without an environment)
export const StudioEnv: React.FC<{ intensity?: number }> = ({ intensity = 0.32 }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    (scene as any).environmentIntensity = intensity;
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); };
  }, [gl, scene, intensity]);
  return null;
};

// ---------- canvas textures ----------
const texCache = new Map<string, THREE.Texture>();
export const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const k = key + rep.join("x");
  if (texCache.has(k)) return texCache.get(k)!;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  texCache.set(k, t);
  return t;
};

// fine brushed steel
export const brushedSteel = () => canvasTex("brushed", 512, 512, (g) => {
  g.fillStyle = "#b8c0cc"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const y = Math.random() * 512, a = 0.04 + Math.random() * 0.08;
    g.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(40,50,70,${a})`;
    g.fillRect(0, y, 512, 1);
  }
});

// laminated rotor stack (thin plates)
const laminations = () => canvasTex("lam", 64, 512, (g) => {
  for (let y = 0; y < 512; y += 8) { g.fillStyle = "#8d96a6"; g.fillRect(0, y, 64, 6); g.fillStyle = "#4f5666"; g.fillRect(0, y + 6, 64, 2); }
});

// label printed on plastic: dark text on transparent
export const labelTex = (lines: string[], fg = "#ffffff", bg = "rgba(0,0,0,0)", w = 512, h = 256, font = 900) =>
  canvasTex("label" + lines.join("|") + fg + bg, w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    const fs = Math.min(h / lines.length * 0.7, w / Math.max(...lines.map((l) => l.length)) * 1.6);
    g.font = `${font} ${fs}px Montserrat, Arial, sans-serif`;
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.15));
  });

// ---------- honeycomb grille (instanced hex cells) on a disc in the local XZ plane ----------
export const Honeycomb: React.FC<{ r: number; cell: number; depth: number; y: number; color: string; back?: string }> = ({ r, cell, depth, y, color, back = "#120c1c" }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const centers = useMemo(() => {
    const out: [number, number][] = [];
    const dx = cell * Math.sqrt(3), dz = cell * 1.5;
    for (let row = -40; row <= 40; row++) for (let col = -40; col <= 40; col++) {
      const x = col * dx + (row % 2 ? dx / 2 : 0), z = row * dz;
      if (Math.hypot(x, z) < r - cell) out.push([x, z]);
    }
    return out;
  }, [r, cell]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    centers.forEach(([x, z], i) => { m.makeTranslation(x, 0, z); ref.current!.setMatrixAt(i, m); });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [centers]);
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -depth * 0.45, 0]}><circleGeometry args={[r, 48]} /><Mat color={back} rough={0.9} clear={0} side={THREE.DoubleSide} /></mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, centers.length]}>
        <cylinderGeometry args={[cell * 0.98, cell * 0.98, depth, 6, 1, true]} />
        <Mat color={color} rough={0.45} metal={0.1} side={THREE.DoubleSide} />
      </instancedMesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.018, 10, 64]} /><Mat color={color} rough={0.4} /></mesh>
    </group>
  );
};

// ---------- DC motor, opened like the shell (local Y axis) ----------
export const MotorDetail: React.FC<{ angle: number; theta?: [number, number] }> = ({ angle, theta }) => {
  const steel = useMemo(() => brushedSteel(), []);
  const lam = useMemo(() => laminations(), []);
  const lobe = useMemo(() => new RoundedBoxGeometry(0.085, 0.2, 0.075, 3, 0.03), []);
  const brush = useMemo(() => new RoundedBoxGeometry(0.06, 0.04, 0.04, 2, 0.008), []);
  const spring = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2 * 6; pts.push(new THREE.Vector3(i / 120 * 0.07, Math.sin(a) * 0.012, Math.cos(a) * 0.012)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.003, 5, false);
  }, []);
  const th0 = theta?.[0] ?? 0, thL = theta?.[1] ?? Math.PI * 2;
  return (
    <group position={[0, -0.42, 0]}>
      {/* steel can (opened with the shell) + inner face */}
      <mesh layers={LAYER_INK}><cylinderGeometry args={[0.165, 0.165, 0.3, 48, 1, true, th0, thL]} /><Mat color="#c3cad6" map={steel} metal={0.85} rough={0.32} side={THREE.DoubleSide} /></mesh>
      {/* two curved ferrite magnets on the inside of the can */}
      {[Math.PI / 2, (3 * Math.PI) / 2].map((c, i) => (
        <mesh key={i}><cylinderGeometry args={[0.155, 0.155, 0.24, 24, 1, true, c - 0.65, 1.3]} /><Mat color={i ? "#c0392b" : "#2e5aa8"} rough={0.6} side={THREE.DoubleSide} /></mesh>
      ))}
      {/* rotor: laminated core + three copper winding lobes, commutator */}
      <group rotation={[0, angle, 0]}>
        <mesh><cylinderGeometry args={[0.045, 0.045, 0.22, 24]} /><Mat color="#ffffff" map={lam} metal={0.7} rough={0.35} /></mesh>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i / 3) * Math.PI * 2, 0]}>
            <mesh geometry={lobe} position={[0.085, 0, 0]}><Mat color="#d9782a" metal={0.9} rough={0.28} /></mesh>
            {/* winding turns: thin rings over the lobe */}
            {[-0.07, -0.035, 0, 0.035, 0.07].map((y) => (
              <mesh key={y} position={[0.085, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.045, 0.006, 6, 20]} /><Mat color="#f0a050" metal={0.95} rough={0.2} /></mesh>
            ))}
            <mesh position={[0.125, 0, 0]}><boxGeometry args={[0.014, 0.21, 0.09]} /><Mat color="#8d96a6" metal={0.7} rough={0.35} /></mesh>
          </group>
        ))}
        <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.036, 0.036, 0.06, 24]} /><Mat color="#e0903a" metal={0.95} rough={0.2} /></mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.sin((i / 3) * Math.PI * 2) * 0.036, 0.17, Math.cos((i / 3) * Math.PI * 2) * 0.036]} rotation={[0, (i / 3) * Math.PI * 2, 0]}>
            <boxGeometry args={[0.006, 0.062, 0.008]} /><Mat color="#2a1a10" />
          </mesh>
        ))}
        <mesh position={[0, -0.05, 0]}><cylinderGeometry args={[0.012, 0.012, 0.75, 12]} /><Mat color="#eef2f8" metal={0.95} rough={0.15} /></mesh>
      </group>
      {/* carbon brushes pressed by springs, in brass holders */}
      {[1, -1].map((sd) => (
        <group key={sd} position={[sd * 0.075, 0.17, 0]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}>
          <mesh geometry={brush}><Mat color="#1c1c22" rough={0.9} clear={0} /></mesh>
          <mesh position={[0.045, 0, 0]}><boxGeometry args={[0.04, 0.05, 0.05]} /><Mat color="#d4a84a" metal={0.85} rough={0.3} /></mesh>
          <mesh geometry={spring} position={[0.03, 0, 0]}><Mat color="#e8edf5" metal={0.9} rough={0.2} /></mesh>
        </group>
      ))}
      {/* plastic end bell with vent slots, bearing and two solder tabs */}
      <mesh position={[0, 0.2, 0]} layers={LAYER_INK}><cylinderGeometry args={[0.1, 0.165, 0.06, 40, 1, true, th0, thL]} /><Mat color="#3b3552" rough={0.6} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.235, 0]}><cylinderGeometry args={[0.03, 0.03, 0.03, 20]} /><Mat color="#d4a84a" metal={0.9} rough={0.25} /></mesh>
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[sd * 0.12, 0.24, -0.04]}><boxGeometry args={[0.025, 0.06, 0.006]} /><Mat color="#e8edf5" metal={0.9} rough={0.2} /></mesh>
      ))}
      {/* rear bearing cap */}
      <mesh position={[0, -0.16, 0]}><cylinderGeometry args={[0.165, 0.12, 0.03, 40, 1, false, th0, thL]} /><Mat color="#c3cad6" map={steel} metal={0.85} rough={0.32} side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

// ---------- heating element: a coiled coil wound round a notched mica cross ----------
class CoiledCoil extends THREE.Curve<THREE.Vector3> {
  constructor(private R: number, private y0: number, private y1: number, private turns: number, private rs: number, private small: number) { super(); }
  getPoint(u: number, target = new THREE.Vector3()) {
    const a = u * this.turns * Math.PI * 2;
    const y = this.y0 + (this.y1 - this.y0) * u;
    const N = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const T = new THREE.Vector3(Math.cos(a) * this.R * this.turns * Math.PI * 2, this.y1 - this.y0, -Math.sin(a) * this.R * this.turns * Math.PI * 2).normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize();
    const b = u * this.small * Math.PI * 2;
    return target.set(N.x * this.R, y, N.z * this.R).addScaledVector(N, Math.cos(b) * this.rs).addScaledVector(B, Math.sin(b) * this.rs);
  }
}

const micaShape = (w: number, h: number, pitch: number, depth: number) => {
  const s = new THREE.Shape();
  const n = Math.floor(h / pitch);
  s.moveTo(-w / 2, -h / 2);
  s.lineTo(w / 2, -h / 2);
  for (let i = 0; i < n; i++) { const y = -h / 2 + i * pitch; s.lineTo(w / 2, y + pitch * 0.35); s.lineTo(w / 2 - depth, y + pitch * 0.5); s.lineTo(w / 2, y + pitch * 0.65); }
  s.lineTo(w / 2, h / 2);
  s.lineTo(-w / 2, h / 2);
  for (let i = n - 1; i >= 0; i--) { const y = -h / 2 + i * pitch; s.lineTo(-w / 2, y + pitch * 0.65); s.lineTo(-w / 2 + depth, y + pitch * 0.5); s.lineTo(-w / 2, y + pitch * 0.35); }
  s.lineTo(-w / 2, -h / 2);
  return s;
};

const micaTex = () => canvasTex("mica", 256, 256, (g) => {
  g.fillStyle = "#c99a52"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? "255,250,230" : "150,110,50"},${0.05 + Math.random() * 0.12})`;
    g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 26, 2 + Math.random() * 10, Math.random() * 3, 0, Math.PI * 2); g.fill();
  }
});

export const HeatingElement: React.FC<{ heat: number }> = ({ heat }) => {
  const outer = useMemo(() => new THREE.TubeGeometry(new CoiledCoil(0.27, -0.1, 0.6, 11, 0.017, 11 * 46), 5200, 0.0078, 6, false), []);
  const inner = useMemo(() => new THREE.TubeGeometry(new CoiledCoil(0.16, -0.06, 0.56, 8, 0.013, 8 * 40), 3400, 0.0068, 6, false), []);
  const mica = useMemo(() => new THREE.ExtrudeGeometry(micaShape(0.62, 0.8, 0.0455, 0.035), { depth: 0.012, bevelEnabled: false }), []);
  const mt = useMemo(() => micaTex(), []);
  const over = Math.max(0, heat - 1);
  const c = new THREE.Color("#c9ced8").lerp(new THREE.Color("#ff7a2a"), Math.min(1, heat * 1.3)).lerp(new THREE.Color("#ff2a12"), Math.min(1, over)).getStyle();
  const em = new THREE.Color("#ff4a10").lerp(new THREE.Color("#ff1a00"), Math.min(1, over)).getStyle();
  return (
    <>
      <mesh geometry={outer}><Mat color={c} metal={0.3} rough={0.35} emissive={em} ei={Math.min(1, heat) * 3.6 + over * 5} /></mesh>
      <mesh geometry={inner}><Mat color={c} metal={0.3} rough={0.35} emissive={em} ei={Math.min(1, heat) * 3.2 + over * 4.5} /></mesh>
      {/* notched mica cross */}
      {[0, Math.PI / 3, (2 * Math.PI) / 3].map((r, i) => (
        <mesh key={i} geometry={mica} position={[0, 0.25, 0]} rotation={[0, r, 0]}>
          <Mat color="#d9b26a" map={mt} rough={0.6} clear={0.2} emissive="#ff9040" ei={Math.min(1.5, heat) * 0.1} />
        </mesh>
      ))}
      {/* rivets and crimped terminals at the top of the cross */}
      {[[0.24, 0.62], [-0.24, 0.62], [0.24, -0.12], [-0.24, -0.12]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.012]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.016, 0.016, 0.03, 16]} /><Mat color="#eef2f8" metal={0.9} rough={0.2} /></mesh>
      ))}
      {/* thermal fuse on the mica, with leads */}
      <group position={[-0.1, -0.06, 0.03]} rotation={[0, 0, Math.PI / 2]}>
        <mesh><cylinderGeometry args={[0.016, 0.016, 0.08, 16]} /><Mat color="#f2efe6" rough={0.5} /></mesh>
        <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[0.003, 0.003, 0.08, 6]} /><Mat color="#e8edf5" metal={0.9} rough={0.2} /></mesh>
        <mesh position={[0, -0.07, 0]}><cylinderGeometry args={[0.003, 0.003, 0.08, 6]} /><Mat color="#e8edf5" metal={0.9} rough={0.2} /></mesh>
      </group>
      {heat > 0 ? <pointLight position={[0, 0.25, 0]} color={over > 0 ? "#ff3a18" : "#ff7a30"} intensity={Math.min(1, heat) * 6 + over * 10} distance={2.6} decay={2} /> : null}
    </>
  );
};

// ---------- handle controls ----------
export const RockerSwitch: React.FC<{ pos: V3; rot?: V3 }> = ({ pos, rot = [0, 0, 0] }) => {
  const body = useMemo(() => new RoundedBoxGeometry(0.11, 0.22, 0.06, 3, 0.025), []);
  const lab = useMemo(() => labelTex(["II", "I", "0"], "#2a2140", "#ffd23f", 128, 256), []);
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={body} layers={LAYER_INK}><Mat color="#2a2140" rough={0.5} /></mesh>
      <mesh position={[0, 0, 0.032]}><planeGeometry args={[0.09, 0.2]} /><Mat color="#ffffff" map={lab} rough={0.35} /></mesh>
    </group>
  );
};

export const CoolButton: React.FC<{ pos: V3; rot?: V3 }> = ({ pos, rot = [0, 0, 0] }) => {
  const flake = useMemo(() => canvasTex("flake", 128, 128, (g) => {
    g.fillStyle = "#7ff3ff"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#0e3a5a"; g.lineWidth = 8; g.lineCap = "round";
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; g.beginPath(); g.moveTo(64 - Math.cos(a) * 42, 64 - Math.sin(a) * 42); g.lineTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42); g.stroke(); }
  }), []);
  return (
    <group position={pos} rotation={rot}>
      <mesh rotation={[Math.PI / 2, 0, 0]} layers={LAYER_INK}><cylinderGeometry args={[0.045, 0.05, 0.04, 28]} /><Mat color="#7ff3ff" rough={0.3} /></mesh>
      <mesh position={[0, 0, 0.021]}><circleGeometry args={[0.04, 28]} /><Mat color="#ffffff" map={flake} rough={0.3} /></mesh>
    </group>
  );
};

export const Screw: React.FC<{ pos: V3; rot?: V3; r?: number }> = ({ pos, rot = [0, 0, 0], r = 0.022 }) => (
  <group position={pos} rotation={rot}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r, r, 0.01, 20]} /><Mat color="#d8dde6" metal={0.9} rough={0.25} /></mesh>
    <mesh position={[0, 0, 0.006]}><boxGeometry args={[r * 1.4, r * 0.25, 0.004]} /><Mat color="#3a3f4a" /></mesh>
    <mesh position={[0, 0, 0.006]}><boxGeometry args={[r * 0.25, r * 1.4, 0.004]} /><Mat color="#3a3f4a" /></mesh>
  </group>
);

// ribbed rubber strain relief + a cord that curves away
export const Cord: React.FC<{ from: V3; dir?: number; color?: string }> = ({ from, dir = 0.2, color = "#2a2140" }) => {
  const cord = useMemo(() => {
    const p0 = new THREE.Vector3(...from);
    const d = new THREE.Vector3(Math.sin(dir), -Math.cos(dir), 0);
    const pts = [p0, p0.clone().addScaledVector(d, 0.5), p0.clone().add(new THREE.Vector3(0.5, -1.2, 0.3)), p0.clone().add(new THREE.Vector3(0.2, -2.4, 0.6))];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.035, 12, false);
  }, [from[0], from[1], from[2], dir]);
  return (
    <>
      <group position={from} rotation={[0, 0, dir]}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[0, -0.03 - i * 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.065 - i * 0.004, 0.014, 8, 24]} /><Mat color={color} rough={0.7} clear={0} />
          </mesh>
        ))}
      </group>
      <mesh geometry={cord}><Mat color={color} rough={0.6} clear={0.2} /></mesh>
    </>
  );
};

// ---------- black plastic duct that holds the fan + motor (reference: real dryer teardowns) ----------
export const MotorMount: React.FC<{ theta?: [number, number] }> = ({ theta }) => {
  const th0 = theta?.[0] ?? 0, thL = theta?.[1] ?? Math.PI * 2;
  return (
    <group>
      <mesh position={[0, -0.58, 0]} layers={LAYER_INK}><cylinderGeometry args={[0.41, 0.41, 0.56, 48, 1, true, th0, thL]} /><Mat color="#1d1a26" rough={0.55} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, -0.3, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.41, 0.02, 8, 48]} /><Mat color="#2c2838" rough={0.5} /></mesh>
      {/* ribs from the duct to the motor can */}
      {[0.3, 1.35, 2.4, 3.45, 4.5, 5.55].map((a) => (
        <mesh key={a} position={[Math.sin(a) * 0.29, -0.32, Math.cos(a) * 0.29]} rotation={[0, a, 0]}>
          <boxGeometry args={[0.02, 0.05, 0.25]} /><Mat color="#2c2838" rough={0.5} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- inside of the handle when the shell is opened: PCB, slide switch, coloured wires ----------
const Wire: React.FC<{ pts: V3[]; color: string; r?: number }> = ({ pts, color, r = 0.012 }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 6, false), [pts.map((p) => p.join()).join("|")]);
  return <mesh geometry={geo}><Mat color={color} rough={0.45} /></mesh>;
};
export const HandleInside: React.FC = () => {
  const pcb = useMemo(() => canvasTex("pcb", 256, 512, (g) => {
    g.fillStyle = "#1f7a3a"; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = "#c9a04a"; g.lineWidth = 5;
    for (let i = 0; i < 14; i++) { g.beginPath(); const x = 20 + Math.random() * 216; g.moveTo(x, 20 + Math.random() * 100); g.lineTo(x, 200 + Math.random() * 200); g.lineTo(20 + Math.random() * 216, 480); g.stroke(); }
    g.fillStyle = "#e8e2c8"; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * 240, Math.random() * 500, 8, 8);
  }), []);
  return (
    <group>
      {/* PCB with chips, capacitors and resistors */}
      <mesh position={[0, 0.12, 0.012]}><boxGeometry args={[0.2, 0.36, 0.016]} /><Mat color="#ffffff" map={pcb} rough={0.5} /></mesh>
      <mesh position={[-0.03, 0.2, 0.03]}><boxGeometry args={[0.07, 0.05, 0.02]} /><Mat color="#15151a" rough={0.4} /></mesh>
      <mesh position={[0.05, 0.06, 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.06, 20]} /><Mat color="#2e5aa8" rough={0.35} /></mesh>
      <mesh position={[-0.05, 0.04, 0.035]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.022, 0.05, 20]} /><Mat color="#15151a" rough={0.35} /></mesh>
      {[0.26, 0.24, 0.22].map((y, i) => (
        <group key={y} position={[0.055, y, 0.028]} rotation={[0, 0, Math.PI / 2]}>
          <mesh><cylinderGeometry args={[0.008, 0.008, 0.05, 10]} /><Mat color="#d8c49a" rough={0.5} /></mesh>
          <mesh><cylinderGeometry args={[0.0085, 0.0085, 0.008, 10]} /><Mat color={["#c0392b", "#8e44ad", "#d4a84a"][i]} /></mesh>
        </group>
      ))}
      {/* slide switch with a blue slider and the red cool-shot button */}
      <mesh position={[0.02, -0.17, 0.03]}><boxGeometry args={[0.1, 0.16, 0.05]} /><Mat color="#f2efe6" rough={0.5} /></mesh>
      <mesh position={[0.02, -0.14, 0.06]}><boxGeometry args={[0.05, 0.05, 0.03]} /><Mat color="#2e7bd8" rough={0.35} /></mesh>
      <mesh position={[0.06, -0.33, 0.04]}><boxGeometry args={[0.06, 0.06, 0.05]} /><Mat color="#d83a3a" rough={0.35} /></mesh>
      {/* wires: cord → switch → PCB → up into the barrel */}
      <Wire pts={[[-0.02, -0.56, 0.02], [-0.04, -0.4, 0.05], [0.0, -0.24, 0.05], [0.02, -0.1, 0.04]]} color="#e23a3a" />
      <Wire pts={[[0.02, -0.56, 0.02], [0.04, -0.42, 0.06], [0.07, -0.26, 0.06], [0.06, -0.06, 0.05]]} color="#2e7bd8" />
      <Wire pts={[[-0.06, 0.2, 0.04], [-0.08, 0.38, 0.05], [-0.05, 0.56, 0.04], [0.02, 0.7, 0.02]]} color="#f2c230" />
      <Wire pts={[[0.07, 0.24, 0.04], [0.08, 0.4, 0.05], [0.06, 0.58, 0.04], [0.0, 0.72, 0.02]]} color="#e23a3a" />
      <Wire pts={[[0.0, 0.26, 0.04], [0.01, 0.45, 0.06], [0.03, 0.62, 0.04], [0.05, 0.74, 0.02]]} color="#3fae5a" />
    </group>
  );
};
