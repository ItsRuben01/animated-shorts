// Pilot 1 — the hair dryer, built in code with real parts: shell, motor + copper windings,
// fan, mica cross + glowing nichrome coil, airflow. `cut` opens the shell (cutaway / x-ray view).
// Local axis: the dryer is built along +Y (rear → nozzle) and the root group turns it to point along +X.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LAYER_INK, V3 } from "../engine/Stage";
import { Bimetal, Lint } from "./parts";
import { CoolButton, Cord, HandleInside, HeatingElement, Honeycomb, Mat, MotorDetail, MotorMount, RockerSwitch, Screw, labelTex } from "./detail";

export const DRYER = {
  shell: "#ff4d6d",
  shellDark: "#c92a4a",
  inside: "#3a1630",
  nozzle: "#2a2140",
  grille: "#e9e4f2",
  copper: "#e0862e",
  steel: "#b9c2d0",
  mica: "#f3e3bd",
  coil: "#ff7a2a",
  button: "#ffd23f",
};

type Num = number | ((t: number) => number);
const val = (v: Num, t: number) => (typeof v === "function" ? v(t) : v);

export const Phys: React.FC<{
  color: string; rough?: number; metal?: number; clear?: number;
  emissive?: string; ei?: number; side?: THREE.Side; opacity?: number;
}> = ({ color, rough = 0.38, metal = 0, clear = 0.6, emissive, ei = 0, side, opacity }) => (
  <meshPhysicalMaterial
    color={color} roughness={rough} metalness={metal} clearcoat={clear} clearcoatRoughness={0.25}
    emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? ei : 0}
    side={side ?? THREE.FrontSide}
    transparent={opacity !== undefined} opacity={opacity ?? 1} depthWrite={opacity === undefined}
  />
);

// a cylinder along local Y
const CylY: React.FC<{
  r: number; r2?: number; h: number; y?: number; seg?: number; open?: boolean;
  theta?: [number, number]; ink?: boolean; children: React.ReactNode; x?: number; z?: number;
}> = ({ r, r2, h, y = 0, seg = 48, open, theta, ink, children, x = 0, z = 0 }) => (
  <mesh position={[x, y, z]} castShadow receiveShadow layers={ink ? LAYER_INK : 0}>
    <cylinderGeometry args={[r2 ?? r, r, h, seg, 1, open ?? false, theta?.[0] ?? 0, theta?.[1] ?? Math.PI * 2]} />
    {children}
  </mesh>
);

const Ring: React.FC<{ r: number; tube: number; y: number; color: string; metal?: number; ink?: boolean }> = ({ r, tube, y, color, metal = 0, ink }) => (
  <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow layers={ink ? LAYER_INK : 0}>
    <torusGeometry args={[r, tube, 14, 64]} />
    <Phys color={color} metal={metal} rough={metal ? 0.3 : 0.4} />
  </mesh>
);

// helix along Y
class Helix extends THREE.Curve<THREE.Vector3> {
  constructor(private r: number, private y0: number, private y1: number, private turns: number) { super(); }
  getPoint(u: number, target = new THREE.Vector3()) {
    const a = u * this.turns * Math.PI * 2;
    return target.set(Math.sin(a) * this.r, this.y0 + (this.y1 - this.y0) * u, Math.cos(a) * this.r);
  }
}

const Coil: React.FC<{ heat: number }> = ({ heat }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new Helix(0.27, -0.12, 0.62, 13), 900, 0.021, 10, false), []);
  const geo2 = useMemo(() => new THREE.TubeGeometry(new Helix(0.17, -0.08, 0.58, 10), 700, 0.017, 10, false), []);
  const over = Math.max(0, heat - 1); // 0..1 beyond normal: red-hot
  const c = new THREE.Color("#8a8a92").lerp(new THREE.Color(DRYER.coil), Math.min(1, heat * 1.3)).lerp(new THREE.Color("#ff2a12"), Math.min(1, over)).getStyle();
  const em = new THREE.Color("#ff4a10").lerp(new THREE.Color("#ff1a00"), Math.min(1, over)).getStyle();
  return (
    <>
      <mesh geometry={geo} castShadow><Phys color={c} metal={0.2} rough={0.35} emissive={em} ei={Math.min(1, heat) * 2.6 + over * 5} /></mesh>
      <mesh geometry={geo2} castShadow><Phys color={c} metal={0.2} rough={0.35} emissive={em} ei={Math.min(1, heat) * 2.2 + over * 4.5} /></mesh>
      {/* mica cross the wire is wound on */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow><boxGeometry args={[0.6, 0.8, 0.016]} /><Phys color={DRYER.mica} rough={0.5} clear={0.2} emissive="#ffb070" ei={heat * 0.25} /></mesh>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow><boxGeometry args={[0.016, 0.8, 0.6]} /><Phys color={DRYER.mica} rough={0.5} clear={0.2} emissive="#ffb070" ei={heat * 0.25} /></mesh>
      {heat > 0 ? <pointLight position={[0, 0.25, 0]} color={over > 0 ? "#ff3a18" : "#ff7a30"} intensity={Math.min(1, heat) * 6 + over * 10} distance={2.6} decay={2} /> : null}
    </>
  );
};

