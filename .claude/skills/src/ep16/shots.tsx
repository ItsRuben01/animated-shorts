// ep16 — 121 shots (one per voice block, episodes/ep16_{es,en}/shots.json). Same shots for ES and EN; `lang` only
// changes the HUD number format and the CTA text.
// Chapters: 1 hook (1–10) · 2 physics + CTA 1 (11–39) · 3 1905–1945 (40–64) · 4 1962–1989 (65–92) · 5 today + CTA 2 + close (93–121)
// Tracker: 3 cards (Büchi · bombers · the flaw) flip at 40, 63, 79.
import React from "react";
import { Toon } from "../engine/Toon";
import { Stage, LAYER_FX } from "../engine/Stage";
import type { V3, Look } from "../engine/Stage";
import type { ToonPose } from "../engine/draw";
import { Counter, ProgressCards } from "../engine/Hud";
import { LONG_CARDS } from "./shorts";
import type { Lang } from "../engine/Hud";
import { CommentCTA } from "../engine/CommentCTA";
import { Box } from "../engine/kit";
import { Cel, CBox, CanyonEnv, BIPLANE_COCKPIT, TechStage, Buoy, Gulls } from "../engine/kit2";
import * as THREE from "three";
import { guide, buchi, moss, pilot, driver } from "./cast";
import {
  Balance, Bearing, Clouds, Engine, F1Car, Gauge, Hangar, Hatch, LagBars, Liner, Mountain, OldCar, Patent, Plane, Plaque, TowBanner, FlowLines,
  Podium, Sea, SheetEngine, Street, Stream, Truck, Turbo, useT, AIR, GAS, Studio,
} from "./sets";
import {
  cam, ease, glowLook, punchZoom, whipPan, hangarLook, studioLook, mountainLook, orbit, paperLook, pitLook, push, ramp, seaLook, seventiesLook, skyLook, streetLook, techLook,
} from "./world";

type P = { dur: number; lang: Lang };
// true inside the 9:16 Shorts: HUD numbers move up out of the platform UI zone (bottom 20 %)
export const VerticalCtx = React.createContext(false);
const useHudY = (y: number) => (React.useContext(VerticalCtx) ? Math.min(y, 0.66) : y);
type Pose = Omit<ToonPose, "t">;
const S = (dur: number) => dur / 30;

const Guy: React.FC<{ spec?: typeof guide; pos: V3; h?: number; pose?: Pose; seed?: number }> = ({ spec = guide, pos, h = 2.5, pose = {}, seed = 3 }) => (
  <Toon spec={spec} pos={pos} h={h} seed={seed} pose={{ armL: "down", armR: "down", talk: true, ...pose }} />
);
// the language of the composition being rendered (set by Episode.tsx) for the tracker labels
export const LangCtx = React.createContext<Lang>("es");
// the Long's tracker; inside the 9:16 Shorts each Short draws its own objective cards (Episode.tsx), so this one hides
const Cards: React.FC<{ flips?: number[]; active?: number; appear?: number }> = ({ flips = [], active, appear = 0 }) => {
  const lang = React.useContext(LangCtx);
  if (React.useContext(VerticalCtx)) return null;
  return <ProgressCards total={3} flips={flips} active={active} appear={appear} y={0.17} w={0.34} labels={LONG_CARDS[lang]} icons={[...LONG_CARDS.icons]} />;
};
const Num: React.FC<{ dur: number; lang: Lang; from: number; to: number; a?: number; b?: number; suffix?: string; prefix?: string; decimals?: number; label?: string; x?: number; y?: number; accent?: string }> = ({
  dur, lang, from, to, a = 0.25, b = 0.7, suffix = "", prefix = "", decimals = 0, label, x = 0.5, y = 0.8, accent,
}) => <Counter from={from} to={to} start={S(dur) * a} end={S(dur) * b} suffix={suffix} prefix={prefix} decimals={decimals} lang={lang} label={label} x={x} y={useHudY(y)} size={96} accent={accent} />;
const Rpm: React.FC<{ lang: Lang; from: number; end: number }> = ({ lang, from, end }) => <Counter from={from} to={200000} start={0} end={end} appear={0} suffix=" rpm" lang={lang} y={useHudY(0.8)} size={104} />;

// ---------------- reusable scenes ----------------
// the giant turbo in the hangar
const HERO_POS: V3 = [0, 2.6, 0];
type NF = number | ((t: number) => number);
const Hero: React.FC<{ dur: number; c?: ReturnType<typeof cam>; look?: Look; tech?: boolean; heat?: NF; open?: NF; spin?: NF; flow?: NF; air?: NF; explode?: NF; cad?: NF; guy?: Pose | false; children?: React.ReactNode }> = ({
  dur, c, look, tech = false, heat = 0.7, open = 0, spin = 18, flow = 1, air, explode = 0, cad = 0, guy = false, children,
}) => (
  <Stage look={look ?? (tech ? techLook : studioLook)} dur={dur} cam={c ?? push([0, 3.2, 9.5], [0, 2.6, 0], 0.12)}>
    {tech ? <TechStage /> : <Studio />}
    {/* low glossy plinth */}
    <mesh position={[0, 0.36, 0]} receiveShadow castShadow><cylinderGeometry args={[2.6, 2.8, 0.5, 64]} /><Cel c={tech ? "#1c2027" : "#4a5466"} k="paint" rough={tech ? 0.3 : 0.45} /></mesh>
    {tech ? <mesh position={[0, 0.615, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={LAYER_FX}><ringGeometry args={[2.47, 2.53, 96]} /><meshBasicMaterial color="#7fd6ff" toneMapped={false} /></mesh> : null}
    <mesh position={[0, 0.61, 0]} receiveShadow><cylinderGeometry args={[2.45, 2.45, 0.03, 64]} /><Cel c="#2a2d33" k="rubber" rough={0.9} /></mesh>
    {tech ? null : <BenchDetails />}
    <Turbo pos={HERO_POS} s={1.3} heat={heat} open={open} spin={spin} flow={flow} air={air} explode={explode} cad={cad} />
    {guy ? <Guy pos={[-4.4, 0, 1.6]} pose={{ armR: "point", look: 0.7, ...guy }} /> : null}
    {children}
  </Stage>
);
// test-bench details: bevelled steel base plate with a safety ring, anchor bolts, oil feed + drain lines to the turbo's
// centre housing (behind it, never between the camera and the wheels) and a pressure gauge on a stand
const pipeGeo = (pts: V3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 64, r, 10, false);
const BenchDetails: React.FC = () => {
  const feed = React.useMemo(() => pipeGeo([[1.2, 0.62, -1.7], [1.1, 2.2, -1.6], [0.6, 4.1, -0.8], [0.0, 4.05, -0.1], [0, 3.42, 0]], 0.045), []);
  const drain = React.useMemo(() => pipeGeo([[0, 1.76, 0], [0.1, 1.2, -0.5], [0.6, 0.75, -1.4], [0.9, 0.62, -1.9]], 0.07), []);
  return <>
    <CBox s={[6.6, 0.12, 6.6]} p={[0, 0.06, 0]} c="#5a6270" k="metal" rough={0.4} metal={0.8} />
    <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><ringGeometry args={[2.9, 3.05, 64]} /><Cel c="#f2c230" k="paint" /></mesh>
    {Array.from({ length: 8 }).map((_, i) => {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      return <group key={i} position={[Math.cos(a) * 3.0, 0.12, Math.sin(a) * 3.0]}>
        <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.11, 0.11, 0.03, 16]} /><meshPhysicalMaterial color="#b4bac2" roughness={0.3} metalness={1} /></mesh>
        <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[0.07, 0.07, 0.08, 6]} /><meshPhysicalMaterial color="#8d949d" roughness={0.35} metalness={1} /></mesh>
        <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.03, 0.03, 0.06, 10]} /><meshPhysicalMaterial color="#c9ced6" roughness={0.3} metalness={1} /></mesh>
      </group>;
    })}
    <mesh geometry={feed} castShadow><meshPhysicalMaterial color="#b87333" roughness={0.3} metalness={1} userData={{ surf: "metal" }} /></mesh>
    <mesh geometry={drain} castShadow><meshPhysicalMaterial color="#1e1e24" roughness={0.6} metalness={0.2} userData={{ surf: "fabric" }} /></mesh>
    {[[1.2, 0.66, -1.7], [0.9, 0.66, -1.9]].map((p, i) => <mesh key={i} position={p as V3}><cylinderGeometry args={[0.1, 0.12, 0.1, 6]} /><meshPhysicalMaterial color="#c9a24a" roughness={0.3} metalness={1} /></mesh>)}
    {/* oil-pressure gauge on a stand, back right */}
    <group position={[2.0, 0.6, -1.0]} rotation={[0, -0.5, 0]}>
      <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.035, 0.035, 1.1, 10]} /><meshPhysicalMaterial color="#3a4250" roughness={0.4} metalness={0.8} /></mesh>
      <group position={[0, 1.2, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.24, 0.24, 0.1, 32]} /><meshPhysicalMaterial color="#2a2d33" roughness={0.4} metalness={0.6} /></mesh>
        <mesh position={[0, 0, 0.051]}><circleGeometry args={[0.2, 32]} /><meshStandardMaterial color="#f4f4f0" roughness={0.6} userData={{ surf: "none" }} /></mesh>
        <mesh position={[0, 0, 0.05]}><torusGeometry args={[0.21, 0.025, 8, 32]} /><meshPhysicalMaterial color="#e8ecf0" roughness={0.1} metalness={1} /></mesh>
        {Array.from({ length: 9 }).map((_, k) => { const a = -2.3 + k * (4.6 / 8); return <mesh key={k} position={[Math.sin(a) * 0.16, Math.cos(a) * 0.16, 0.053]} rotation={[0, 0, -a]}><planeGeometry args={[0.012, 0.04]} /><meshBasicMaterial color={k > 6 ? "#d0322a" : "#1e1e24"} /></mesh>; })}
        <mesh position={[0.05, 0.03, 0.056]} rotation={[0, 0, -0.9]}><planeGeometry args={[0.014, 0.15]} /><meshBasicMaterial color="#d0322a" /></mesh>
        <mesh position={[0, 0, 0.06]}><circleGeometry args={[0.02, 12]} /><meshBasicMaterial color="#1e1e24" /></mesh>
      </group>
    </group>
  </>;
};
const close = (x = 0, k = 0.12): ReturnType<typeof cam> => push([x + 0.6, 2.9, 4.4], [x, 2.6, 0], k, 38);
const turbineClose = (k = 0.14) => push([-5.4, 3.1, 2.6], [-1.4, 2.6, 0], k, 38);
const compClose = (k = 0.14) => push([5.4, 3.1, 2.6], [1.4, 2.6, 0], k, 38);

