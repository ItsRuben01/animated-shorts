// ep7 long (16:9, ES, the user's own voice): 62 shots, one per recorded block (episodes/ep7_long_es/guion_locucion.md).
// Chapters: 1 hook+promise (1–9) · 2 science + CTA 1 (10–25) · 3 history & failures (26–37) · 4 factory + master fact (38–52) · 5 future + CTA 2 + close (53–62)
// Tracker: three "?" cards (salt saves it · hollow pickles · the invisible line) flip to ✓ at 22, 33 and 52.
import React from "react";
import { Toon } from "../engine/Toon";
import { Stage } from "../engine/Stage";
import type { V3, Look } from "../engine/Stage";
import type { Arm, Eyes, Mouth } from "../engine/draw";
import { Counter, ProgressCards } from "../engine/Hud";
import { CommentCTA } from "../engine/CommentCTA";
import { Box } from "../engine/kit";
import { fan, worker } from "../ep7/cast";
import { Arrow, Card, Cucumber, Factory, Grader, Jar, PhMeter, Slicer, StepSign, Tank, Tunnel, Washer, XSlice, useT } from "../ep7/sets";
import { Cross } from "../ep10/sets";
import { Sea, Ship, Thermo, Kitchen } from "../ep13/sets";
import { Barrel, Bottle, ClayJar, Drops, Enzyme, Fridge, Heat, Juice, Kraut, LabTanks, Mesopotamia, Salt, Shield, Sugar, Swarm, Yogurt } from "./sets";
import { cam, closeLook, desertLook, ease, factoryLook, kitchenLook, microLook, ramp, seaLook, studioLook, warmLook, xrayLook } from "./world";

type P = { dur: number };
type Pose = { eyes?: Eyes; mouth?: Mouth; armL?: Arm; armR?: Arm; look?: number };

const Worker: React.FC<{ pos: V3; h?: number; pose?: Pose; seed?: number }> = ({ pos, h = 2.5, pose = {}, seed = 3 }) => (
  <Toon spec={worker} pos={pos} h={h} seed={seed} pose={{ eyes: "dot", mouth: "flat", armL: "down", armR: "down", ...pose }} />
);
const Fan: React.FC<{ pos: V3; h?: number; pose?: Pose; seed?: number }> = ({ pos, h = 2.4, pose = {}, seed = 9 }) => (
  <Toon spec={fan} pos={pos} h={h} seed={seed} pose={{ eyes: "wide", mouth: "smile", armL: "down", armR: "down", ...pose }} />
);

const S = (dur: number) => dur / 30;
const Pop: React.FC<{ at: number; pos: V3; children: React.ReactNode }> = ({ at, pos, children }) => {
  const k = ease(ramp(useT(), at, at + 0.35));
  return <group position={pos} scale={0.01 + 0.99 * k}>{children}</group>;
};
const Studio: React.FC = () => (
  <group>
    <Box size={[40, 0.4, 40]} pos={[0, -0.2, 0]} color="#4a4e86" rough={0.85} bevel={false} />
    <Box size={[40, 16, 0.4]} pos={[0, 8, -5]} color="#555a94" rough={0.9} bevel={false} />
    <spotLight position={[-3, 6, 5]} color="#fff0e0" intensity={60} angle={0.6} penumbra={0.6} distance={20} decay={1.6} />
  </group>
);
const Pedestal: React.FC<{ pos: V3; w?: number; h?: number }> = ({ pos, w = 2.2, h = 0.9 }) => (
  <Box size={[w, h, w * 0.6]} pos={[pos[0], h / 2, pos[2]]} color="#5a8fb8" rough={0.5} ink />
);
// wide 16:9 camera helpers (fov 40: half-width ≈ 0.65·d, half-height ≈ 0.36·d)
const wide = (x = 0, y = 3, z = 13, lx = 0, ly = 2) => cam([x, y, z], [lx, ly, 0], 40, [x * 0.5 - 0.6, y - 0.2, z - 1.6], [lx, ly, 0]);
const near = (x = 0, y = 2.2, z = 7.5, lx = 0, ly = 1.6) => cam([x, y, z], [lx, ly, 0], 40, [x * 0.6 + 0.4, y - 0.1, z - 1.0], [lx, ly, 0]);