// one twisted blade: a surface from hub (r0) to tip (r1), chord widening and pitch flattening outward
const bladeGeometry = (r0: number, r1: number, c0: number, c1: number, p0: number, p1: number, sweep: number) => {
  const n = 12, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, r = r0 + (r1 - r0) * u, c = c0 + (c1 - c0) * u, p = p0 + (p1 - p0) * u;
    const a = sweep * u * u; // swept-back tip
    for (const side of [-0.5, 0.5]) {
      const tz = side * c * Math.cos(p), ty = side * c * Math.sin(p);
      // radial along X, tangential along Z, axial along Y; then sweep around Y
      const x = r, z = tz;
      pos.push(x * Math.cos(a) + z * Math.sin(a), ty, -x * Math.sin(a) + z * Math.cos(a));
    }
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const Fan: React.FC<{ angle: number; blur: number }> = ({ angle, blur }) => {
  const blade = useMemo(() => bladeGeometry(0.075, 0.335, 0.1, 0.2, 0.95, 0.5, 0.35), []);
  const n = 7;
  return (
    <group position={[0, -0.7, 0]}>
      {/* fixed shroud the fan spins inside */}
      <Ring r={0.36} tube={0.022} y={0} color="#d8dbe6" ink />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} rotation={[0, (i * Math.PI) / 2 + 0.4, 0]} position={[0, -0.06, 0]}>
          <boxGeometry args={[0.72, 0.018, 0.022]} />
          <Phys color="#d8dbe6" rough={0.4} />
        </mesh>
      ))}
      <group rotation={[0, angle, 0]}>
        {/* spinner cone + hub */}
        <CylY r={0.085} h={0.09} ink><Phys color={DRYER.button} rough={0.3} /></CylY>
        <CylY r={0.085} r2={0.01} h={0.1} y={-0.095}><Phys color={DRYER.button} rough={0.3} /></CylY>
        {Array.from({ length: n }, (_, i) => (
          <mesh key={i} geometry={blade} rotation={[0, (i / n) * Math.PI * 2, 0]} castShadow layers={LAYER_INK}>
            <Phys color="#3fe6d6" rough={0.3} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      {blur > 0 ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.09, 0.34, 64]} />
          <meshBasicMaterial color="#e8f6ff" transparent opacity={0.12 * blur} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ) : null}
    </group>
  );
};

const Motor: React.FC<{ angle: number }> = ({ angle }) => (
  <group position={[0, -0.42, 0]}>
    <CylY r={0.16} h={0.3} ink><Phys color={DRYER.steel} metal={0.75} rough={0.28} /></CylY>
    {/* copper windings visible through the slots */}
    {[-0.09, -0.03, 0.03, 0.09].map((y) => <Ring key={y} r={0.163} tube={0.022} y={y} color={DRYER.copper} metal={0.85} />)}
    <group rotation={[0, angle, 0]}>
      <CylY r={0.018} h={0.62} y={-0.08}><Phys color="#e8edf5" metal={0.9} rough={0.2} /></CylY>
    </group>
    {/* brushes / end bell */}
    <CylY r={0.12} r2={0.07} h={0.08} y={0.19}><Phys color="#53506a" rough={0.5} /></CylY>
  </group>
);