// the engine bench
const Bench: React.FC<{ dur: number; c?: ReturnType<typeof cam>; boost?: number | ((t: number) => number); turbo?: boolean; heat?: number; guy?: Pose | false; children?: React.ReactNode }> = ({
  dur, c, boost = 0, turbo = false, heat = 0.6, guy = false, children,
}) => (
  <Stage look={hangarLook} dur={dur} cam={c ?? push([0.6, 2.9, 10.5], [0.6, 1.8, 0], 0.12)}>
    <Hangar />
    <Engine pos={[-0.6, 0, 0]} boost={boost} turbo={turbo} heat={heat} />
    {guy ? <Guy pos={[-4.6, 0, 1.8]} pose={{ armR: "point", look: 0.7, ...guy }} /> : null}
    {children}
  </Stage>
);
const MountainScene: React.FC<{ dur: number; c?: ReturnType<typeof cam>; turbo?: boolean; smoke?: number | ((t: number) => number); people?: boolean; guide?: V3; children?: React.ReactNode }> = ({ dur, c, turbo = true, smoke = 0.4, people = true, guide, children }) => (
  <Stage look={mountainLook} dur={dur} cam={c ?? orbit([5, 3.2, 11], [0, 1.6, 0], -1.4)}>
    <Mountain />
    <Truck pos={[0, 0, 0]} rotY={0.25} turbo={turbo} smoke={smoke} />
    {(() => {
      // 9:16: bring the guide into frame, but never as a giant head in front of a close camera
      const v = React.useContext(VerticalCtx);
      const gp: V3 = guide ?? (v ? [1.5, 0, 3.6] : [3.6, 0, 2.2]);
      const f = (c ?? orbit([5, 3.2, 11], [0, 1.6, 0], -1.4)).from;
      const ok = !!guide || !v || Math.hypot(f[0] - gp[0], f[2] - gp[2]) > 5;
      return people && ok ? <Guy spec={moss} pos={gp} pose={{ armR: "point", look: -0.7 }} seed={5} /> : null;
    })()}
    {children}
  </Stage>
);
const SeaScene: React.FC<{ dur: number; c?: ReturnType<typeof cam>; children?: React.ReactNode }> = ({ dur, c, children }) => (
  <Stage look={seaLook} dur={dur} cam={c ?? orbit([6, 4, 18], [0, 2, 0], -2)}><Sea /><Liner pos={[0, 0, 0]} />
    {/* foreground: a channel buoy just off the bow side + gulls circling the funnels */}
    <Buoy p={[7.5, -0.2, 9]} /><Gulls c={[0, 9, 2]} />{children}</Stage>
);
const SkyScene: React.FC<{ dur: number; c?: ReturnType<typeof cam>; kind?: "bomber" | "fighter" | "biplane"; turbo?: number | ((t: number) => number); xray?: boolean; banner?: React.ReactNode; children?: React.ReactNode }> = ({ dur, c, kind = "bomber", turbo = 0.6, xray = false, banner, children }) => {
  const t = useT();
  return (
    <Stage look={skyLook} dur={dur} cam={c ?? orbit([8, 2.5, 16], [0, 0, 0], -2.5)}>
      <Clouds />
      <Plane kind={kind} pos={[0, Math.sin(t * 0.8) * 0.2, 0]} rot={[Math.sin(t * 0.6) * 0.05, 0, 0]} turbo={turbo} xray={xray} color={kind === "fighter" ? "#7a8a6a" : kind === "biplane" ? "#c9b48a" : "#a8b0ba"} />
      {/* anything towed by the plane rides on the same bob + roll */}
      {banner ? <group position={[0, Math.sin(t * 0.8) * 0.2, 0]} rotation={[Math.sin(t * 0.6) * 0.05, 0, 0]}>{banner}</group> : null}
      {children}
    </Stage>
  );
};
const Garage: React.FC<{ dur: number; c?: ReturnType<typeof cam>; tidy?: boolean; children?: React.ReactNode }> = ({ dur, c, tidy, children }) => (
  <Stage look={seventiesLook} dur={dur} cam={c ?? push([3.5, 2.4, 9], [0, 1.0, 0], 0.12)}>
    <Hangar bench={false} warm tidy={tidy} />
    {children}
  </Stage>
);
const Pit: React.FC<{ dur: number; c?: ReturnType<typeof cam>; smoke?: number | ((t: number) => number); children?: React.ReactNode }> = ({ dur, c, smoke = 0, children }) => (
  <Stage look={pitLook} dur={dur} cam={c ?? orbit([4, 2.2, 9], [0, 0.8, 0], -1.6)}>
    <Street track />
    <F1Car pos={[0, 0, 0]} rotY={0.2} smoke={smoke} />
    {children}
  </Stage>
);
const Road: React.FC<{ dur: number; c?: ReturnType<typeof cam>; badge?: string; color?: string; model?: "hatch" | "saab"; children?: React.ReactNode }> = ({ dur, c, badge, color = "#3f6fae", model = "hatch", children }) => (
  <Stage look={streetLook} dur={dur} cam={c ?? orbit([5, 2.4, 9], [0, 1.0, 0], -1.4)}>
    <Street />
    <OldCar model={model} pos={[0, 0, -2.4]} rotY={0.15} badge={badge} color={color} />
    {children}
  </Stage>
);
const Paper: React.FC<{ dur: number; c?: ReturnType<typeof cam>; who?: boolean; children?: React.ReactNode }> = ({ dur, c, who = true, children }) => (
  <Stage look={paperLook} dur={dur} cam={c ?? push([0.8, 2.6, 7], [0, 2.0, 0], 0.15)}>
    <Hangar />
    <Patent pos={[0.6, 2.2, 0]} />
    {who ? <Guy spec={buchi} pos={[-2.4, 0, 1.2]} pose={{ armR: "point", look: 0.7 }} seed={7} /> : null}
    {children}
  </Stage>
);
const CtaShot: React.FC<P & { short?: boolean }> = ({ dur, lang, short = false }) => { const v = React.useContext(VerticalCtx); return (
  <Stage look={hangarLook} dur={dur} cam={v ? cam([0.0, 2.05, 5.6], [0.0, 1.95, 0.8], 40, [0.0, 2.02, 5.25], [0.0, 1.95, 0.8]) : cam([0.4, 2.75, 6.6], [0.4, 2.75, 0.8], 40, [0.4, 2.7, 6.1], [0.4, 2.75, 0.8])}>
    <Hangar />
    <Box size={[2.4, 0.9, 1.4]} pos={[0.4, 0.45, 0.8]} color="#8a5a3a" rough={0.55} surf="wood" />
    <CommentCTA keyword="TURBO" reply={short ? (lang === "es" ? "¡Aquí tienes el documental del turbo!" : "Here's the full turbo documentary!") : (lang === "es" ? "¡Aquí tienes las 5 costumbres del turbo!" : "Here are the 5 turbo habits!")} channel="nebuu3d" mode="both" lang={lang} position={[0.4, 2.08, 0.8]} />
    <Guy pos={v ? [-1.0, 0, 0.75] : [-1.9, 0, 1.4]} h={v ? 1.85 : 2.4} pose={{ armR: "point", look: 0.8, face: "happy" }} />
    {!v && <Turbo pos={[3.0, 1.4, 0.4]} s={0.45} heat={0.5} spin={20} />}
    {/* series sign (numbers only): episode #1 of the series */}
    <Plaque text="#1" pos={v ? [-1.15, 3.35, -0.6] : [-1.9, 3.6, -0.6]} w={1.0} h={0.7} />
  </Stage>
); };

