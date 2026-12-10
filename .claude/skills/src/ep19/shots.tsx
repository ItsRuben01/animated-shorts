// ep19 — shots, in the visual language of the SabiooEsp reference (styles/sabiooesp.md), without cartoon characters:
// one bright street world (the inside views too: motor on a wooden stand, cutaway chassis on the road), the
// build-up captions with red key words, cream diagram cards, black blackboard panels, the dark info pill.
// 8-piece structure: 1 hook · 2 promise · 3–5 body 1 · 6 loop 1 · 7–8 body 2 · 9 loop 2 · 10–13 body 3 ·
// 14–16 CTA (15 = comment keyword, 16 = the loop back to frame 0).
import React from "react";
import { Stage } from "../engine/Stage";
import { Toon } from "../engine/Toon";
import type { Arm, Expression } from "../engine/draw";
import { maker } from "./cast";
import type { V3 } from "../engine/Stage";
import { CommentCTA, ctaFor, type CtaSpec } from "../engine/CommentCTA";
import { CBox } from "../engine/kit2";
import { CarGLB, Model } from "./assets";
import { Bicycle, GearTrain, GUN_TAIL } from "./mech";
import { CreamCard, DarkPanel, Draw, InfoPill, REF, Tag, esInt, tween } from "../engine/ExplainerHud";
import {
  Backpack, Board, BrakeDisc, BrakeWheel, CarBurst, Cell, CellRain, ChargePost, CutawayCar, DynamoBike, GearPair, FlowLine, LANE_Z, Motor, Pack,
  RedCar, RolyPoly, STOP_X, Stilts, Street, useT,
} from "./sets";
import { cam, closeLook, ease, punchZoom, ramp, streetLook } from "./world";
import esShots from "../../episodes/ep19_es/shots.json";

export type Lang = "es" | "en";
type P = { dur: number };

type Pose = { face?: Expression; armL?: Arm; armR?: Arm; look?: number; talk?: boolean };
/** the channel's 2D character, untouched (same spec as ep17, cast.ts) */
const Maker: React.FC<{ pos: V3; h?: number; pose?: Pose }> = ({ pos, h = 1.8, pose = {} }) => (
  <Toon spec={maker} pos={pos} h={h} seed={19} pose={{ armL: "down", armR: "down", talk: true, ...pose }} />
);
const SIDE: V3 = [3.3, 0.16, 4.4]; // the maker's spot on the near sidewalk in the hook / loop framing

const X0 = -1.2;
const brakeX = (T: number) => (t: number) => { const u = Math.min(1, t / T); return X0 + (STOP_X - X0) * (1 - (1 - u) * (1 - u)); };
// the hook camera (shot 1 start = shot 16 end: the loop)
const HOOK_CAM = { from: [2.4, 2.0, 7.8] as V3, look: [-0.2, 0.8, LANE_Z] as V3 };
const pct = (v: number) => `${Math.round(v)} %`;

/** shot 12: the parked car whose front wheel disc heats up as it brakes */
const HotCar: React.FC<{ x: number; d: number }> = ({ x, d }) => { const t = useT(); return <CarGLB pos={[x, 0, LANE_Z]} spin={-t * 10 * (1 - ease(ramp(t, 0.3, d * 0.8)))} heat={ease(ramp(t, 0.3, d * 0.85))} />; };

/** a wooden stand on the sidewalk for the inside views (as in the reference) */
const Stand: React.FC<{ p: V3; w?: number }> = ({ p, w = 2.4 }) => <>
  <CBox s={[w, 0.5, 1.4]} p={[p[0], p[1] + 0.25, p[2]]} c="#c29462" k="wood" />
  {[-1, 1].map((sd) => <CBox key={sd} s={[0.5, 0.3, 1.2]} p={[p[0] + sd * (w / 2 - 0.4), p[1] + 0.65, p[2]]} c="#b08250" k="wood" />)}
</>;
const MOTOR_P: V3 = [0.4, 1.95, 3.4];