const Airflow: React.FC<{ t: number; on: number }> = ({ t, on }) => {
  const parts = useMemo(() => {
    const out: { a: number; r: number; ph: number; sp: number }[] = [];
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) out.push({ a: rnd() * Math.PI * 2, r: 0.1 + rnd() * 0.24, ph: rnd(), sp: 0.7 + rnd() * 0.6 });
    return out;
  }, []);
  if (on <= 0) return null;
  const cold = new THREE.Color("#8fe8ff"), hot = new THREE.Color("#ffb347");
  return (
    <>
      {parts.map((p, i) => {
        const u = (p.ph + t * p.sp) % 1; // 0 rear → 1 out of the nozzle
        const y = -0.62 + u * 2.3;
        const heat = Math.max(0, Math.min(1, (y + 0.1) / 0.7));
        const col = cold.clone().lerp(hot, heat).getStyle();
        const rr = y > 0.95 ? p.r * (1 - (y - 0.95) * 0.3) : p.r;
        return (
          <mesh key={i} position={[Math.sin(p.a + u * 2) * rr, y, Math.cos(p.a + u * 2) * rr]}>
            <capsuleGeometry args={[0.012, 0.16, 4, 8]} />
            <meshBasicMaterial color={col} transparent opacity={on * (u < 0.08 ? u / 0.08 : u > 0.9 ? (1 - u) / 0.1 : 1) * 0.9} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </>
  );
};

const ShellDetails: React.FC = () => {
  const badge = useMemo(() => labelTex(["NEBU", "2000 W"], "#2a2140", "#f4f6fb", 512, 256), []);
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => {
        const th = -0.55 + i * 0.18;
        return (
          <mesh key={i} position={[Math.sin(th) * 0.446, -0.7, Math.cos(th) * 0.446]} rotation={[0, th, 0]}>
            <boxGeometry args={[0.05, 0.22, 0.02]} /><Phys color="#2a1024" rough={0.8} clear={0} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.18, 0.452]} rotation={[0, 0, Math.PI / 2]}>
        <planeGeometry args={[0.36, 0.18]} /><Mat color="#ffffff" map={badge} rough={0.25} metal={0.2} />
      </mesh>
      {[0.95, -0.95].map((x) => (
        <mesh key={x} position={[Math.sin(x * Math.PI / 2) * 0.451, -0.1, Math.cos(x * Math.PI / 2) * 0.451]} rotation={[0, x * Math.PI / 2, 0]}>
          <boxGeometry args={[0.008, 1.6, 0.004]} /><Phys color="#a01f3c" rough={0.6} />
        </mesh>
      ))}
    </>
  );
};

export type DryerProps = {
  pos?: V3; rot?: V3; s?: number;
  cut?: boolean;          // open the shell
  rpm?: Num;              // drawn rotation speed of fan/shaft (rev/s on screen, not the real 330)
  blur?: Num;             // 0..1 motion-blur disc on the fan
  heat?: Num;             // 0..1 coil glow
  air?: Num;              // 0..1 airflow particles
  ghost?: Num;            // 0..1 x-ray: the closed shell becomes see-through
  lint?: Num;             // 0..1 fluff clogging the rear grille
  bimetal?: Num;          // show the safety cut-out inside; value = bend 0..1 (≥0.5 = open)
};

// rpm may change over time: integrate it so the fan slows down smoothly instead of jumping
const spinAngle = (rpm: Num, frame: number, fps: number) => {
  if (typeof rpm !== "function") return (frame / fps) * rpm * Math.PI * 2;
  let a = 0;
  for (let f = 0; f < frame; f++) a += (rpm(f / fps) / fps) * Math.PI * 2;
  return a;
};

export const Dryer: React.FC<DryerProps> = ({ pos = [0, 0, 0], rot = [0, 0, 0], s = 1, cut = false, rpm = 0, blur = 0, heat = 0, air = 0, ghost = 0, lint = 0, bimetal }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const angle = spinAngle(rpm, frame, fps);
  const h = val(heat, t), b = val(blur, t), a = val(air, t), gh = val(ghost, t), li = val(lint, t);
  const bm = bimetal === undefined ? undefined : val(bimetal, t);
  const handle = useMemo(() => new RoundedBoxGeometry(0.34, 1.15, 0.36, 4, 0.12), []);
  const handleHalf = useMemo(() => new RoundedBoxGeometry(0.34, 1.15, 0.18, 4, 0.06), []);
  const btn = useMemo(() => new RoundedBoxGeometry(0.1, 0.17, 0.08, 2, 0.03), []);
  const cutTheta: [number, number] = [Math.PI * 0.34, Math.PI * 2 - Math.PI * 0.68]; // removes the side facing the camera (+Z)
  const shellTheta = cut ? cutTheta : undefined;
  const showInside = cut || gh > 0;
  const shellOpacity = cut ? undefined : gh > 0 ? 1 - gh * 0.78 : undefined;
  return (
    <group position={pos} rotation={rot} scale={s}>
      <group rotation={[0, 0, -Math.PI / 2]}>
        {/* barrel shell */}
        <CylY r={0.45} h={1.6} y={-0.1} theta={shellTheta} open={!!cut} ink={!shellOpacity}>
          <Phys color={DRYER.shell} rough={0.3} clear={0.9} side={cut ? THREE.DoubleSide : undefined} opacity={shellOpacity} />
        </CylY>
        {cut ? (
          <CylY r={0.435} h={1.58} y={-0.1} theta={cutTheta} open>
            <Phys color={DRYER.inside} rough={0.7} clear={0} side={THREE.BackSide} />
          </CylY>
        ) : null}
        {/* cut edges, drawn as a bright lip so the opening reads */}
        {cut ? [cutTheta[0], cutTheta[0] + cutTheta[1]].map((th, i) => (
          <mesh key={i} position={[Math.sin(th) * 0.443, -0.1, Math.cos(th) * 0.443]} rotation={[0, th, 0]} layers={LAYER_INK}>
            <boxGeometry args={[0.03, 1.6, 0.03]} />
            <Phys color="#ffd6de" rough={0.4} />
          </mesh>
        )) : null}
        {/* intake slits near the rear, a printed badge and the shell seam */}
        {!cut ? <ShellDetails /> : null}
        {/* decorative bands */}
        <Ring r={0.452} tube={0.03} y={-0.82} color={DRYER.shellDark} ink />
        <Ring r={0.452} tube={0.03} y={0.62} color={DRYER.shellDark} ink />
        {/* nozzle */}
        <CylY r={0.43} r2={0.3} h={0.42} y={0.9} theta={shellTheta} open={!!cut} ink>
          <Phys color={DRYER.nozzle} rough={0.45} side={cut ? THREE.DoubleSide : undefined} />
        </CylY>
        {/* nozzle outlet grille */}
        <Honeycomb r={0.3} cell={0.026} depth={0.05} y={1.09} color="#3d3360" back="#0c0814" />
        {/* rear intake cap + grille rings */}
        <CylY r={0.47} h={0.12} y={-0.96} ink><Phys color={DRYER.shellDark} rough={0.35} /></CylY>
        <Honeycomb r={0.4} cell={0.032} depth={0.04} y={-1.03} color={DRYER.grille} back="#1a1226" />
        {li > 0 ? <Lint amount={li} y={-1.05} /> : null}

        {/* the guts */}
        {showInside ? (
          <>
            <Fan angle={angle} blur={b} />
            <MotorMount theta={shellTheta} />
            <MotorDetail angle={angle} theta={shellTheta} />
            <HeatingElement heat={h} />
            {bm !== undefined ? <group position={[0, -0.16, -0.3]} rotation={[0, 0, 0]} scale={0.55}><Bimetal bend={bm} /></group> : null}
            {/* supply wires: handle → motor */}
            <mesh position={[0.1, -0.55, -0.22]} rotation={[0.9, 0, 0]}><cylinderGeometry args={[0.014, 0.014, 0.5, 8]} /><Phys color="#e23a3a" /></mesh>
            <mesh position={[-0.06, -0.55, -0.24]} rotation={[0.95, 0, 0]}><cylinderGeometry args={[0.014, 0.014, 0.5, 8]} /><Phys color="#3a6ae2" /></mesh>
          </>
        ) : null}
        <Airflow t={t} on={a} />
      </group>

      {/* handle (below the barrel, raked back) */}
      {cut ? (
        // opened handle: back half of the shell, dark inside, and the electronics
        <group position={[-0.32, -0.88, 0]} rotation={[0, 0, 0.2]}>
          <mesh geometry={handleHalf} position={[0, 0, -0.09]} castShadow receiveShadow layers={LAYER_INK}><Phys color={DRYER.shell} rough={0.3} clear={0.9} /></mesh>
          <mesh position={[0, 0, 0.002]}><planeGeometry args={[0.27, 1.06]} /><Phys color={DRYER.inside} rough={0.8} clear={0} /></mesh>
          <HandleInside />
        </group>
      ) : (
        <mesh geometry={handle} position={[-0.32, -0.88, 0]} rotation={[0, 0, 0.2]} castShadow receiveShadow layers={LAYER_INK}>
          <Phys color={DRYER.shell} rough={0.3} clear={0.9} />
        </mesh>
      )}
      {!cut ? <RockerSwitch pos={[-0.18, -0.66, 0.185]} rot={[0, 0, 0.2]} /> : null}
      {!cut ? <CoolButton pos={[-0.23, -0.9, 0.185]} rot={[0, 0, 0.2]} /> : null}
      {/* grip ribs on the back of the handle */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-0.49 + i * 0.012, -0.75 - i * 0.075, 0]} rotation={[0, 0, 0.2]}><boxGeometry args={[0.03, 0.035, 0.3]} /><Phys color={DRYER.shellDark} rough={0.6} /></mesh>
      ))}
      {!cut ? <Screw pos={[-0.36, -1.22, 0.185]} /> : null}
      {!cut ? <Screw pos={[-0.27, -0.42, 0.185]} /> : null}
      <Cord from={[-0.2, -1.45, 0]} dir={0.2} />
    </group>
  );
};