// ---------------- the 121 shots ----------------
export const SHOTS: Record<number, React.FC<P>> = {
  // ===== 1 — hook (frame 0: the glowing turbine already spinning) =====
  1: ({ dur, lang }) => <>
    <Hero dur={dur} look={glowLook} c={punchZoom(push([-4.4, 2.8, 1.5], [-1.4, 2.6, 0], 0.16, 38), S(dur) * 0.75, 0.14)} heat={1} open={1} spin={30} />
    <Rpm lang={lang} from={60000} end={S(dur) * 0.75} />
  </>,
  2: ({ dur }) => <Hero dur={dur} look={glowLook} c={push([-4.8, 1.2, 3.4], [-1.4, 1.4, 0.4], 0.12, 40)} heat={1} open={1} spin={30} />,
  3: ({ dur, lang }) => <>
    <Hero dur={dur} look={glowLook} c={turbineClose(0.2)} heat={(t) => 0.5 + 0.5 * ramp(t, 0, S(dur) * 0.6)} open={1} spin={30} />
    <Num dur={dur} lang={lang} from={300} to={950} a={0.05} b={0.6} suffix=" °C" accent="#ff6a3a" />
  </>,
  4: ({ dur }) => <Hero dur={dur} c={orbit([1.5, 3.4, 9.5], [0, 2.4, 0], -2.4)} heat={0.8} open={(t) => 1 - ramp(t, 0.2, S(dur) * 0.6)} guy={{ face: "smirk" }} />,
  5: ({ dur }) => <Bench dur={dur} turbo heat={0.8} boost={0.6} guy={{ face: "troll" }} />,
  6: ({ dur }) => <><Hero dur={dur} c={push([0, 3.6, 11], [0, 2.6, 0], 0.1)} heat={0.6} guy={{ armR: "show" }} /><Cards appear={S(dur) * 0.2} /></>,
  7: ({ dur }) => <><Paper dur={dur} /><Cards active={0} /></>,
  8: ({ dur }) => <><SkyScene dur={dur} turbo={1} /><Cards active={1} /></>,
  9: ({ dur }) => <><Garage dur={dur}><OldCar model="jetfire" pos={[0, 0, 0]} rotY={0.3} color="#6e2228" /><Guy spec={driver} pos={[-3.4, 0, 1.6]} pose={{ face: "skeptical", armL: "hips", armR: "hips" }} /></Garage><Cards active={2} /></>,
  10: ({ dur }) => <Hero dur={dur} c={push([0, 4.2, 13], [0, 2.4, 0], 0.18)} heat={0.7} guy={{ armR: "wave", face: "happy" }}>
    <Plaque text="#1" pos={[4.2, 3.6, -1]} w={1.4} h={1.0} pop={(t) => ramp(t, 0.3, 0.8)} />
  </Hero>,

  // ===== 2 — physics from scratch =====
  11: ({ dur }) => <Bench dur={dur} guy={{ armR: "point" }} />,
  12: ({ dur }) => <Bench dur={dur} c={push([1.5, 2.4, 6.2], [-0.6, 1.8, 0.7], 0.12)}>
    <Stream color={AIR} speed={0.5} n={24} path={(u) => [-5 + u * 4.4, 3.4 - u * 0.9, 0.9]} />
    <Stream color={GAS} speed={0.6} n={18} path={(u) => [1.6 + u * 3.0, 2.55 + u * 0.6, 1.0]} />
  </Bench>,
  13: ({ dur }) => <Bench dur={dur} c={push([-1.6, 2.2, 3.6], [-2.2, 1.9, 0.7], 0.12, 36)} />,
  14: ({ dur }) => <Bench dur={dur} c={orbit([1.2, 1.6, 5.0], [-0.6, 1.4, 0.7], -1.2, 38)}>
    <Box size={[0.3, 0.3, 3.6]} pos={[-0.6, 0.35, 0.2]} rot={[0, 0, useT() * 4]} color="#c9ced6" rough={0.3} />
  </Bench>,
  15: ({ dur }) => <Bench dur={dur} c={push([-1.4, 2.4, 4.2], [-1.65, 2.3, 0.7], 0.12, 36)} guy={{ face: "skeptical" }} />,
  16: ({ dur, lang }) => <>
    <Stage look={hangarLook} dur={dur} cam={push([0, 3.0, 9.0], [0, 2.4, 0], 0.1)}><Hangar /><Balance pos={[0, 0, 0]} air={(t) => ramp(t, 0.2, S(dur) * 0.8)} label={lang === "es" ? "14,7 : 1" : "14.7 : 1"} /></Stage>
    <Num dur={dur} lang={lang} from={0} to={14.7} decimals={1} suffix=" kg" a={0.2} b={0.8} x={0.24} y={0.78} accent="#7fc8ff" />
  </>,
  17: ({ dur, lang }) => <Stage look={hangarLook} dur={dur} cam={orbit([3, 2.6, 7.5], [-1, 2.2, 0], -2)}><Hangar /><Balance pos={[0, 0, 0]} air={1} label={lang === "es" ? "14,7 : 1" : "14.7 : 1"} /><Guy pos={[3.6, 0, 1.4]} pose={{ face: "happy", armR: "point", look: -0.7 }} /></Stage>,
  18: ({ dur }) => <Bench dur={dur} boost={0} guy={{ face: "poker", armL: "hips" }}>
    <Stream color={AIR} speed={0.4} n={10} path={(u) => [-5 + u * 4.4, 3.4 - u * 0.9, 0.9]} />
  </Bench>,
  19: ({ dur }) => <Bench dur={dur} c={push([-1.6, 2.2, 3.2], [-2.2, 1.9, 0.7], 0.08, 36)} guy={false}>
    <Plaque text="100 %" pos={[-2.2, 3.7, 0.9]} w={1.2} h={0.45} pop={(t) => ramp(t, 0.3, 0.7)} />
  </Bench>,
  20: ({ dur }) => <Bench dur={dur} boost={(t) => ramp(t, 0.3, S(dur) * 0.8)} c={push([-1.6, 2.4, 4.2], [-2.2, 2.1, 0.7], 0.14, 36)}>
    <Stream color={AIR} speed={1.0} n={36} size={0.09} path={(u) => [-5.5 + u * 3.4, 3.6 - u * 1.0, 0.9]} />
  </Bench>,
  21: ({ dur }) => <Hero dur={dur} c={compClose(0.12)} open={1} heat={0} flow={0} air={1} spin={22} />,
  22: ({ dur, lang }) => <>
    <Bench dur={dur} boost={(t) => ramp(t, 0.2, S(dur) * 0.6)}>
      <Stream color={AIR} speed={1.0} n={40} size={0.09} path={(u) => [-5.5 + u * 4.2, 3.6 - u * 1.0, 0.9]} />
    </Bench>
    <Num dur={dur} lang={lang} from={1} to={2} decimals={0} prefix="× " a={0.2} b={0.6} />
  </>,
  23: ({ dur }) => <Hero dur={dur} c={compClose(0.1)} open={1} heat={0} flow={0} air={0} spin={(t) => 6 * (1 - ramp(t, 0, S(dur) * 0.7))} guy={{ face: "skeptical", armR: "shrug", armL: "shrug" }} />,
  24: ({ dur }) => <Bench dur={dur} guy={{ face: "troll" }}>
    {/* a belt from the crank to a compressor wheel (supercharger) */}
    <group position={[3.4, 1.6, 0.9]} rotation={[useT() * 8, 0, 0]}><Box size={[0.3, 1.1, 1.1]} color="#c9ced6" rough={0.3} ink /></group>
    <Box size={[3.6, 0.08, 0.08]} pos={[1.6, 0.75, 1.0]} rot={[0, 0, 0.28]} color="#1e1e24" bevel={false} />
    <Plaque text="− %" pos={[3.4, 3.2, 0.9]} w={1.0} h={0.5} pop={(t) => ramp(t, S(dur) * 0.55, S(dur) * 0.75)} fg="#ff6a5a" />
  </Bench>,
  25: ({ dur }) => <Bench dur={dur} heat={1} c={push([2.6, 3.0, 4.4], [1.2, 2.5, 0.9], 0.18, 36)}>
    <Stream color={GAS} speed={0.8} n={30} size={0.09} path={(u) => [1.6 + u * 4.0, 2.55 + u * 0.8, 1.0]} />
  </Bench>,
  26: ({ dur, lang }) => <>
    <Bench dur={dur} heat={1}><Stream color={GAS} speed={0.8} n={34} size={0.1} path={(u) => [1.6 + u * 5.0, 2.55 + u * 1.2, 1.0]} /></Bench>
    <Num dur={dur} lang={lang} from={0} to={33} suffix=" %" a={0.3} b={0.75} accent="#ff8a3a" />
  </>,
  27: ({ dur }) => <Road dur={dur} c={push([-4, 0.9, 4.5], [-2.2, 0.6, -2.4], 0.14)}>
    <Stream color={GAS} speed={0.5} n={20} size={0.12} path={(u) => [-2.2 - u * 4, 0.55 + u * 1.2, -2.4]} />
  </Road>,
  28: ({ dur }) => <Bench dur={dur} heat={1} c={push([0.4, 3.2, 15.5], [0.6, 1.9, 0], 0.08)} guy={{ face: "happy", armR: "up" }}>
    {/* a pinwheel in the exhaust stream */}
    <group position={[4.0, 3.2, 1.0]} rotation={[useT() * 6, 0, 0]}>{[0, 1, 2, 3].map((i) => <Box key={i} size={[0.06, 0.8, 0.3]} pos={[0, 0.35, 0]} rot={[i * Math.PI / 2, 0, 0]} color={["#e0442a", "#f2c14e", "#3f6fae", "#4f8a3c"][i]} bevel={false} />)}</group>
    <FlowLines color={GAS} speed={0.8} r={0.03} pulses={2} paths={[0, 1, 2].map((j) => (u: number): [number, number, number] => [1.6 + u * 2.8, 2.55 + u * 0.7 + Math.sin(u * 9 + j * 2) * 0.06 * u, 1.0 + (j - 1) * 0.12 * (0.3 + u)])} />
  </Bench>,
  // exploded view, colour-coded like a CAD sheet: turbine (orange) · shaft · compressor (blue)
  29: ({ dur }) => <Hero dur={dur} tech c={orbit([1.2, 4.0, 9.6], [0, 2.6, 0], 2.0)} open={1} heat={0.2} spin={6} explode={(t) => ease(ramp(t, 0.2, S(dur) * 0.6))} cad={(t) => ease(ramp(t, 0.3, S(dur) * 0.7))} />,
  30: ({ dur }) => <Hero dur={dur} look={glowLook} c={turbineClose(0.12)} open={1} heat={0.9} spin={24} />,
  31: ({ dur }) => <Hero dur={dur} c={compClose(0.14)} open={1} heat={0.5} spin={24} />,
  32: ({ dur }) => <Hero dur={dur} tech c={orbit([0, 4.2, 9.0], [0, 2.6, 0], 2.4)} open={(t) => 1 - ramp(t, S(dur) * 0.5, S(dur) * 0.85)} explode={(t) => 1 - ease(ramp(t, 0.1, S(dur) * 0.55))} cad={(t) => 1 - ramp(t, 0.1, S(dur) * 0.5)} heat={0.9} />,
  33: ({ dur }) => <Bench dur={dur} turbo heat={0.9} boost={(t) => ramp(t, 0.2, S(dur) * 0.8)} c={push([1.6, 3.0, 8.0], [1.4, 2.2, 0], 0.14)} />,
  34: ({ dur, lang }) => <>
    <Stage look={hangarLook} dur={dur} cam={push([0, 2.4, 6.4], [0, 2.4, 0], 0.1)}><Hangar /><Gauge pos={[0, 2.4, 0]} s={1.4} value={(t) => 0.25 + 0.5 * ease(ramp(t, 0.3, S(dur) * 0.7))} /></Stage>
    <Num dur={dur} lang={lang} from={0.5} to={1.5} decimals={1} suffix=" bar" a={0.3} b={0.7} />
  </>,
  35: ({ dur }) => <Bench dur={dur} turbo heat={0.8} boost={1}>
    {/* a second "atmosphere": a translucent blue slab pressing down */}
    <mesh position={[-0.6, 4.6 - 1.0 * ease(ramp(useT(), 0.2, S(dur) * 0.6)), -0.2]}><boxGeometry args={[5, 1.0, 2.2]} /><meshBasicMaterial color={AIR} transparent opacity={0.35} toneMapped={false} /></mesh>
  </Bench>,
  36: ({ dur }) => <Stage look={glowLook} dur={dur} cam={push([0.9, 3.4, 6.6], [0, 2.0, 0], 0.14, 38)}><Studio /><Bearing pos={[0, 2.0, 0]} heat={0.5} oil={1} /></Stage>,
  37: ({ dur }) => <Road dur={dur} c={orbit([4, 2.0, 8], [0, 1.0, -2.4], -1.2)}><Guy pos={[3.0, 0, 0.4]} pose={{ armR: "show", face: "smirk", look: -0.6 }} /></Road>,
  38: ({ dur, lang }) => <CtaShot dur={dur} lang={lang} />,
  39: ({ dur }) => <Paper dur={dur} c={orbit([2.2, 2.6, 7.4], [0, 2.0, 0], -1.6)} />,

  // ===== 3 — 1905–1945 =====
  40: ({ dur }) => <><Paper dur={dur}><Plaque text="1905" pos={[2.85, 3.15, -0.3]} w={1.8} h={0.8} pop={(t) => ramp(t, 0.2, 0.6)} /></Paper><Cards flips={[S(dur) * 0.6]} active={0} /></>,
  41: ({ dur }) => <Paper dur={dur} c={push([0.6, 2.4, 4.4], [0.6, 2.2, 0], 0.12, 36)} who={false} />,
  42: ({ dur }) => <Hero dur={dur} look={glowLook} c={turbineClose(0.16)} open={1} heat={1} spin={(t) => 26 + Math.sin(t * 13) * 6} />,
  43: ({ dur }) => <Stage look={paperLook} dur={dur} cam={orbit([3, 2.6, 8], [0, 1.6, 0], -2)}>
    <Hangar /><Guy spec={buchi} pos={[0, 0, 0.6]} pose={{ face: "poker", armL: "cross", armR: "cross" }} seed={7} />
    <Guy spec={moss} pos={[-2.6, 0, 1.0]} pose={{ face: "lol", look: 0.6 }} seed={11} /><Guy pos={[2.6, 0, 1.0]} pose={{ face: "troll", look: -0.6 }} seed={12} />
    <Turbo pos={[0, 3.6, -1]} s={0.5} heat={0.2} spin={(t) => 3 + Math.sin(t * 2)} flow={0} />
  </Stage>,
  44: ({ dur }) => <SkyScene dur={dur} kind="biplane" turbo={0} c={whipPan(orbit([6, 1.8, 12], [0, 0, 0], -2), 0, 1)} />,
  45: ({ dur, lang }) => <>
    <SkyScene dur={dur} kind="biplane" turbo={0} c={push([0, 6, 18], [0, 0, 0], 0.12)}>
      <Stream color={AIR} speed={0.15} n={(40)} size={0.12} on={(t) => 1 - 0.66 * ramp(t, 0.3, S(dur) * 0.8)} path={(u) => [-8 + (u * 7919 % 16), -2 + ((u * 104729) % 6), -3 + ((u * 1299709) % 6)]} />
    </SkyScene>
    <Num dur={dur} lang={lang} from={100} to={34} suffix=" %" a={0.3} b={0.8} label={lang === "es" ? "aire a 10 km" : "air at 10 km"} accent="#7fc8ff" />
  </>,
  46: ({ dur }) => <SkyScene dur={dur} kind="biplane" turbo={0} c={push([3, 1.0, 6], [1.5, 0, 0], 0.12, 38)} />,
  47: ({ dur }) => <MountainScene dur={dur} turbo={false} smoke={0} c={push([2, 2.6, 12], [0, 2.0, 0], 0.14)}><Plaque text="1918" pos={[-4.2, 3.8, -1]} w={1.8} h={0.8} pop={(t) => ramp(t, 0.3, 0.7)} /></MountainScene>,
  48: ({ dur, lang }) => <>
    <MountainScene dur={dur} people={false} c={push([0, 6, 40], [0, 10, -30], 0.1, 40)} />
    <Num dur={dur} lang={lang} from={0} to={4300} suffix=" m" a={0.2} b={0.7} />
  </>,
  49: ({ dur, lang }) => <>
    <MountainScene dur={dur} turbo={false} smoke={0.3} c={push([-1.5, 2.6, 6.5], [-0.8, 2.0, 0], 0.12, 38)} people={false} />
    <Num dur={dur} lang={lang} from={0} to={230} suffix={lang === "es" ? " CV" : " hp"} a={0.45} b={0.8} accent="#ff6a5a" />
  </>,
  50: ({ dur, lang }) => <>
    <MountainScene dur={dur} turbo smoke={0.8} c={push([0.4, 1.9, 11.5], [2.0, 1.35, 1.4], 0.1, 38)} guide={[2.9, 0, 2.6]} />
    <Num dur={dur} lang={lang} from={230} to={356} suffix={lang === "es" ? " CV" : " hp"} a={0.35} b={0.75} accent="#7dff9a" />
  </>,
  51: ({ dur, lang }) => <>
    <MountainScene dur={dur} turbo smoke={0.8} c={orbit([4, 3, 10], [0, 1.8, 0], -2)} />
    <Num dur={dur} lang={lang} from={0} to={55} prefix="+" suffix=" %" a={0.2} b={0.6} accent="#7dff9a" />
  </>,
  52: ({ dur, lang }) => <>
    <SkyScene dur={dur} kind="biplane" turbo={1} c={React.useContext(VerticalCtx) ? push([-12.5, 0.6, 10.2], [-2.7, -0.9, 0], 0.08, 40) : push([5, -1, 12], [-1.4, 0.3, 0], 0.12)} banner={<TowBanner text="1920" from={[-2.3, 0.1, 0]} rope={1.0} w={2.2} h={0.8} pop={(t) => ramp(t, 0.2, 0.8)} />} />
    <Num dur={dur} lang={lang} from={6000} to={10093} suffix=" m" a={0.3} b={0.8} />
  </>,
  53: ({ dur }) => {
    // the pilot sits IN the open cockpit (lower body hidden by the fuselage and the cockpit well); the plane pitches, the
    // seat point follows it, the drawn character stays upright
    const pitch = -0.08 - 0.12 * ramp(useT(), S(dur) * 0.4, S(dur));
    const [cx, cy] = BIPLANE_COCKPIT;
    const seat: V3 = [cx * Math.cos(pitch) - cy * Math.sin(pitch), cx * Math.sin(pitch) + cy * Math.cos(pitch) - 0.4, 0];
    return <Stage look={skyLook} dur={dur} cam={push([-0.5, 1.75, 2.7], [-0.3, 0.75, 0], 0.1, 38)}>
      <Clouds y={-4} /><Plane kind="biplane" pos={[0, 0, 0]} rot={[0, 0, pitch]} turbo={1} />
      <Guy spec={pilot} pos={seat} h={1.0} pose={{ face: "derp" }} seed={4} />
    </Stage>;
  },
  54: ({ dur }) => <SeaScene dur={dur} c={whipPan(push([10, 2, 22], [0, 2, 0], 0.12), 0, -1)} />,
  55: ({ dur }) => <SeaScene dur={dur}><Plaque text="1926" pos={[-6, 6.5, -2]} w={1.8} h={0.8} pop={(t) => ramp(t, 0.2, 0.6)} /></SeaScene>,
  56: ({ dur, lang }) => <>
    <SeaScene dur={dur} c={punchZoom(push([4, 3, 11], [0, 2, 0], 0.12), S(dur) * 0.7, 0.12)} />
    <Num dur={dur} lang={lang} from={1750} to={2500} suffix={lang === "es" ? " CV" : " hp"} a={0.25} b={0.7} accent="#7dff9a" />
  </>,
  57: ({ dur }) => <SeaScene dur={dur} c={orbit([-14, 5, 24], [0, 2, 0], 3)}><Liner pos={[-14, 0, -16]} s={0.8} /><Liner pos={[16, 0, -22]} s={0.7} /></SeaScene>,
  58: ({ dur }) => <SkyScene dur={dur} kind="bomber" turbo={0.4} c={push([0, 1, 26], [0, 0, 0], 0.18)} />,
  59: ({ dur }) => <SkyScene dur={dur} kind="bomber" turbo={1} c={orbit([10, 3, 16], [0, 0, 0], -3)}>
    <Plane kind="fighter" pos={[-6, 3, 5]} turbo={1} color="#7a8a6a" />
  </SkyScene>,
  60: ({ dur, lang }) => <>
    <SkyScene dur={dur} kind="bomber" turbo={1} c={push([6, -2, 18], [0, 0, 0], 0.1)} />
    <Num dur={dur} lang={lang} from={6000} to={10000} suffix=" m" prefix="> " a={0.25} b={0.7} />
  </>,
  61: ({ dur }) => <SkyScene dur={dur} kind="fighter" turbo={(t) => ramp(t, 0.3, S(dur) * 0.6)} xray c={orbit([0, 4, 11], [0, 0, 0], 2)} />,
  62: ({ dur }) => <Hero dur={dur} look={glowLook} c={turbineClose(0.12)} open={1} heat={1} spin={30}>
    <Plaque text="Ni · Cr" pos={[-3.6, 4.2, -0.5]} w={1.6} h={0.6} pop={(t) => ramp(t, 0.4, 0.8)} />
  </Hero>,
  63: ({ dur }) => <><Hero dur={dur} c={push([0, 3.4, 10], [0, 2.6, 0], 0.14)} heat={0.6} guy={{ face: "proud", armR: "up" }} /><Cards flips={[-1, S(dur) * 0.5]} active={1} /></>,
  64: ({ dur }) => <Garage dur={dur} c={push([4, 1.6, 7], [0, 1.0, 0], 0.14)}><OldCar model="jetfire" pos={[0, 0, 0]} rotY={0.4} color="#6e2228" jolt={(t) => (t > S(dur) * 0.6 ? Math.sin(t * 30) * 0.4 : 0)} /></Garage>,

  // ===== 4 — 1962–1989 =====
  65: ({ dur }) => <Garage dur={dur}><OldCar model="jetfire" pos={[-2.8, 0, 0]} rotY={0.35} color="#6e2228" /><OldCar model="corvair" pos={[2.8, 0, -1]} rotY={0.25} color="#d0a03a" /><Plaque text="1962" pos={[0, 4.2, -2]} w={1.8} h={0.8} pop={(t) => ramp(t, 0.2, 0.6)} /></Garage>,
  66: ({ dur }) => <Paper dur={dur} c={push([0, 2.6, 7.6], [0, 2.0, 0], 0.1)}><Plaque text="1879 – 1959" pos={[3.6, 4.0, -0.6]} w={2.6} h={0.7} bg="#2a2a30" fg="#e8e4da" pop={(t) => ramp(t, 0.3, 0.8)} /></Paper>,
  67: ({ dur }) => <Garage dur={dur} c={push([3.2, 2.6, 4.6], [1.2, 1.2, 0.4], 0.12, 38)}><OldCar model="jetfire" pos={[0, 0, 0]} rotY={0.2} color="#6e2228" tank /><Stream color={AIR} speed={0.6} n={14} path={(u) => [1.4 - u * 1.2, 1.2 - u * 0.3, 0.55]} /></Garage>,
  68: ({ dur }) => <Garage dur={dur} c={orbit([3, 2.2, 6], [0.8, 1.2, 0], -1.4)}><OldCar model="jetfire" pos={[0, 0, 0]} rotY={0.2} color="#6e2228" tank /><Guy spec={driver} pos={[-2.8, 0, 1.4]} pose={{ face: "lol", armR: "point", look: 0.6 }} /></Garage>,
  69: ({ dur }) => <Garage dur={dur}><OldCar model="jetfire" pos={[0, 0, 0]} rotY={0.3} color="#6e2228" /><Guy pos={[-2.8, 0, 1.6]} pose={{ face: "skeptical", armL: "cross", armR: "cross" }} /><Guy spec={driver} pos={[2.8, 0, 1.6]} pose={{ face: "poker", armL: "hips", armR: "hips" }} /></Garage>,
  70: ({ dur }) => <Hero dur={dur} c={orbit([-3, 3.4, 10], [0, 2.4, 0], 2)} heat={0.4} spin={8} guy={{ face: "poker" }} />,
  71: ({ dur }) => <Garage dur={dur} c={orbit([4.2, 1.8, 6.2], [0, 1.0, 0], -1.4)}><OldCar pos={[0, 0, 0]} rotY={0.5} color="#b8bec8" spoiler /><Plaque text="1973" pos={[-7.0, 5.4, -11.72]} w={2.3} h={1.0} bg="#F8FAFC" fg="#F97316" wall /></Garage>,
  72: ({ dur, lang }) => <>
    <Garage dur={dur} c={push([2, 2.4, 7], [0, 1.4, 0], 0.12)}>
      <Box size={[0.8, 2.2, 0.6]} pos={[-2.6, 1.1, 0]} color="#c0392b" rough={0.4} ink />
      <Box size={[0.6, 0.5, 0.05]} pos={[-2.6, 1.6, 0.32]} color="#f4efe2" bevel={false} />
      <OldCar pos={[1.4, 0, 0]} rotY={0.5} color="#b8bec8" spoiler />
    </Garage>
    <Num dur={dur} lang={lang} from={100} to={400} suffix=" %" a={0.3} b={0.75} accent="#ff6a5a" label={lang === "es" ? "petróleo" : "oil price"} />
  </>,
  73: ({ dur }) => <Garage dur={dur} tidy c={push([6.6, 0.95, 0.35], [2.0, 0.55, 0], 0.1, 34)}><OldCar pos={[0, 0, 0]} rotY={0} color="#b8bec8" spoiler /></Garage>,
  74: ({ dur, lang }) => <>
    <Garage dur={dur} c={push([3.2, 1.4, 4.4], [1.4, 0.6, 0], 0.1, 38)}><OldCar pos={[0, 0, 0]} rotY={0.6} color="#b8bec8" spoiler /><Guy spec={driver} pos={[-2.6, 0, 1.2]} pose={{ face: "laugh" }} /></Garage>
    <Num dur={dur} lang={lang} from={0} to={1672} a={0.4} b={0.85} label={lang === "es" ? "unidades" : "built"} />
  </>,
  75: ({ dur }) => <Hero dur={dur} c={push([0, 3.0, 7.0], [0, 2.6, 0], 0.18)} heat={0.2} spin={4} flow={0.1}><Plaque text="?" pos={[2.9, 4.0, -1.2]} w={0.8} h={0.8} mount="hang" pop={(t) => ramp(t, 0.3, 0.7)} /></Hero>,
  76: ({ dur }) => <Hero dur={dur} c={turbineClose(0.08)} open={1} heat={0.2} spin={3} flow={0.15} air={0.1} />,
  77: ({ dur }) => <>
    <Stage look={seventiesLook} dur={dur} cam={push([0, 3.0, 7.5], [0, 2.6, 0], 0.06)}><Hangar bench={false} warm clear /><LagBars pos={[0, 2.8, 0]} t0={S(dur) * 0.15} lag={S(dur) * 0.7} /></Stage>
  </>,
  78: ({ dur }) => <Hero dur={dur} c={push([-2.8, 2.8, 6.0], [0, 2.6, 0], 0.3)} open={1} heat={(t) => 0.3 + 0.7 * ramp(t, 0.3, S(dur) * 0.5)} spin={(t) => 3 + 30 * ramp(t, 0.3, S(dur) * 0.5)} flow={(t) => ramp(t, 0.3, S(dur) * 0.5)} />,
  79: ({ dur }) => <><Stage look={seventiesLook} dur={dur} cam={push([0, 3.0, 7.5], [0, 2.6, 0], 0.08)}><Hangar bench={false} warm clear /><LagBars pos={[0, 2.8, 0]} t0={0} lag={0.9} /></Stage><Cards flips={[-1, -1, S(dur) * 0.5]} active={2} /></>,
  80: ({ dur }) => {
    const t = useT();
    const k = ramp(t, 0.3, S(dur));
    // the 911 Turbo snapping sideways on a mountain bend (boost arrives late, all at once)
    return <Stage look={mountainLook} dur={dur} cam={cam([-1, 3.2, 9.5], [-0.5, 0.6, 1.5], 40, [1.5, 3.0, 9.0], [1.5, 0.6, 1.5])}>
      <CanyonEnv bridge={false} />
      <OldCar model="911" pos={[-3.5 + 6 * k, 0, 1.5 + Math.sin(k * 3) * 0.9]} rotY={-0.3 + 0.6 * k + (k > 0.6 ? 1.1 * (k - 0.6) : 0)} color="#d0a03a" spin={k > 0.6 ? 30 : 14} />
    </Stage>;
  },
  81: ({ dur }) => <Garage dur={dur} c={push([3, 2.2, 7], [0, 1.2, 0], 0.12)}><OldCar model="911" pos={[0, 0, 0]} rotY={0.4} color="#2a2a30" /><Guy spec={driver} pos={[-2.8, 0, 1.4]} pose={{ face: "scream" }} /></Garage>,
  82: ({ dur }) => <Hero dur={dur} c={push([0, 3.2, 8.4], [0, 2.6, 0], 0.12)} heat={0.6} guy={{ face: "smirk", armR: "show", prop: "wrench" }} />,
  83: ({ dur }) => <Garage dur={dur}><OldCar model="saab" pos={[0, 0, 0]} rotY={0.4} color="#2f5a3a" /><Turbo pos={[3.2, 1.2, 1.0]} s={0.35} heat={0.4} spin={18} /><Plaque text="1978" pos={[-3, 3.4, -1.4]} w={1.8} h={0.8} pop={(t) => ramp(t, 0.2, 0.6)} /></Garage>,
  84: ({ dur }) => <Hero dur={dur} c={turbineClose(0.1)} open={1} heat={0.8}>
    <Stream color={GAS} speed={1.0} n={20} size={0.08} path={(u) => [-1.35 - u * 0.8, 1.2 - u * 1.6, 1.8 + u * 0.6]} />
  </Hero>,
  85: ({ dur }) => <Road dur={dur} color="#2f5a3a" model="saab"><Guy pos={[3.2, 0, 0.4]} pose={{ face: "happy", armR: "wave", look: -0.6 }} /></Road>,
  86: ({ dur }) => <Pit dur={dur} />,
  87: ({ dur }) => <Pit dur={dur} smoke={1}><Plaque text="1977" pos={[-6.2, 3.6, -2]} w={1.8} h={0.8} pop={(t) => ramp(t, 0.2, 0.6)} /></Pit>,
  88: ({ dur }) => <Pit dur={dur} c={orbit([3, 2.4, 9], [0, 1.2, 0], -1.4)}><Podium pos={[-5.6, 0, -6]} pop={(t) => ramp(t, 0.3, 0.9)} /><Plaque text="1979" pos={[3.6, 3.4, -2]} w={1.8} h={0.8} pop={(t) => ramp(t, 0.2, 0.6)} /></Pit>,
  89: ({ dur, lang }) => <>
    <Pit dur={dur} c={punchZoom(push([0, 1.6, 7], [0, 0.8, 0], 0.14), S(dur) * 0.8, 0.14)}><F1Car pos={[-4, 0, -3]} rotY={0.2} color="#e8e4da" /><F1Car pos={[4, 0, -3]} rotY={0.2} color="#c0392b" /></Pit>
    <Num dur={dur} lang={lang} from={500} to={1000} prefix="> " suffix={lang === "es" ? " CV" : " hp"} a={0.35} b={0.8} />
  </>,
  90: ({ dur }) => <Pit dur={dur} c={push([0, 2.6, 8], [0, 1.4, -2], 0.12)}><Podium pos={[-4.8, 0, -6]} /><Plaque text="1983" pos={[3.2, 3.6, -2]} w={1.8} h={0.8} pop={(t) => ramp(t, 0.2, 0.6)} /></Pit>,
  91: ({ dur }) => <Pit dur={dur}><Plaque text="1989 ✕" pos={[-7.2, 3.0, -2]} w={2.8} h={1.1} fg="#ff6a5a" pop={(t) => ramp(t, S(dur) * 0.5, S(dur) * 0.7)} /></Pit>,
  92: ({ dur }) => <Bench dur={dur} turbo heat={0.6} guy={{ face: "smirk", armR: "point" }} />,

  // ===== 5 — today =====
  93: ({ dur }) => <Stage look={hangarLook} dur={dur} cam={push([0, 3.0, 11], [0, 1.8, 0], 0.1)}><Hangar /><Engine pos={[-3.6, 0, 0]} s={0.9} /><Engine pos={[3.2, 0, 0]} s={0.55} turbo heat={0.6} boost={1} /></Stage>,
  94: ({ dur }) => <Road dur={dur} c={orbit([6, 2.2, 10], [0, 1.0, -2.4], -3)} />,
  95: ({ dur }) => <Stage look={hangarLook} dur={dur} cam={push([0, 3.0, 9], [0, 1.6, 0], 0.12)}><Hangar /><Engine pos={[0, 0, 0]} s={1 - 0.4 * ease(ramp(useT(), 0.3, S(dur) * 0.7))} turbo heat={0.5} /></Stage>,
  96: ({ dur }) => <Stage look={hangarLook} dur={dur} cam={push([0.4, 4.2, 3.6], [0, 1.1, 0], 0.12, 38)}><Hangar /><Box size={[3, 1.0, 2.2]} pos={[0, 0.5, 0]} color="#3a3f66" rough={0.5} /><SheetEngine pos={[0, 1.01, 0]} /><Plaque text="2012" pos={[-2.4, 2.8, -1.4]} w={1.6} h={0.7} pop={(t) => ramp(t, 0.2, 0.6)} /></Stage>,
  97: ({ dur, lang }) => <>
    <Stage look={hangarLook} dur={dur} cam={orbit([2.4, 2.6, 4.4], [0, 1.4, 0], -1.2, 38)}><Hangar /><Box size={[3, 1.0, 2.2]} pos={[0, 0.5, 0]} color="#3a3f66" rough={0.5} /><SheetEngine pos={[0, 1.01, 0]} /><Podium pos={[-4.2, 0, -3.4]} /></Stage>
    <Num dur={dur} lang={lang} from={0} to={125} suffix={lang === "es" ? " CV" : " hp"} a={0.2} b={0.6} />
  </>,
  98: ({ dur, lang }) => <>
    <Road dur={dur} c={push([0, 3, 12], [0, 1, -2], 0.1)}><Hatch pos={[-5, 0, -4]} color="#c0392b" /><Hatch pos={[5, 0, -4]} color="#e8e4da" /></Road>
    <Num dur={dur} lang={lang} from={0} to={34} suffix=" %" a={0.2} b={0.6} />
  </>,
  99: ({ dur }) => <><Stage look={hangarLook} dur={dur} cam={push([0, 3.0, 7.5], [0, 2.6, 0], 0.08)}><Hangar /><LagBars pos={[0, 2.8, 0]} t0={0.2} lag={0.35} /></Stage></>,
  100: ({ dur }) => <Stage look={hangarLook} dur={dur} cam={push([0, 3.0, 9], [0, 2.2, 0], 0.1)}><Hangar /><Turbo pos={[-2.4, 2.2, 0]} s={0.6} heat={0.6} spin={30} /><Turbo pos={[2.2, 2.4, 0]} s={1.0} heat={0.7} spin={(t) => 10 + 12 * ramp(t, S(dur) * 0.5, S(dur))} /></Stage>,
  101: ({ dur }) => <Hero dur={dur} look={glowLook} c={turbineClose(0.14)} open={1} heat={0.8} spin={(t) => 12 + 14 * Math.sin(t * 1.5)}>
    {/* moving vanes around the turbine */}
    {Array.from({ length: 10 }).map((_, i) => { const a = (i / 10) * Math.PI * 2; return <Box key={i} size={[0.3, 0.22, 0.04]} pos={[-1.35 * 1.3 + 0.1, 2.6 + Math.sin(a) * 1.15, Math.cos(a) * 1.15]} rot={[a + 0.6 * Math.sin(useT() * 1.5), 0, 0]} color="#f2c14e" bevel={false} />; })}
  </Hero>,
  102: ({ dur }) => <Bench dur={dur} turbo heat={0.6} boost={1}>
    {/* intercooler: a finned radiator in the air path */}
    <Box size={[0.3, 1.6, 2.4]} pos={[4.8, 1.2, 0.6]} color="#c9ced6" rough={0.3} ink />
    {Array.from({ length: 10 }).map((_, i) => <Box key={i} size={[0.32, 0.04, 2.3]} pos={[4.8, 0.5 + i * 0.15, 0.6]} color="#8e96a3" bevel={false} />)}
    <Stream color="#ff9a6a" speed={0.7} n={14} path={(u) => [4.8, 3.2 - u * 1.6, 0.6]} />
    <Stream color={AIR} speed={0.7} n={14} path={(u) => [4.8 - u * 3.6, 0.6 - u * 0.1 + 1.6 * u, 0.9]} />
  </Bench>,
  103: ({ dur }) => <Pit dur={dur} c={push([0, 2.2, 7], [0, 0.8, 0], 0.12)}><F1Car pos={[0, 0, 0]} color="#22c0c0" /></Pit>,
  104: ({ dur }) => <Hero dur={dur} c={orbit([0, 3.6, 7.6], [0, 2.6, 0], 1.6)} open={1} heat={0.3} spin={26} flow={0.2} air={1}>
    <mesh position={[0, 2.6, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.5, 0.08, 10, 30]} /><meshBasicMaterial color="#7fe0ff" toneMapped={false} /></mesh>
  </Hero>,
  105: ({ dur }) => <Hero dur={dur} c={orbit([0, 3.6, 7.6], [0, 2.6, 0], -1.6)} open={1} heat={0.8} spin={26}>
    <Stream color="#7fe0ff" speed={0.8} n={20} size={0.06} path={(u) => [0, 2.6 - u * 2.2, u * 2.0]} />
    <Box size={[1.2, 0.7, 0.8]} pos={[0, 0.35, 2.4]} color="#2a4a7a" rough={0.4} ink />
  </Hero>,
  106: ({ dur }) => <Road dur={dur} c={push([7, 2.2, 10], [0, 1.0, -2.4], 0.14)} />,
  107: ({ dur }) => <Road dur={dur} badge="TSI" c={whipPan(push([-7.4, 1.35, -1.6], [-1.97, 0.75, -2.1], 0.12, 38), 0, 1)} />,
  108: ({ dur }) => {
    const t = useT();
    const badges = ["TSI", "TFSI", "EcoBoost", "TCe"];
    const i = Math.min(3, Math.floor((t / S(dur)) * 4));
    return <Road dur={dur} badge={badges[i]} color={["#3f6fae", "#2a2a30", "#c0392b", "#e8e4da"][i]} c={push([-7.4, 1.35, -1.6], [-1.97, 0.75, -2.1], 0.05, 38)} />;
  },
  109: ({ dur }) => {
    const t = useT();
    const badges = ["TDI", "HDi", "dCi"];
    const i = Math.min(2, Math.floor((t / S(dur)) * 3));
    return <Road dur={dur} badge={badges[i]} color={["#4a4e5e", "#9aa8c0", "#5a3a2a"][i]} c={push([-7.4, 1.35, -1.6], [-1.97, 0.75, -2.1], 0.05, 38)} />;
  },
  110: ({ dur }) => <Road dur={dur}><Guy pos={[3.2, 0, 0.4]} pose={{ face: "neutral", armR: "point", look: -0.6 }} /></Road>,
  // the turbo bearing in cut-away, with the engine (pistons) that feeds it oil right behind it. 9:16: camera further back
  // and higher, so the shaft no longer fills the foreground and the engine block reads over it.
  111: ({ dur }) => { const v = React.useContext(VerticalCtx); return <Stage look={glowLook} dur={dur} focusTarget={v ? [0.2, 1.9, -1.2] : undefined} cam={v ? push([1.4, 3.4, 10.6], [0.2, 1.9, -1.2], 0.05, 38) : push([0.9, 3.4, 6.6], [0, 2.0, 0], 0.12, 38)}><Studio />{v ? <><Engine pos={[0, 0, -1.6]} heat={0.6} /></> : <Bearing pos={[0, 2.0, 0]} heat={0.7} oil={1} />}</Stage>; },
  112: ({ dur }) => { const v = React.useContext(VerticalCtx); return <Stage look={glowLook} dur={dur} focusTarget={v ? [0.2, 1.9, -1.2] : undefined} cam={v ? push([1.4, 3.4, 10.6], [0.2, 1.9, -1.2], 0.08, 38) : push([0.9, 3.4, 6.6], [0, 2.0, 0], 0.2, 38)}><Studio />{v ? <><Engine pos={[0, 0, -1.6]} heat={0.9} /></> : <Bearing pos={[0, 2.0, 0]} heat={1} oil={(t) => 1 - 0.5 * ramp(t, 0.4, S(dur))} burnt={(t) => ramp(t, S(dur) * 0.4, S(dur))} />}</Stage>; },
  113: ({ dur, lang }) => <>
    <Road dur={dur}><Guy pos={React.useContext(VerticalCtx) ? [2.0, 0, 1.2] : [3.2, 0, 0.4]} pose={{ face: "happy", armR: "show", look: -0.6 }} /></Road>
    <Num dur={dur} lang={lang} from={0} to={60} suffix=" s" a={0.3} b={0.8} label={lang === "es" ? "al ralentí" : "idling"} />
  </>,
  114: ({ dur }) => <Road dur={dur} c={push([-6, 1.0, 1.0], [-2.0, 0.6, -2.4], 0.12, 38)}>
    <Stream color="#a8b8e8" speed={0.4} n={24} size={0.16} glow={false} on={(t) => ramp(t, S(dur) * 0.5, S(dur) * 0.7)} path={(u) => [-2.2 - u * 3, 0.55 + u * 1.0, -2.4 + (u - 0.5) * 0.6]} />
  </Road>,
  115: ({ dur }) => <Stage look={glowLook} dur={dur} cam={orbit([0.9, 3.4, 6.6], [0, 2.0, 0], -0.8, 38)}><Studio /><Bearing pos={[0, 2.0, 0]} heat={0.8} oil={0.4} burnt={0.8} /></Stage>,
  116: ({ dur, lang }) => <>
    <Hero dur={dur} look={glowLook} c={punchZoom(push([-4.4, 2.8, 1.5], [-1.4, 2.6, 0], 0.12, 38), 0.1, 0.16)} heat={1} open={1} spin={30} />
    <Rpm lang={lang} from={200000} end={0.1} />
  </>,
  117: ({ dur }) => <Road dur={dur} c={push([8, 3.0, 12], [0, 1.0, -2.4], 0.2)}>
    <Turbo pos={[0, 4.0, -2.4]} s={0.5} heat={0.7} spin={22} />
  </Road>,
  118: ({ dur, lang }) => <CtaShot dur={dur} lang={lang} />,
  119: ({ dur }) => <Stage look={hangarLook} dur={dur} cam={push([0, 3.0, 9], [0, 2.0, 0], 0.12)}>
    <Hangar />
    {/* teaser: two meshing gears for the next episode */}
    {[[-1.0, 1, 0], [1.05, -1, 0.15]].map(([x, d, o], i) => (
      <group key={i} position={[x, 2.4, 0]} rotation={[0, 0, useT() * 1.2 * d + o]}>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <mesh layers={3}><cylinderGeometry args={[1, 1, 0.35, 24]} /><meshPhysicalMaterial color={i ? "#f2c14e" : "#c9ced6"} roughness={0.3} /></mesh>
          {Array.from({ length: 12 }).map((_, j) => <Box key={j} size={[0.3, 0.36, 0.34]} pos={[Math.cos((j / 12) * Math.PI * 2) * 1.1, 0, Math.sin((j / 12) * Math.PI * 2) * 1.1]} rot={[0, -(j / 12) * Math.PI * 2, 0]} color={i ? "#f2c14e" : "#c9ced6"} bevel={false} />)}
        </group>
      </group>
    ))}
    <Plaque text="#2" pos={[3.6, 4.0, -1]} w={1.4} h={1.0} pop={(t) => ramp(t, 0.3, 0.8)} />
  </Stage>,
  120: ({ dur }) => <Road dur={dur} c={push([0, 2.0, 7], [0, 1.2, -2.4], 0.12)}><Guy pos={[3.2, 0, 0.4]} pose={{ face: "smirk", armR: "point", look: -0.6 }} /></Road>,
  // ===== Short-only lines (9:16 cut-downs): hooks with the action at frame 0 + the Short CTA =====
  122: ({ dur }) => <MountainScene dur={dur} turbo smoke={1} people={false} c={push([1.2, 2.4, 6.2], [0.4, 2.0, 0], 0.16, 40)} />,
  123: ({ dur }) => <Garage dur={dur} tidy c={push([6.4, 0.9, 0.3], [2.0, 0.55, 0], 0.12, 36)}><OldCar pos={[0, 0, 0]} rotY={0} color="#b8bec8" spoiler /></Garage>,
  124: ({ dur }) => <Road dur={dur} badge="TSI" c={push([-7.2, 1.3, -1.7], [-1.97, 0.75, -2.1], 0.14, 38)} />,
  125: ({ dur, lang }) => <CtaShot dur={dur} lang={lang} short />,
  121: ({ dur }) => <Road dur={dur} c={push([7, 3.0, 12], [0, 1.0, -2.4], 0.12)}>
    <Guy pos={[3.0, 0, 0.6]} pose={{ face: "happy", armR: "wave", look: -0.4 }} />
    <Plaque text="#1 · #2 →" pos={[-4.2, 3.6, -5]} w={2.6} h={0.9} />
  </Road>,
};