const CARDS = { y: 0.2, w: 0.26 };
const Cards: React.FC<{ flips?: number[]; active?: number; appear?: number }> = ({ flips = [], active, appear = 0 }) => (
  <ProgressCards total={3} flips={flips} active={active} appear={appear} y={CARDS.y} w={CARDS.w} />
);

// the scene that backs several shots: three brine tanks in the factory, the guide for scale
const Tanks: React.FC<{ dur: number; look?: Look; c?: ReturnType<typeof cam>; nitrogen?: boolean; bubbles?: number; guide?: boolean }> = ({ dur, look = factoryLook, c, nitrogen = false, bubbles = 0.6, guide = true }) => (
  <Stage look={look} dur={dur} cam={c ?? wide(1, 4, 15, 0, 2.5)}>
    <Factory />
    <Tank pos={[-3.6, 0, -1]} bubbles={bubbles} nitrogen={nitrogen} />
    <Tank pos={[0, 0, -1.4]} bubbles={bubbles} nitrogen={nitrogen} />
    <Tank pos={[3.6, 0, -1]} bubbles={bubbles} nitrogen={nitrogen} />
    {guide ? <Worker pos={[-5.6, 0, 2.2]} pose={{ armR: "point", look: 0.7, mouth: "open" }} /> : null}
  </Stage>
);

const CTA_SHOT = (dur: number) => (
  <Stage look={factoryLook} dur={dur} cam={cam([0.4, 2.75, 6.6], [0.4, 2.75, 0.8], 40, [0.4, 2.7, 6.1], [0.4, 2.75, 0.8])}>
    <Factory />
    <Box size={[2.4, 0.9, 1.4]} pos={[0.4, 0.45, 0.8]} color="#5a8fb8" rough={0.6} />
    <CommentCTA keyword="PEPINILLO" reply="¡Aquí la tienes: fermenta sin riesgo!" channel="nebuu3d" mode="both" lang="es" position={[0.4, 2.08, 0.8]} />
    <Worker pos={[-1.9, 0, 1.4]} h={2.4} pose={{ armR: "point", look: 0.8, mouth: "smile", eyes: "happy" }} />
    <Jar pos={[2.5, 0.9, 1.0]} scale={0.45} />
  </Stage>
);