// ---------- the diagrams on the cards (our own drawings, in the reference's card language) ----------
const PianoScale: React.FC<{ k: number }> = ({ k }) => {
  const a = (-6 + 14 * k) * Math.PI / 180; // left (battery) side goes down
  const L = 300, cx = 450, cy = 300;
  const lx = cx - L * Math.cos(a), ly = cy + L * Math.sin(a), rx = cx + L * Math.cos(a), ry = cy - L * Math.sin(a);
  return <Draw zoom={1.08}>
    <text x={450} y={110} textAnchor="middle" fontSize={72} fontWeight={800} fill={REF.red}>478 kg</text>
    <path d={`M${cx - 26} 400 L${cx} ${cy} L${cx + 26} 400 Z`} fill={REF.ink} />
    <line x1={lx} y1={ly} x2={rx} y2={ry} stroke={REF.ink} strokeWidth={6} />
    <circle cx={cx} cy={cy} r={9} fill="#f2c230" stroke={REF.ink} strokeWidth={3} />
    <rect x={lx - 80} y={ly - 6} width={160} height={12} fill="#f2c230" stroke={REF.ink} strokeWidth={3} />
    <rect x={rx - 80} y={ry - 6} width={160} height={12} fill="#f2c230" stroke={REF.ink} strokeWidth={3} />
    <g transform={`translate(${lx - 60} ${ly - 86})`}>
      <rect width={120} height={80} fill="#f2b630" stroke={REF.ink} strokeWidth={3} />
      {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={15 + (i % 6) * 18} cy={22 + Math.floor(i / 6) * 30} r={7} fill="#2f9fd8" stroke={REF.ink} strokeWidth={1.5} />)}
    </g>
    <text x={lx} y={ly - 100} textAnchor="middle" fontSize={22} fontWeight={700} fill={REF.ink}>BATERÍA</text>
    <g transform={`translate(${rx - 70} ${ry - 92})`}>
      <path d="M0 40 H90 C120 40 140 20 140 5 L140 0 H0 Z" transform="translate(0 30)" fill={REF.ink} />
      <rect x={0} y={60} width={60} height={10} fill="#f4f2ea" stroke={REF.ink} strokeWidth={2} />
      {[8, 120].map((x) => <rect key={x} x={x} y={70} width={8} height={22} fill={REF.ink} />)}
    </g>
    <text x={Math.min(rx, 760)} y={ry - 100} textAnchor="middle" fontSize={22} fontWeight={700} fill={REF.ink}>PIANO DE COLA</text>
  </Draw>;
};

const GlassCard: React.FC<{ k: number }> = ({ k }) => {
  const tip = Math.max(0, (k - 0.45) / 0.55);            // 0 → upright and full, 1 → tipped out
  const fill = k < 0.45 ? k / 0.45 : 1 - tip;
  const ang = -tip * 70;
  return <Draw>
    <text x={160} y={210} fontSize={24} fontWeight={700} fill={REF.ink}>ENERGÍA</text>
    <path d="M300 60 H360 V96" stroke={REF.ink} strokeWidth={16} fill="none" />
    {k < 0.45 ? <rect x={350} y={96} width={12} height={150} fill={REF.blue} /> : null}
    <g transform={`translate(380 330) rotate(${ang})`}>
      <path d="M-55 -130 L-42 0 H42 L55 -130" fill="none" stroke={REF.ink} strokeWidth={6} />
      <rect x={-48} y={-125 * fill} width={96} height={125 * fill} fill={REF.blue} opacity={0.9} />
    </g>
    {tip > 0.2 ? <path d={`M450 330 q 30 10 60 40 h ${120 * tip}`} stroke={REF.blue} strokeWidth={10} fill="none" opacity={tip} /> : null}
    {tip > 0.4 ? <text x={560} y={400} fontSize={22} fontWeight={800} fill={REF.red} opacity={tip}>CALOR</text> : null}
    {/* traffic light */}
    <rect x={720} y={170} width={50} height={130} rx={8} fill={REF.ink} />
    <circle cx={745} cy={198} r={15} fill={REF.red} /><circle cx={745} cy={236} r={15} fill="#3a3a40" /><circle cx={745} cy={274} r={15} fill="#3a3a40" />
    <rect x={741} y={300} width={8} height={80} fill={REF.ink} />
    <line x1={60} y1={380} x2={860} y2={380} stroke={REF.ink} strokeWidth={4} />
  </Draw>;
};