export const SHOTS: Record<number, React.FC<P>> = {
  // ===== Chapter 1 — hook + promise =====
  1: ({ dur }) => <Stage look={studioLook} dur={dur} cam={cam([0.3, 2.0, 4.6], [0.3, 1.9, 0], 38, [0.2, 2.0, 3.8], [0.3, 1.9, 0])}>
    <Studio />
    <group rotation={[0, useT() * 0.6, 0.3]} position={[0.9, 2.0, 0]}><Cucumber len={2.4} r={0.36} /></group>
    <Fan pos={[-1.7, 0, 0.6]} h={2.6} pose={{ mouth: "open", eyes: "wide", armR: "point", look: 0.7 }} />
  </Stage>,
  2: ({ dur }) => <Tanks dur={dur} />,
  3: ({ dur }) => <>
    <Stage look={studioLook} dur={dur} cam={near(0, 2.0, 7.0, 0, 1.6)}>
      <Studio /><Pedestal pos={[0, 0, 0]} /><Jar pos={[0, 0.9, 0]} scale={0.7} />
      <Worker pos={[-2.6, 0, 0.8]} pose={{ armR: "point", look: 0.7, mouth: "open" }} />
    </Stage>
    <Cards appear={S(dur) * 0.3} active={0} />
  </>,
  4: ({ dur }) => <>
    <Stage look={xrayLook} dur={dur} cam={near(0, 2.4, 8.4, 0, 2.2)}><Factory /><XSlice pos={[0, 2.2, 0]} scale={0.9} gas={1} hollow={(t) => ramp(t, 0.2, S(dur) * 0.8)} /></Stage>
    <Cards active={1} />
  </>,
  5: ({ dur }) => <>
    <Stage look={closeLook} dur={dur} cam={near(0, 2.0, 7.0, 0, 1.6)}><Factory /><PhMeter pos={[0, 0, 0]} value="4,6" ok={false} />
      <Cross pos={[2.2, 1.7, 0.4]} on={(t) => ramp(t, S(dur) * 0.55, S(dur) * 0.75)} s={0.5} /><Shield pos={[-2.2, 1.7, 0.4]} on={(t) => ramp(t, S(dur) * 0.3, S(dur) * 0.5)} s={0.8} /></Stage>
    <Cards active={2} />
  </>,
  6: ({ dur }) => <>
    <Tanks dur={dur} c={wide(-1, 5, 17, 0, 2.5)} />
    <Counter from={10000} to={40000} start={S(dur) * 0.35} end={S(dur) * 0.8} suffix=" L" lang="es" y={0.8} size={110} />
  </>,
  7: ({ dur }) => <>
    <Tanks dur={dur} c={near(2, 3, 10, 1, 2.4)} guide={false} />
    <Counter from={0} to={12} start={S(dur) * 0.2} end={S(dur) * 0.55} suffix=" meses" lang="es" y={0.8} size={110} />
  </>,
  8: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0.4, 2.2, 6.5, 0, 1.8)}><Factory /><Tank pos={[-3.2, 0, -3]} bubbles={0.4} /><Tank pos={[3.2, 0, -3]} bubbles={0.4} /><Worker pos={[0, 0, 0.6]} pose={{ armL: "hips", armR: "hips", look: 0.3, mouth: "flat" }} /></Stage>,
  9: ({ dur }) => <Stage look={xrayLook} dur={dur} cam={near(0, 2.4, 8.4, 0, 2.2)}><Factory /><XSlice pos={[0, 2.2, 0]} scale={0.9} acid={(t) => ramp(t, 0.3, S(dur))} /></Stage>,

  // ===== Chapter 2 — the science =====
  10: ({ dur }) => <Stage look={studioLook} dur={dur} cam={near(0, 1.8, 6.0, 0, 1.2)}><Studio /><Pedestal pos={[0, 0, 0]} /><Salt pos={[0, 0.9, 0]} s={1.1} /></Stage>,
  11: ({ dur }) => <>
    <Stage look={xrayLook} dur={dur} cam={near(0, 2.4, 8.4, 0, 2.2)}><Factory /><XSlice pos={[0, 2.2, 0]} scale={0.9} water /></Stage>
    <Counter from={5} to={8} start={S(dur) * 0.45} end={S(dur) * 0.75} suffix=" %" lang="es" y={0.8} size={110} label="sal" />
  </>,
  12: ({ dur }) => <Stage look={studioLook} dur={dur} cam={near(0, 1.9, 7.0, 0, 1.5)}>
    <Studio /><Pedestal pos={[0, 0, 0]} w={4.4} />
    <group position={[-1.2, 1.25, 0]}><Cucumber len={1.8} r={0.3} /></group>
    <Salt pos={[1.6, 0.9, 0]} s={0.7} />
    <Drops from={[-1.0, 1.3, 0.3]} to={[1.5, 1.4, 0.3]} n={12} />
  </Stage>,
  13: ({ dur }) => <Stage look={microLook} dur={dur} cam={near(0, 2, 7, 0, 2)}><Studio />
    <Swarm pos={[0, 2, 0]} kind="bad" n={12} w={6} h={2.6} fade={(t) => ramp(t, S(dur) * 0.35, S(dur) * 0.9)} /><Salt pos={[0, 0, 1]} s={0.8} /></Stage>,
  14: ({ dur }) => <Stage look={microLook} dur={dur} cam={near(0, 2, 7, 0, 2)}><Studio />
    <Swarm pos={[0, 2, 0]} kind="bad" n={10} w={6} h={2.6} fade={1} /><Swarm pos={[0, 2, 0]} kind="lactic" n={9} w={5} h={2.2} fade={(t) => 1 - ramp(t, S(dur) * 0.4, S(dur) * 0.8)} /></Stage>,
  15: ({ dur }) => <Stage look={studioLook} dur={dur} cam={near(0, 1.9, 7.0, 0, 1.4)}><Studio /><Pedestal pos={[0, 0, 0]} w={4.4} />
    <Yogurt pos={[-1.4, 0.9, 0]} /><Kraut pos={[1.4, 0.9, 0]} /><Swarm pos={[0, 2.4, 0.4]} kind="lactic" n={6} w={4} h={1} /></Stage>,
  16: ({ dur }) => <Stage look={microLook} dur={dur} cam={near(0, 1.8, 6.2, 0, 1.3)}><Studio /><Pedestal pos={[0, 0, 0]} w={3} />
    <Sugar pos={[0, 1.05, 0]} eaten={(t) => ramp(t, 0.3, S(dur) * 0.85)} /><Swarm pos={[0, 1.9, 0.3]} kind="lactic" n={5} w={2.5} h={0.8} /></Stage>,
  17: ({ dur }) => <Stage look={xrayLook} dur={dur} cam={near(0, 2.4, 8.4, 0, 2.2)}><Factory /><XSlice pos={[0, 2.2, 0]} scale={0.9} acid={(t) => ramp(t, 0.2, S(dur) * 0.9)} /></Stage>,
  18: ({ dur }) => <>
    <Stage look={closeLook} dur={dur} cam={near(0, 2.0, 7.0, 0, 1.6)}><Factory /><PhMeter pos={[0, 0, 0]} value="pH" /></Stage>
    <Counter from={6.5} to={3.5} decimals={1} start={S(dur) * 0.3} end={S(dur) * 0.85} lang="es" y={0.8} size={120} label="pH" accent="#7dff9a" />
  </>,
  19: ({ dur }) => <>
    <Stage look={microLook} dur={dur} cam={near(0, 2.0, 7.0, 0, 1.8)}><Studio />
      <Swarm pos={[-1.5, 2, 0]} kind="botulism" n={4} w={2} h={1.6} /><PhMeter pos={[2, 0, 0]} value="4,6" /></Stage>
    <Counter from={4.6} to={4.6} decimals={1} start={S(dur) * 0.6} end={S(dur) * 0.7} lang="es" y={0.8} size={120} label="pH" accent="#ff6a5a" />
  </>,
  20: ({ dur }) => <Stage look={closeLook} dur={dur} cam={near(0, 2.0, 7.0, 0, 1.6)}><Factory /><PhMeter pos={[0, 0, 0]} value="< 4,6" ok />
    <Shield pos={[-2.3, 1.7, 0.4]} on={(t) => ramp(t, 0.2, 0.8)} s={0.9} /><Cross pos={[2.3, 1.7, 0.4]} on={(t) => ramp(t, S(dur) * 0.6, S(dur) * 0.8)} s={0.5} /></Stage>,
  21: ({ dur }) => <Stage look={studioLook} dur={dur} cam={near(0, 1.9, 6.6, 0, 1.4)}><Studio /><Pedestal pos={[0, 0, 0]} w={4} />
    <Salt pos={[-1.2, 0.9, 0]} s={0.6} /><group position={[1.2, 1.3, 0]} rotation={[0, 0, 0.3]}><Cucumber len={1.6} r={0.28} pickled={1} /></group>
    <Card pos={[-1.2, 2.4, 0]} lines={["CaCl₂"]} w={1.5} h={0.6} bg="#173846" fg="#ffe6ad" /></Stage>,
  22: ({ dur }) => <>
    <Stage look={studioLook} dur={dur} cam={near(0, 1.9, 8.0, 0, 1.4)}><Studio /><Pedestal pos={[0, 0, 0]} w={6} />
      <Salt pos={[-2.2, 0.9, 0]} s={0.55} /><Arrow pos={[-1.1, 1.3, 0.3]} len={0.5} /><Swarm pos={[0, 1.4, 0]} kind="lactic" n={3} w={0.8} h={0.4} />
      <Arrow pos={[1.1, 1.3, 0.3]} len={0.5} /><Shield pos={[2.2, 1.4, 0.3]} on={(t) => ramp(t, S(dur) * 0.6, S(dur) * 0.8)} s={0.6} /></Stage>
    <Cards flips={[S(dur) * 0.85]} active={0} />
  </>,
  23: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0, 2.2, 7, 0, 1.6)}><Factory /><Worker pos={[-1, 0, 0.6]} pose={{ armR: "point", look: 0.6, mouth: "smile", eyes: "happy" }} /><Jar pos={[1.4, 0, 0.6]} scale={0.6} /></Stage>,
  24: ({ dur }) => CTA_SHOT(dur),
  25: ({ dur }) => <Stage look={warmLook} dur={dur} cam={near(0, 2.2, 7, 0, 1.6)}><Factory /><Worker pos={[-1, 0, 0.6]} pose={{ armL: "hips", look: 0.5, mouth: "flat" }} />
    <Jar pos={[1.4, 0, 0.6]} scale={0.6} /><Cross pos={[1.4, 1.2, 1.2]} on={(t) => ramp(t, S(dur) * 0.5, S(dur) * 0.7)} s={0.6} /></Stage>,

  // ===== Chapter 3 — history & failures =====
  26: ({ dur }) => <Stage look={desertLook} dur={dur} cam={wide(0, 2.6, 11, 0, 1.6)}><Mesopotamia />{[-2, 0, 2].map((x) => <ClayJar key={x} pos={[x, 0, 0]} />)}</Stage>,
  27: ({ dur }) => <>
    <Stage look={desertLook} dur={dur} cam={near(0.5, 1.8, 6, 0, 1.2)}><Mesopotamia /><ClayJar pos={[-0.8, 0, 0]} s={1.2} />
      <group position={[1.2, 0.5, 0.4]} rotation={[0, 0, 0.4]}><Cucumber len={1.2} r={0.22} pickled={1} /></group></Stage>
    <Counter from={0} to={4000} start={S(dur) * 0.4} end={S(dur) * 0.85} prefix="+" suffix=" años" lang="es" y={0.8} size={110} />
  </>,
  28: ({ dur }) => <Stage look={seaLook} dur={dur} cam={wide(-1, 3, 14, 0, 1.6)}><Sea /><Ship pos={[0, 0, -1]} scale={0.6} />
    {[-1.5, -0.5].map((x) => <Barrel key={x} pos={[x, 1.25, -1]} s={0.5} />)}</Stage>,
  29: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={wide(0, 3.4, 13, 0, 2.2)}><Factory /><Jar pos={[-4.2, 0, 1.5]} scale={0.5} /><Arrow pos={[-2.6, 1, 1.5]} len={1.0} /><Tank pos={[1.5, 0, -0.5]} bubbles={0.5} /></Stage>,
  30: ({ dur }) => <Stage look={xrayLook} dur={dur} cam={near(0, 2.4, 7.6, 0, 2.2)}><Factory /><XSlice pos={[0, 2.2, 0]} scale={0.9} hollow={1} gas={0.6} /></Stage>,
  31: ({ dur }) => <Stage look={xrayLook} dur={dur} cam={near(0, 2.4, 8.4, 0, 2.2)}><Factory /><XSlice pos={[0, 2.2, 0]} scale={0.9} gas={(t) => ramp(t, 0.2, S(dur) * 0.6)} hollow={(t) => ramp(t, S(dur) * 0.5, S(dur))} /></Stage>,
  32: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0.5, 2.6, 8.4, 0, 1.6)}><Factory /><Grader pos={[0, 0, 0]} coins={1} /></Stage>,
  33: ({ dur }) => <>
    <Tanks dur={dur} nitrogen bubbles={1} c={near(1, 3.2, 11, 0.5, 2.6)} guide={false} />
    <Cards flips={[-1, S(dur) * 0.8]} active={1} />
  </>,
  34: ({ dur }) => <Stage look={microLook} dur={dur} cam={near(0, 2.0, 6.4, 0, 1.6)}><Studio /><Pedestal pos={[0, 0, 0]} w={3} />
    <group position={[0, 1.3, 0]} rotation={[0, 0, (useT() / S(dur)) * -0.3]}><Cucumber len={2} r={0.3} pickled={1} /></group>
    {[-0.6, 0, 0.6].map((x, i) => <Enzyme key={i} pos={[x, 1.7, 0.4]} seed={i * 2} on={(t) => ramp(t, 0.2 + i * 0.3, 0.6 + i * 0.3)} />)}</Stage>,
  35: ({ dur }) => <Stage look={studioLook} dur={dur} cam={near(0, 1.9, 7.4, 0, 1.4)}><Studio /><Pedestal pos={[0, 0, 0]} w={5} />
    <Salt pos={[-1.7, 0.9, 0]} s={0.5} /><Card pos={[0, 1.4, 0]} lines={["CaCl₂"]} w={1.4} h={0.55} bg="#173846" fg="#ffe6ad" /><Thermo pos={[1.8, 1.9, 0]} level={0.4} /></Stage>,
  36: ({ dur }) => <Stage look={warmLook} dur={dur} cam={wide(0, 3, 12, 0, 1.8)}><Factory /><PhMeter pos={[-3, 0, 0.6]} value="4,6" /><Tunnel pos={[2, 0, -0.5]} labels={false} /></Stage>,
  37: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={wide(1, 3.2, 14, 0, 2.2)}><Factory /><Washer pos={[-3, 0, -1]} /><Tank pos={[3, 0, -1]} bubbles={0.4} />
    <Worker pos={[0, 0, 2]} pose={{ armL: "wave", armR: "point", mouth: "smile", eyes: "happy", look: 0.5 }} /></Stage>,

  // ===== Chapter 4 — the factory step by step =====
  38: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0, 2.3, 8, 0, 1.2)}><Factory /><StepSign n="1" pos={[-3.4, 2.4, 0]} size={0.9} />
    <Box size={[3.6, 0.8, 1.8]} pos={[0.3, 0.4, 0]} color="#a07848" rough={0.85} ink />
    {Array.from({ length: 9 }).map((_, i) => <group key={i} position={[-1 + (i % 5) * 0.6, 0.95 + Math.floor(i / 5) * 0.2, (i % 2) * 0.4 - 0.2]} rotation={[0, i, 0]}><Cucumber len={1.0} r={0.18} dirt /></group>)}</Stage>,
  39: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0.5, 2.6, 8.4, 0, 1.6)}><Factory /><Washer pos={[0, 0, 0]} /></Stage>,
  40: ({ dur }) => <>
    <Stage look={factoryLook} dur={dur} cam={near(0.5, 2.6, 8.4, 0, 1.6)}><Factory /><Grader pos={[0, 0, 0]} coins={0} /><StepSign n="2" pos={[-3.6, 2.4, 0]} size={0.9} /></Stage>
    <Counter from={2.5} to={5} decimals={1} start={S(dur) * 0.45} end={S(dur) * 0.85} suffix=" cm" lang="es" y={0.8} size={110} label="grosor" />
  </>,
  41: ({ dur }) => <Stage look={warmLook} dur={dur} cam={near(0.3, 2.4, 7.6, 0, 1.6)}><Factory /><Grader pos={[0.8, 0, 0]} coins={1} />
    <Worker pos={[-2.6, 0, 1.4]} pose={{ armR: "point", eyes: "half", mouth: "grin", look: 0.8 }} /></Stage>,
  42: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0.6, 3.0, 9.6, 0, 2.4)}><Factory /><Tank pos={[0, 0, 0]} bubbles={0.7} /><StepSign n="3" pos={[-3.2, 2.6, 0.6]} size={0.9} /></Stage>,
  43: ({ dur }) => <Tanks dur={dur} nitrogen bubbles={1} c={wide(-1, 4.4, 16, 0, 2.6)} guide={false} />,
  44: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0.3, 2.4, 8, 0, 1.4)}><Factory /><StepSign n="4" pos={[-3.4, 2.4, 0]} size={0.9} />
    <Box size={[3.2, 0.9, 1.6]} pos={[0.3, 0.45, 0]} color="#5a8fb8" rough={0.5} ink /><Box size={[3.0, 0.1, 1.4]} pos={[0.3, 0.92, 0]} color="#8fd0ff" rough={0.1} />
    <Drops from={[-0.8, 1.6, 0]} to={[1.6, 0.95, 0]} n={10} /></Stage>,
  45: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0.3, 2.6, 8.4, 0, 1.6)}><Factory /><Slicer pos={[0.4, 0, 0]} /><StepSign n="5" pos={[-3.4, 2.4, 0]} size={0.9} /></Stage>,
  46: ({ dur }) => <Stage look={warmLook} dur={dur} cam={near(0, 2.1, 7, 0, 1.6)}><Factory /><Pedestal pos={[0.4, 0, 0]} w={3.2} />
    <Jar pos={[0.0, 0.9, 0]} scale={0.6} fill={(useT() / S(dur)) * 0.85} lid={false} /><Bottle pos={[1.4, 0.9, 0]} s={0.7} /><StepSign n="6" pos={[-2.8, 2.2, 0]} size={0.8} /></Stage>,
  47: ({ dur }) => <Stage look={warmLook} dur={dur} cam={wide(0.5, 3, 12, 0.5, 1.8)}><Factory /><Tunnel pos={[1.5, 0, -0.5]} labels={false} /><Worker pos={[-3.6, 0, 1.6]} pose={{ armR: "point", look: 0.7, mouth: "open" }} /></Stage>,
  48: ({ dur }) => <>
    <Stage look={warmLook} dur={dur} cam={near(0.6, 2.4, 8, 0.6, 1.6)}><Factory /><Tunnel pos={[0.6, 0, 0]} labels={false} /></Stage>
    <Counter from={20} to={74} start={S(dur) * 0.35} end={S(dur) * 0.85} suffix=" °C" lang="es" y={0.8} size={120} accent="#ff8a40" />
  </>,
  49: ({ dur }) => <>
    <Stage look={warmLook} dur={dur} cam={near(-0.4, 2.2, 7.2, 0.6, 1.4)}><Factory /><Tunnel pos={[0.6, 0, 0]} labels={false} /></Stage>
    <Counter from={0} to={15} start={0.2} end={S(dur) * 0.8} suffix=" min" lang="es" y={0.8} size={120} />
  </>,
  50: ({ dur }) => <Stage look={microLook} dur={dur} cam={near(0, 2, 7, 0, 2)}><Studio />
    <Swarm pos={[-1.5, 2, 0]} kind="bad" n={6} w={2.4} h={1.6} fade={(t) => ramp(t, 0.3, S(dur) * 0.6)} />
    {[0.8, 1.6, 2.4].map((x, i) => <Enzyme key={i} pos={[x, 2 + (i - 1) * 0.5, 0]} seed={i} on={(t) => 1 - ramp(t, S(dur) * 0.4, S(dur) * 0.8)} />)}
    <Heat pos={[0, 0, 1]} s={0.8} /></Stage>,
  51: ({ dur }) => <Stage look={studioLook} dur={dur} cam={near(0, 1.9, 7.6, 0, 1.4)}><Studio /><Pedestal pos={[0, 0, 0]} w={5.6} />
    <Salt pos={[-1.9, 0.9, 0]} s={0.45} /><Bottle pos={[0, 0.9, 0]} s={0.6} /><Heat pos={[1.9, 0.9, 0]} s={0.6} />
    {[-1.9, 0, 1.9].map((x, i) => <Cross key={i} pos={[x, 1.5, 0.6]} on={(t) => ramp(t, S(dur) * (0.25 + i * 0.15), S(dur) * (0.35 + i * 0.15))} s={0.45} />)}</Stage>,
  52: ({ dur }) => <>
    <Stage look={warmLook} dur={dur} cam={near(0, 2.0, 7.4, 0, 1.6)}><Factory /><PhMeter pos={[-2.2, 0, 0]} value="< 4,6" /><Heat pos={[0, 0, 0.6]} s={0.9} />
      <Shield pos={[0, 2.6, 0.6]} on={(t) => ramp(t, S(dur) * 0.3, S(dur) * 0.5)} s={0.9} />
      {[1.6, 2.4, 3.2].map((x) => <Jar key={x} pos={[x, 0, 0]} scale={0.38} />)}</Stage>
    <Cards flips={[-1, -1, S(dur) * 0.5]} active={2} />
  </>,

  // ===== Chapter 5 — applications, future, CTA 2, close =====
  53: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0, 2.2, 6.8, 0, 1.7)}><Factory /><Fan pos={[0, 0, 0.6]} pose={{ armL: "hips", armR: "point", eyes: "wide", mouth: "o", look: 0.4 }} /></Stage>,
  54: ({ dur }) => <Stage look={kitchenLook} dur={dur} cam={near(0, 2.0, 7.4, 0, 1.6)}><Kitchen /><Fan pos={[-1.3, 0, 1.2]} pose={{ armR: "drink", eyes: "closed", mouth: "o", look: 0.4 }} />
    <Juice pos={[1.2, 1.12, 0]} s={1.2} /><Card pos={[1.2, 2.6, -0.4]} lines={["?"]} w={0.8} h={0.7} bg="#173846" fg="#ffe6ad" /></Stage>,
  55: ({ dur }) => <Stage look={xrayLook} dur={dur} cam={near(0, 2.4, 8, 0, 1.6)}><Factory /><LabTanks pos={[0, 0, 0]} />
    <Card pos={[-1.1, 3.0, 0]} lines={["CaCl₂"]} w={1.4} h={0.55} bg="#173846" fg="#ffe6ad" /><Card pos={[1.1, 3.0, 0]} lines={["NaCl"]} w={1.4} h={0.55} bg="#4a2430" fg="#ffe6ad" /></Stage>,
  56: ({ dur }) => <Stage look={kitchenLook} dur={dur} cam={near(0, 2.2, 7.6, 0, 1.6)}><Kitchen /><Fridge pos={[-1.6, 0, -1.5]} open={(t) => ramp(t, 0.3, 1.2)} /><Jar pos={[1.2, 1.12, 0]} scale={0.45} /></Stage>,
  57: ({ dur }) => <Stage look={warmLook} dur={dur} cam={near(0, 2.0, 6.6, 0, 1.4)}><Factory /><Pedestal pos={[0, 0, 0]} w={2.6} /><Jar pos={[0, 0.9, 0]} scale={0.65} glow={1} /></Stage>,
  58: ({ dur }) => CTA_SHOT(dur),
  59: ({ dur }) => <Stage look={kitchenLook} dur={dur} cam={near(0, 2.0, 7.4, 0, 1.6)}><Kitchen /><Fridge pos={[-1.8, 0, -1.4]} open={1} />
    <Fan pos={[0.3, 0, 1.2]} pose={{ armR: "drink", eyes: "happy", mouth: "grin", look: -0.3 }} /><Jar pos={[1.6, 1.12, 0]} scale={0.4} fill={0.15} lid={false} />
    <Card pos={[1.6, 2.4, -0.4]} lines={["@ ______"]} w={1.5} h={0.5} bg="#fff6dc" fg="#c0392b" /></Stage>,
  60: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0, 2.2, 7.4, 0, 1.7)}><Factory /><Worker pos={[-1, 0, 0.6]} pose={{ armR: "point", eyes: "happy", mouth: "smile", look: 0.4 }} /><Fan pos={[1.2, 0, 0.4]} pose={{ eyes: "happy", mouth: "smile" }} /></Stage>,
  61: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={near(0, 2.3, 7.8, 0, 1.7)}><Factory /><Worker pos={[-1, 0, 0.6]} pose={{ armR: "up", eyes: "happy", mouth: "grin" }} /><Fan pos={[1.2, 0, 0.4]} pose={{ armL: "up", eyes: "happy", mouth: "grin" }} /></Stage>,
  62: ({ dur }) => <Stage look={factoryLook} dur={dur} cam={cam([0, 2.3, 7.8], [0, 1.7, 0], 40, [0, 3.0, 11], [0, 2.0, 0])}><Factory /><Tank pos={[0, 0, -2.4]} bubbles={0.3} />
    <Worker pos={[-1, 0, 0.6]} pose={{ armR: "wave", eyes: "happy", mouth: "smile" }} /><Fan pos={[1.2, 0, 0.4]} pose={{ armL: "wave", eyes: "happy", mouth: "smile" }} /></Stage>,
};