const ACPanel: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const wave = (x0: number, w: number, amp: number, ph: number) => Array.from({ length: 60 }).map((_, i) => `${i ? "L" : "M"}${x0 + (i / 59) * w} ${210 - amp * Math.sin((i / 59) * Math.PI * 6 + ph)}`).join(" ");
  return <Draw>
    <path d={wave(70, 280, 90, t * 6)} stroke={REF.blue} strokeWidth={6} fill="none" />
    <line x1={70} y1={210} x2={350} y2={210} stroke="#e8e6ea" strokeWidth={2} strokeDasharray="6 8" opacity={0.6} />
    <text x={210} y={350} textAnchor="middle" fontSize={22} fill={REF.blue}>VA Y VIENE</text>
    <g opacity={k}>
      <rect x={400} y={160} width={100} height={100} rx={8} fill="#f2c230" stroke={REF.ink} strokeWidth={4} />
      <path d="M425 185 V235 L470 210 Z M475 185 V235" fill={REF.ink} stroke={REF.ink} strokeWidth={6} />
      <path d={`M520 210 H630`} stroke={REF.green} strokeWidth={6} /><path d="M630 196 L654 210 L630 224 Z" fill={REF.green} />
      <text x={450} y={300} textAnchor="middle" fontSize={20} fill="#e8e6ea">CARGADOR</text>
    </g>
    <rect x={690} y={120} width={110} height={170} rx={8} fill="none" stroke="#e8e6ea" strokeWidth={5} />
    <rect x={725} y={106} width={40} height={14} fill="#e8e6ea" />
    <rect x={698} y={128 + 154 * (1 - (0.12 + 0.6 * k))} width={94} height={154 * (0.12 + 0.6 * k)} fill={k > 0.05 ? REF.green : REF.red} />
    <text x={745} y={330} textAnchor="middle" fontSize={20} fill="#e8e6ea">BATERÍA</text>
  </Draw>;
};

const RegenPanel: React.FC<{ t: number }> = ({ t }) => {
  const dash = -t * 60;
  const lvl = Math.min(1, 0.55 + t * 0.1);
  return <Draw>
    <g transform="translate(760 200)"><circle r={70} fill="none" stroke="#e8e6ea" strokeWidth={6} />
      <g transform={`rotate(${-t * 120})`}>{[0, 72, 144, 216, 288].map((a) => <line key={a} x1={0} y1={0} x2={60 * Math.cos(a * Math.PI / 180)} y2={60 * Math.sin(a * Math.PI / 180)} stroke="#e8e6ea" strokeWidth={6} />)}</g></g>
    <text x={760} y={320} textAnchor="middle" fontSize={20} fill="#e8e6ea">RUEDA</text>
    <path d="M670 200 H560" stroke={REF.green} strokeWidth={5} strokeDasharray="14 10" strokeDashoffset={dash} /><path d="M560 186 L536 200 L560 214 Z" fill={REF.green} />
    <g transform={`translate(450 200) rotate(${t * 200})`}>
      <circle r={62} fill="none" stroke="#ff8a3a" strokeWidth={6} strokeDasharray="18 12" />
      <path d="M-40 0 A40 40 0 0 1 40 0 Z" fill="#e0453a" /><path d="M-40 0 A40 40 0 0 0 40 0 Z" fill="#3a8ee0" />
    </g>
    <path d="M370 200 H260" stroke={REF.green} strokeWidth={5} strokeDasharray="14 10" strokeDashoffset={dash} /><path d="M260 186 L236 200 L260 214 Z" fill={REF.green} />
    <rect x={110} y={130} width={100} height={150} rx={8} fill="none" stroke="#e8e6ea" strokeWidth={5} />
    <rect x={142} y={116} width={36} height={14} fill="#e8e6ea" />
    <rect x={118} y={138 + 134 * (1 - lvl)} width={84} height={134 * lvl} fill={REF.green} />
    <text x={160} y={320} textAnchor="middle" fontSize={20} fill="#e8e6ea">BATERÍA</text>
    <text x={450} y={330} textAnchor="middle" fontSize={34} fontWeight={800} fill={REF.green}>recarga</text>
  </Draw>;
};

const FullPanel: React.FC = () => <Draw>
  <rect x={330} y={110} width={240} height={150} rx={14} fill="none" stroke={REF.green} strokeWidth={8} />
  <rect x={570} y={160} width={22} height={50} fill={REF.green} />
  <rect x={344} y={124} width={212} height={122} rx={6} fill={REF.green} />
  <text x={450} y={205} textAnchor="middle" fontSize={50} fontWeight={800} fill={REF.panel}>llena</text>
  {[[220, 150], [250, 230], [690, 140], [660, 240]].map(([x, y], i) => <path key={i} d={`M${x} ${y} l-10 22 h12 l-6 22 l18 -28 h-12 l8 -16 Z`} fill="#f2c230" opacity={0.85} />)}
  <text x={450} y={330} textAnchor="middle" fontSize={26} fontWeight={700} fill="#e8e6ea">NO CABE MÁS</text>
</Draw>;

export const makeShots = (lang: Lang): Record<number, React.FC<P>> => {
  const cta = ctaFor(esShots as Array<{ cta?: CtaSpec }>)!;
  const S = (dur: number) => dur / 30;
  const L = (es: string, en: string) => (lang === "es" ? es : en);
  return {
    // 1 HOOK — frame 0: the red car is already rolling and braking at the red light; the battery pill goes UP
    1: ({ dur }) => <>
      <Stage look={streetLook} dur={dur} focusTarget={[STOP_X, 0.9, LANE_Z]} cam={cam(HOOK_CAM.from, HOOK_CAM.look, 42, [3.2, 1.9, 6.4], [1.6, 0.8, LANE_Z])}>
        <Street />
        <RedCar x={brakeX(S(dur) * 0.9)} brake={1} />
        <Maker pos={SIDE} pose={{ face: "smirk", armR: "point", look: 0.6 }} />
      </Stage>
      <InfoPill label={L("batería", "battery")} value={tween(64, 67, 0.1, S(dur) * 0.9, pct)} bar={(t) => 0.64 + 0.03 * ramp(t, 0.1, S(dur) * 0.9)} appear={-1} y={0.8} />
    </>,

    // 2 PROMISE — the car bursts into pieces: a plank on four wheels is left, then one cell drops on it
    2: ({ dur }) => {
      const Drop: React.FC = () => { const t = useT(); const y = Math.max(0.62, 3.5 - 18 * Math.max(0, t - S(dur) * 0.6) ** 2); return t > S(dur) * 0.6 ? <Model name="cell" pos={[STOP_X + 0.4, y - 0.08, LANE_Z]} s={1.5} /> : null; };
      return <Stage look={streetLook} dur={dur} focusTarget={[STOP_X, 0.6, LANE_Z]} cam={cam([3.2, 1.9, 6.4], [1.6, 0.8, LANE_Z], 42, [3.0, 2.7, 7.0], [STOP_X, 0.6, LANE_Z])}>
        <Street />
        <CarBurst x={STOP_X} t0={0.3} />
        <Board pos={[STOP_X, 0, LANE_Z]} />
        <Drop />
        <Maker pos={[STOP_X - 1.0, 0.16, 4.2]} pose={{ face: "scream", armL: "up", armR: "up", talk: false }} />
      </Stage>;
    },

    // 3 BODY 1 — one cell can't even move a backpack; it takes 4,416 (they rain onto the plank)
    3: ({ dur }) => {
      const d = S(dur);
      const Shake: React.FC = () => { const t = useT(); const j = t < d * 0.4 ? Math.sin(t * 60) * 0.02 : 0; return <Model name="cell" pos={[STOP_X + 0.9 + j, 0.55, LANE_Z]} s={1.5} />; };
      const Rain: React.FC = () => { const t = useT(); return <CellRain base={[STOP_X - 0.6, 0.55, LANE_Z]} k={ramp(t, d * 0.45, d)} />; };
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={[STOP_X, 0.9, LANE_Z]} cam={cam([3.0, 2.7, 7.0], [STOP_X, 0.6, LANE_Z], 42, [3.0, 2.8, 7.4], [STOP_X, 1.1, LANE_Z])}>
          <Street sign={false} />
          <Board pos={[STOP_X, 0, LANE_Z]} />
          <Backpack pos={[STOP_X + 1.0, 0.55, LANE_Z]} s={1.1} />
          <Shake />
          <Rain />
        </Stage>
        <InfoPill icon="cells" label={L("pilas", "cells")} value={tween(1, 4416, d * 0.5, d * 0.92, esInt)} appear={0.2} y={0.8} w={0.44} />
      </>;
    },

    // 4 BODY 1 — together 478 kg: more than a grand piano (the 3D pack on the plank + the cream scale card)
    4: ({ dur }) => {
      const d = S(dur);
      const Card: React.FC = () => { const t = useT(); return <PianoScale k={ease(ramp(t, 0.5, d * 0.8))} />; };
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={[STOP_X, 1.0, LANE_Z]} cam={cam([3.0, 2.8, 7.4], [STOP_X, 1.1, LANE_Z], 42, [STOP_X + 2.2, 2.9, 5.6], [STOP_X - 0.2, 1.0, LANE_Z])}>
          <Street sign={false} />
          <Board pos={[STOP_X, 0, LANE_Z]} />
          <Pack pos={[STOP_X - 0.2, 0.55, LANE_Z]} size={[1.6, 0.8, 1.2]} />
        </Stage>
        <CreamCard title={L("más que un piano de cola", "more than a grand piano")} appear={0.2}><Card /></CreamCard>
      </>;
    },

    // 5 BODY 1 — on top it tips over in the first bend; so the cells go flat on the floor, like a roly-poly's weight
    5: ({ dur }) => {
      const d = S(dur), m = d * 0.46;
      const Tip: React.FC = () => {
        const t = useT();
        const roll = t < m ? -0.6 * ease(ramp(t, 0.2, m * 0.85)) : -0.6 * (1 - ease(ramp(t, m, m + 0.5)));
        const fl = ease(ramp(t, m, m + 0.7));
        const h = 1.6 * (1 - fl);
        return <group position={[0, 0, LANE_Z]}>
          <group rotation={[roll, 0, 0]}>
            <Board pos={[STOP_X, 0, 0]} />
            <Maker pos={[STOP_X - 1.1, 0.55, 0.2]} h={1.5} pose={{ face: t < m ? "scream" : "happy", armL: "up", armR: "hold", talk: false }} />
            {h > 0.05 ? <group position={[STOP_X, 0, 0]}><Stilts h={h} /></group> : null}
            <Pack pos={[STOP_X, 0.55 + h, 0]} size={[1.6 + 1.0 * fl, 0.8 - 0.62 * fl, 1.2 + 0.25 * fl]} />
          </group>
        </group>;
      };
      return <>
        <Stage look={streetLook} dur={dur} focusTarget={[STOP_X, 1.0, LANE_Z]} cam={cam([STOP_X - 3.6, 2.6, 6.6], [STOP_X + 0.4, 1.0, LANE_Z], 42, [STOP_X - 3.2, 2.4, 6.8], [STOP_X + 0.4, 0.9, LANE_Z])}>
          <Street sign={false} />
          <Tip />
          <RolyPoly pos={[STOP_X + 1.9, 0.16, 3.6]} s={0.75} rock={(t) => (t > m ? Math.sin((t - m) * 7) * 0.5 * Math.exp(-(t - m) * 1.6) : 0)} />
        </Stage>
        <Tag text={L("plataforma", "platform")} x={0.62} y={0.4} to={[0.52, 0.55]} appear={m + 0.7} />
      </>;
    },

    // 6 LOOP 1 — "and step four is the one nobody expects": punch into the empty rear axle of the plank
    6: ({ dur }) => <Stage look={closeLook} dur={dur} focusTarget={[STOP_X - 1.2, 0.5, LANE_Z + 0.9]} cam={punchZoom(cam([STOP_X - 0.6, 1.6, 5.6], [STOP_X - 1.2, 0.5, LANE_Z + 0.4], 42, [STOP_X - 0.7, 1.4, 5.0], [STOP_X - 1.2, 0.5, LANE_Z + 0.4]), 0.2, 0.18)}>
      <Street sign={false} />
      <Board pos={[STOP_X, 0, LANE_Z]} />
      <Pack pos={[STOP_X, 0.55, LANE_Z]} size={[2.6, 0.18, 1.45]} />
      <Maker pos={[STOP_X - 2.6, 0.16, LANE_Z + 0.7]} h={1.6} pose={{ face: "troll", armR: "point", look: 0.6 }} />
    </Stage>,

    // 7 BODY 2 — the motor: a magnet turning inside a ring of copper coils, on a wooden stand on the sidewalk
    7: ({ dur }) => <>
      <Stage look={closeLook} dur={dur} focusTarget={MOTOR_P} cam={punchZoom(cam([4.4, 2.8, 7.8], [0.2, 1.8, 2.6], 40, [3.8, 2.6, 7.4], [0.2, 1.85, 2.6]), 0.05, 0.1)}>
        <Street sign={false} />
        <Stand p={[0.4, 0.16, 3.4]} />
        <Motor pos={MOTOR_P} s={0.62} rot={(t) => t * 0.8} glow={0.15} />
      </Stage>
      <Tag text={L("bobina", "coil")} x={0.7} y={0.3} to={[0.6, 0.38]} appear={0.6} />
      <Tag text={L("imán", "magnet")} x={0.24} y={0.6} to={[0.4, 0.5]} appear={0.4} />
    </>,

    // 8 BODY 2 — the coils light up in turn like a stadium wave; the magnet chases them
    8: ({ dur }) => {
      const d = S(dur);
      const spd = (t: number) => 1.5 + 9 * ease(ramp(t, 0.3, d * 0.85));
      const ang = (t: number) => { let a = 0; const n = 24; for (let i = 0; i < n; i++) a += spd((t * i) / n) * (t / n); return a; };
      return <Stage look={closeLook} dur={dur} focusTarget={MOTOR_P} cam={cam([3.8, 2.6, 7.4], [0.2, 1.85, 2.6], 40, [0.2, 2.1, 7.0], [0.4, 1.95, 3.4])}>
        <Street sign={false} />
        <Stand p={[0.4, 0.16, 3.4]} />
        <Motor pos={MOTOR_P} s={0.62} rot={(t) => ang(t) - 0.5} phase={(t) => (ang(t) * 6) / (Math.PI * 2)} glow={1} />
      </Stage>;
    },

    // 9 BODY 2 — too fast for the wheel: a small pinion turns a big wheel, slower but stronger (+ the turns pill)
    9: ({ dur }) => {
      const d = S(dur);
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={[0.4, 2.0, 3.6]} cam={cam([0.2, 2.1, 7.0], [0.4, 1.95, 3.4], 40, [0.7, 2.3, 8.2], [0.6, 1.95, 3.4])}>
          <Street sign={false} />
          <Stand p={[0.4, 0.16, 3.4]} w={3.2} />
          <Motor pos={[1.3, 1.95, 3.0]} s={0.5} rot={(t) => t * 9} phase={(t) => t * 9 * 6 / (Math.PI * 2)} glow={0.8} />
          <GearTrain pos={[1.3 - 0.95 * 0.62, 1.95 - 0.95 * 0.62, 3.0 + 0.5]} s={0.62} rot={(t) => -t * 6} />
        </Stage>
        <InfoPill icon="clock" label={L("vueltas", "turns")} value={() => L("motor 9 · rueda 1", "motor 9 · wheel 1")} bar={(t) => 0.6 * ramp(t, 0.3, d * 0.8)} barColor="#3ab4f2" appear={0.3} y={0.8} w={0.56} />
      </>;
    },

    // 10 BODY 2 — at home the current goes back and forth; the on-board charger turns it one way (car plugged in + panel)
    10: ({ dur }) => {
      const d = S(dur);
      const Panel: React.FC = () => { const t = useT(); return <ACPanel t={t} k={ease(ramp(t, d * 0.4, d * 0.9))} />; };
      return <>
        <Stage look={streetLook} dur={dur} focusTarget={[STOP_X - 1.6, 0.9, LANE_Z]} cam={cam([STOP_X - 1.6, 2.2, 6.4], [STOP_X - 2.6, 0.5, LANE_Z + 1.2], 42, [STOP_X - 1.9, 2.1, 6.1], [STOP_X - 2.6, 0.5, LANE_Z + 1.2])}>
          <Street sign={false} />
          <RedCar x={STOP_X} charge />
          <ChargePost p={[STOP_X - 4.2, 0.16, 4.3]} to={[STOP_X + GUN_TAIL[0], GUN_TAIL[1], LANE_Z + GUN_TAIL[2]]} />
        </Stage>
        <DarkPanel title={L("el cargador la ordena", "the charger lines it up")} appear={0.3}><Panel /></DarkPanel>
      </>;
    },

    // 11 LOOP 2 — "now the weird part: braking": punch into the red light
    11: ({ dur }) => <Stage look={closeLook} dur={dur} focusTarget={[6.2, 3.6, 4.3]} cam={punchZoom(cam([2.6, 2.4, 9.0], [5.4, 2.6, 4.2], 40, [3.6, 2.9, 8.2], [6.2, 3.4, 4.3]), 0.15, 0.2)}>
      <Street sign={false} city />
      <RedCar x={(t) => STOP_X - 1.6 + 1.6 * ease(ramp(t, 0, S(dur) * 0.8))} brake={1} />
    </Stage>,

    // 12 BODY 3 — a normal car squeezes its discs: the energy goes out as heat (disc on the stand + cream card)
    12: ({ dur }) => {
      const d = S(dur);
      const Card: React.FC = () => { const t = useT(); return <GlassCard k={ease(ramp(t, 0.2, d * 0.9))} />; };
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={[STOP_X, 0.4, LANE_Z + 0.8]} cam={cam([STOP_X + 0.4, 0.75, LANE_Z + 3.1], [STOP_X - 0.05, 0.42, LANE_Z + 0.8], 40, [STOP_X + 0.25, 0.7, LANE_Z + 2.7], [STOP_X - 0.05, 0.42, LANE_Z + 0.8])}>
          <Street sign={false} city />
          <HotCar x={STOP_X - 1.59} d={d} />
        </Stage>
        <CreamCard title={L("en cada semáforo, a la calle", "at every red light, thrown away")} appear={0.25}><Card /></CreamCard>
      </>;
    },

    // 13 BODY 3 — lift off the pedal and the motor runs backwards: now the wheels turn the magnet (cutaway chassis)
    13: ({ dur }) => {
      const Panel: React.FC = () => { const t = useT(); return <RegenPanel t={t} />; };
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={[STOP_X - 1.0, 0.9, LANE_Z]} cam={cam([STOP_X + 0.4, 2.2, LANE_Z + 3.6], [STOP_X - 0.6, 0.8, LANE_Z], 40, [STOP_X + 0.1, 2.0, LANE_Z + 3.2], [STOP_X - 0.8, 0.8, LANE_Z])}>
          <Street sign={false} />
          <CutawayCar pos={[STOP_X, 0, LANE_Z]} spin={(t) => -t * 9} rot={(t) => t * 9} glow={0.25} regen />
          <FlowLine a={[STOP_X - 1.45, 0.33, LANE_Z + 1.25]} b={[STOP_X - 1.0, 0.95, LANE_Z + 0.75]} color="#5ad8ff" n={6} />
        </Stage>
        <DarkPanel title={L("al revés", "in reverse")} appear={0.3}><Panel /></DarkPanel>
      </>;
    },

    // 14 BODY 3 — the magnet sweeps past the coils, makes current, and it flows back into the pack: 59 % → 63 %
    14: ({ dur }) => {
      const d = S(dur);
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={[STOP_X - 0.4, 0.7, LANE_Z]} cam={cam([STOP_X + 0.1, 2.0, LANE_Z + 3.2], [STOP_X - 0.8, 0.8, LANE_Z], 40, [STOP_X + 0.8, 2.2, LANE_Z + 3.8], [STOP_X - 0.2, 0.7, LANE_Z])}>
          <Street sign={false} />
          <CutawayCar pos={[STOP_X, 0, LANE_Z]} spin={(t) => -t * 7} rot={(t) => t * 7} glow={1} flow={1} regen />
          <FlowLine a={[STOP_X - 0.6, 0.95, LANE_Z + 0.75]} b={[STOP_X + 0.6, 0.75, LANE_Z + 0.75]} color="#7dff9a" n={8} speed={0.9} />
        </Stage>
        <InfoPill label={L("batería", "battery")} value={tween(59, 63, 0.4, d * 0.9, pct)} bar={(t) => 0.59 + 0.04 * ramp(t, 0.4, d * 0.9)} appear={0.2} y={0.8} />
      </>;
    },

    // 15 BODY 3 — making it costs effort, like a bike dynamo: that's what brakes. 22 % recovered
    15: ({ dur }) => {
      const d = S(dur);
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={[0.5, 1.0, 3.2]} cam={cam([2.2, 1.9, 8.2], [0.5, 1.0, 3.2], 42, [1.8, 1.8, 7.6], [0.5, 1.0, 3.2])}>
          <Street sign={false} city />
          <Bicycle pos={[0.05, 0.16, 3.2]} s={1.05} spin={(t) => -t * (8 - 4 * ramp(t, d * 0.3, d * 0.7))} light={(t) => ramp(t, d * 0.25, d * 0.45)} />
          <Maker pos={[-0.55, 0.16, 3.6]} h={1.7} pose={{ face: "rage", armL: "hold", armR: "hold", talk: false }} />
        </Stage>
        <Tag text={L("dinamo", "dynamo")} x={0.3} y={0.4} to={[0.36, 0.5]} appear={0.3} />
        <InfoPill icon="leaf" label={L("recupera", "recovered")} value={tween(0, 22, 0.3, d * 0.85, pct)} bar={(t) => 0.22 * ramp(t, 0.3, d * 0.85)} appear={0.2} y={0.8} />
      </>;
    },

    // 16 CTA (close the loop) — careful: at 100 % it brakes less; it isn't broken, there's no room left
    16: ({ dur }) => {
      const d = S(dur);
      return <>
        <Stage look={streetLook} dur={dur} focusTarget={[STOP_X, 0.9, LANE_Z]} cam={cam([3.4, 2.4, 8.4], [1.4, 0.9, LANE_Z], 42, [4.0, 2.4, 8.0], [2.6, 0.9, LANE_Z])}>
          <Street city />
          <RedCar x={(t) => X0 + (STOP_X + 1.2 - X0) * (1 - (1 - Math.min(1, t / (d * 0.95))) ** 1.4)} brake={1} />
          <Maker pos={[STOP_X - 2.2, 0.16, 3.7]} pose={{ face: "skeptical", armL: "shrug", armR: "shrug" }} />
        </Stage>
        <DarkPanel title={L("batería al 100 %", "battery at 100 %")} appear={0.3}><FullPanel /></DarkPanel>
      </>;
    },

    // 17 CTA — comment keyword: the phone on the sidewalk types «FRENO», sends it, the reply lands
    17: ({ dur }) => <Stage look={streetLook} dur={dur} cam={cam([0.3, 2.6, 9.6], [0.3, 2.5, 4.2], 40, [0.3, 2.55, 9.2], [0.3, 2.5, 4.2])}>
      <Street sign={false} />
      <RedCar x={STOP_X - 1.0} />
      <CommentCTA keyword={cta.keyword} reply={cta.reply} channel={cta.channel} mode={cta.mode} lang={lang} position={[0.3, 2.15, 4.2]} />
      <Maker pos={[1.85, 0.16, 4.5]} h={1.7} pose={{ face: "happy", armL: "point", look: -0.8 }} />
    </Stage>,

    // 18 CTA (loop) — the pieces fly back together into the red car, ending on the exact framing of frame 0
    18: ({ dur }) => {
      const d = S(dur);
      const re = d * 0.55;
      const Car2: React.FC = () => <CarBurst x={X0} t0={0.05} reverse dur={Math.min(1.9, re)} />;
      return <Stage look={streetLook} dur={dur} focusTarget={[X0, 0.9, LANE_Z]} cam={cam([3.6, 2.4, 8.2], [0.6, 0.9, LANE_Z], 42, HOOK_CAM.from, HOOK_CAM.look)}>
        <Street />
        <Car2 />
        <Maker pos={SIDE} pose={{ face: "smirk", armR: "point", look: 0.6 }} />
      </Stage>;
    },
  };
};
