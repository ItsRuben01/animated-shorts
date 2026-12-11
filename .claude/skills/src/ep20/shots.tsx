// ep20 — shots, in the channel's current language (ep19): one bright cream street, thin ink on the world, the meme
// maker and friend, inside views on a wooden stand, build-up captions with red key words, cream diagram card,
// dark info pill with a moving number, "● name" tags, hook headline on frame 0.
// The narration is the user's own ElevenLabs take (Nebu, 59.1 s): 14 sentences = 14 shots.
// 8-piece map (adapted to the given script): 1 hook · 2 promise · 3–6 body 1 (legs, 90 rpm, keep the rhythm) ·
// 3 = open loop "¿Cuál es el secreto?" · 7–9 body 2 (lever → derailleur, big cog / small cog) ·
// 10 = open loop 2 (the motorbike) · 11–12 body 3 (gearbox in oil, dog collar + clutch) · 13–14 close (the loop).
import React from "react";
import { Sequence } from "remotion";
import { Stage } from "../engine/Stage";
import type { V3 } from "../engine/Stage";
import { Toon } from "../engine/Toon";
import type { Arm, Expression } from "../engine/draw";
import { CreamCard, Draw, InfoPill, REF, Tag, esInt, tween } from "../engine/ExplainerHud";
import { AssetGate } from "../ep19/assets";
import { Street } from "../ep19/sets";
import { friend, maker } from "./cast";
import { cam, closeLook, ease, macroLook, punchZoom, ramp, streetLook, whipPan } from "./world";
import { BIKE, Bike20, COLLAR_1, COLLAR_2, DERAILLEUR, GearboxCore, SHIFTER, Stand, WorkStand, bikeAt, ratio, useT, zCog } from "./mech";
import { SeriesSign20 } from "./sets";
import { Moto20, motoWorld } from "./moto";

export type Lang = "es";
type P = { dur: number };
type Pose = { face?: Expression; armL?: Arm; armR?: Arm; look?: number; talk?: boolean };

// ---------- where things stand in the street (ep19 street: road along x, near sidewalk from z ≈ 3.9, paving top y = 0.17) ----------
const PAVE = 0.17;
const LIFT = 0.12;
const BIKE_AT: V3 = [0, PAVE + LIFT, 4.7];
const w = (p: V3): V3 => [BIKE_AT[0] + p[0], BIKE_AT[1] + p[1], BIKE_AT[2] + p[2]];   // bike frame → world
const REAR = w([BIKE.rear[0], BIKE.rear[1], zCog(4)]);
const BB = w([BIKE.bb[0], BIKE.bb[1], zCog(4)]);
// the motorbike is parked at the kerb at an angle (front turned 20° toward the camera), leaning on its side stand
const MOTO_AT: V3 = [3.3, 0, 3.0];
const MOTO_ROT = -0.35;
const mw = (p: V3) => motoWorld(MOTO_AT, MOTO_ROT, p);
const MOTO_C = mw([0, 0.55, 0]);
const ENGINE = (): V3 => mw([0.06, 0.37, 0.12]);
const CYLINDER = mw([0.27, 0.62, 0.06]);
/** camera point beside a moto target: right side + a bit of front, `d` m away, `up` m higher */
const motoCam = (target: V3, d: number, up: number, front = 0.3): V3 => {
  const p = mw([front * d, 0, d]), o = mw([0, 0, 0]);
  return [target[0] + (p[0] - o[0]), target[1] + up, target[2] + (p[2] - o[2])];
};
const BOX_AT: V3 = [-2.4, PAVE, 4.6];
const BOX_S = 0.22;
const BOX_C: V3 = [BOX_AT[0], BOX_AT[1] + 0.97, BOX_AT[2]];
const MAKER_AT: V3 = [0.62, 0.16, 5.2];
const FRIEND_AT: V3 = [2.4, 0.16, 4.1];

const Maker: React.FC<{ pos?: V3; h?: number; pose?: Pose }> = ({ pos = MAKER_AT, h = 1.75, pose = {} }) => (
  <Toon spec={maker} pos={pos} h={h} seed={20} pose={{ armL: "down", armR: "down", talk: true, ...pose }} />
);
const Friend: React.FC<{ pos?: V3; h?: number; pose?: Pose }> = ({ pos = FRIEND_AT, h = 1.7, pose = {} }) => (
  <Toon spec={friend} pos={pos} h={h} seed={7} pose={{ armL: "down", armR: "down", talk: false, ...pose }} />
);

/** the bike on its repair stand; the drivetrain runs at 90 rpm in the cog given by activo(t) */
const BikeOnStand: React.FC<{ activo: (t: number) => number; rpm?: number; glow?: { cog?: N; chain?: N; der?: N; lever?: N; ring?: N }; lever?: N }> = ({ activo, rpm = 90, glow = {}, lever = 0 }) => {
  const t = useT();
  const v = (x: N | undefined) => (x === undefined ? 0 : typeof x === "function" ? x(t) : x);
  return <>
    <WorkStand pos={[BIKE_AT[0], PAVE, BIKE_AT[2]]} lift={LIFT} />
    <Bike20 pos={BIKE_AT} state={bikeAt(t, activo, rpm)} glowCog={v(glow.cog)} glowChain={v(glow.chain)} glowDerailleur={v(glow.der)} glowShifter={v(glow.lever)} glowRing={v(glow.ring)} lever={v(lever)} />
  </>;
};
type N = number | ((t: number) => number);
const pulse = (a: number, b: number) => (t: number) => Math.max(0, Math.min(1, (t - a) / 0.15)) * (1 - Math.max(0, Math.min(1, (t - b) / 0.3)));

/** the parked motorbike with its engine idling/revving: `rpm` = crank rad/s in the picture (slowed so it reads) */
const MotoOnRoad: React.FC<{ rpm?: number; cover?: N; see?: N; lamp?: number }> = ({ rpm = 14, cover = 1, see = 1, lamp = 0 }) => {
  const t = useT();
  const v = (x: N) => (typeof x === "function" ? x(t) : x);
  return <Moto20 pos={MOTO_AT} rotY={MOTO_ROT} engine={-t * rpm} cover={v(cover)} see={v(see)} lamp={lamp} />;
};

/** the gearbox on the wooden stand (inside view, like ep19's motor) */
const GearboxBench: React.FC<{ spin: (t: number) => number; shell?: N; oil?: N; active?: N; collar?: N; clutch?: N; showClutch?: boolean }> = ({ spin, shell = 1, oil = 0, active = 1, collar = COLLAR_1, clutch = 0, showClutch = false }) => {
  const t = useT();
  const v = (x: N) => (typeof x === "function" ? x(t) : x);
  return <>
    <Stand p={BOX_AT} w={1.0} />
    <group position={BOX_C} scale={BOX_S}>
      <GearboxCore spin={spin(t)} shell={v(shell)} oil={v(oil)} active={v(active)} collar={v(collar)} clutch={v(clutch)} showClutch={showClutch} />
    </group>
  </>;
};

// ---------- the cream card of shot 6: same 90 rpm, a different cog for the hill and for the flat ----------
const RhythmCard: React.FC<{ t: number }> = ({ t }) => {
  const crank = t * 9.42;                       // 90 rpm on both sides
  const panel = (x0: number, hill: boolean, teeth: number, wheelK: number) => {
    const slope = hill ? -14 : 0;
    const wa = t * 9.42 * wheelK * 57.3;
    return <g transform={`translate(${x0} 0)`}>
      <text x={190} y={60} textAnchor="middle" fontSize={30} fontWeight={800} fill={hill ? REF.red : REF.blue}>{hill ? "CUESTA" : "LLANO"}</text>
      <g transform={`rotate(${slope} 190 300)`}>
        <line x1={20} y1={330} x2={360} y2={330} stroke={REF.ink} strokeWidth={5} />
        {[110, 270].map((cx) => <g key={cx} transform={`translate(${cx} 280)`}>
          <circle r={48} fill="none" stroke={REF.ink} strokeWidth={6} />
          <g transform={`rotate(${wa})`}>{[0, 60, 120].map((a) => <line key={a} x1={-44 * Math.cos(a / 57.3)} y1={-44 * Math.sin(a / 57.3)} x2={44 * Math.cos(a / 57.3)} y2={44 * Math.sin(a / 57.3)} stroke={REF.ink} strokeWidth={2} />)}</g>
        </g>)}
        <path d="M110 280 L180 280 L230 210 L150 210 Z M180 280 L270 280" stroke={hill ? REF.red : REF.blue} strokeWidth={6} fill="none" />
        <g transform="translate(180 280)"><circle r={14} fill={REF.ink} /><line x1={0} y1={0} x2={28 * Math.cos(-crank)} y2={28 * Math.sin(-crank)} stroke={REF.ink} strokeWidth={6} /></g>
        <circle cx={110} cy={280} r={hill ? 22 : 9} fill="#ffd23f" stroke={REF.ink} strokeWidth={3} />
      </g>
      <text x={190} y={400} textAnchor="middle" fontSize={24} fontWeight={700} fill={REF.ink}>{`piñón ${teeth} · 90 rpm`}</text>
    </g>;
  };
  return <Draw zoom={1.05}>
    {panel(40, true, 32, 42 / 32)}
    <line x1={450} y1={40} x2={450} y2={400} stroke="#d8cfbd" strokeWidth={3} strokeDasharray="10 10" />
    {panel(470, false, 11, 42 / 11)}
  </Draw>;
};

const sec = (v: number) => `${v.toFixed(1).replace(".", ",")} s`;
const one = (v: number) => v.toFixed(1).replace(".", ",");
const fixed = (a: number) => () => a;

export const makeShots = (_lang: Lang): Record<number, React.FC<P>> => {
  const S = (dur: number) => dur / 30;
  return {
    // 1 HOOK — frame 0: macro of the cassette, the chain already racing; at 1.1 s it jumps to the next cog (yellow flash),
    // then the camera pulls back to the bike on its stand with the maker turning the pedal.
    1: ({ dur }) => {
      const jump = (t: number) => 4 - ease(ramp(t, 1.1, 1.45));
      return <Stage look={macroLook} dur={dur} focusTarget={REAR}
        cam={cam([REAR[0] + 0.19, REAR[1] + 0.09, REAR[2] + 0.3], [REAR[0], REAR[1] - 0.01, REAR[2]], 38, [REAR[0] + 0.5, REAR[1] + 0.22, REAR[2] + 0.85], [REAR[0] + 0.25, REAR[1] - 0.02, REAR[2]])}>
        <Street sign={false} />
        <BikeOnStand activo={jump} glow={{ cog: (t) => 0.5 + 0.5 * pulse(1.1, 1.6)(t), chain: pulse(1.1, 1.6) }} />
        <Maker pose={{ face: "smirk", armL: "hold", look: -0.6 }} />
      </Stage>;
    },

    // 2 PROMISE — the chain jumps two cogs in under a second (pill 0,0 → 0,4 s) … whip to the motorbike at the kerb,
    // its engine cover see-through: every gear spins in place, nothing slides.
    2: ({ dur }) => {
      const cut = Math.round(4.45 * 30);
      const jump = (t: number) => 5 - 2 * ease(ramp(t, 2.3, 2.7));
      return <>
        <Sequence from={0} durationInFrames={cut}>
          <Stage look={macroLook} dur={cut} focusTarget={REAR}
            cam={cam([REAR[0] + 0.32, REAR[1] + 0.16, REAR[2] + 0.62], [REAR[0] + 0.18, REAR[1] - 0.02, REAR[2]], 40, [REAR[0] + 0.16, REAR[1] + 0.1, REAR[2] + 0.4], [REAR[0] + 0.02, REAR[1] - 0.02, REAR[2]])}>
            <Street sign={false} />
            <BikeOnStand activo={jump} glow={{ cog: 1, der: pulse(2.3, 2.9), chain: pulse(2.3, 2.9) }} />
          </Stage>
          <InfoPill icon="clock" label="salto de piñón" value={tween(0, 0.4, 2.3, 2.75, sec)} appear={1.9} y={0.8} w={0.5} />
        </Sequence>
        <Sequence from={cut} durationInFrames={Math.max(1, dur - cut)}>
          <Stage look={closeLook} dur={Math.max(1, dur - cut)} focusTarget={ENGINE()}
            cam={whipPan(cam(motoCam(MOTO_C, 3.6, 0.9, 0.5), MOTO_C, 40, motoCam(ENGINE(), 0.95, 0.22, 0.15), ENGINE()), 0, 1, 0.5)}>
            <Street sign={false} />
            <MotoOnRoad rpm={10} cover={(t) => 1 - 0.85 * ease(ramp(t, 0.6, 1.6))} />
            <Friend pose={{ face: "smirk", armR: "point", look: 0.8 }} />
          </Stage>
          <Tag text="caja de cambios" x={0.5} y={0.4} appear={2.4} />
        </Sequence>
      </>;
    },

    // 3 OPEN LOOP — "¿Cuál es el secreto?": punch-in on the maker, puzzled, next to the bike
    3: ({ dur }) => <Stage look={streetLook} dur={dur} focusTarget={[MAKER_AT[0], 1.3, MAKER_AT[2]]}
      cam={punchZoom(cam([1.6, 1.45, 7.6], [0.45, 1.05, 5.0], 40, [1.45, 1.4, 7.3], [0.5, 1.15, 5.0]), 0.05, 0.2)}>
      <Street sign={false} />
      <BikeOnStand activo={fixed(4)} />
      <Maker pose={{ face: "skeptical", armL: "shrug", armR: "shrug", look: 0.4, talk: false }} />
    </Stage>,

    // 4 BODY 1 — "Está en tus piernas": the maker points at his own legs; the cranks keep turning beside him
    4: ({ dur }) => <>
      <Stage look={streetLook} dur={dur} focusTarget={[MAKER_AT[0], 0.7, MAKER_AT[2]]}
        cam={cam([1.5, 0.85, 7.0], [0.45, 0.7, 5.0], 40, [1.3, 0.8, 6.6], [0.45, 0.66, 5.0])}>
        <Street sign={false} />
        <BikeOnStand activo={fixed(4)} glow={{ ring: 0.4 }} />
        <Maker pose={{ face: "smirk", armR: "point", armL: "hips", look: -0.3 }} />
      </Stage>
      <Tag text="piernas" x={0.62} y={0.6} appear={0.35} />
    </>,

    // 5 BODY 1 — 90 rpm: close on the cranks, the pill counts up to 90
    5: ({ dur }) => <>
      <Stage look={closeLook} dur={dur} focusTarget={BB}
        cam={cam([BB[0] + 0.32, BB[1] + 0.2, BB[2] + 0.72], [BB[0], BB[1], BB[2]], 40, [BB[0] + 0.12, BB[1] + 0.26, BB[2] + 0.78], [BB[0] - 0.02, BB[1] + 0.02, BB[2]])}>
        <Street sign={false} />
        <BikeOnStand activo={fixed(4)} glow={{ ring: 0.7 }} />
      </Stage>
      <InfoPill icon="clock" label="pedaladas por minuto" value={tween(0, 90, 0.3, 1.6, esInt)} bar={(t) => 0.75 * ramp(t, 0.3, 1.6)} appear={0.2} y={0.8} w={0.56} />
    </>,

    // 6 BODY 1 — the gears exist to keep that rhythm: cream card, hill (big cog) vs flat (small cog), both at 90 rpm
    6: ({ dur }) => {
      const Card: React.FC = () => { const t = useT(); return <RhythmCard t={t} />; };
      return <>
        <Stage look={streetLook} dur={dur} focusTarget={w([0, 0.55, 0])}
          cam={cam([1.4, 1.75, 7.6], [0.0, 1.05, 4.7], 40, [0.7, 1.7, 7.4], [0.0, 1.0, 4.7])}>
          <Street sign={false} />
          <BikeOnStand activo={(t) => (t < S(dur) * 0.5 ? 1 : 1 + 6 * ease(ramp(t, S(dur) * 0.5, S(dur) * 0.62)))} glow={{ cog: 0.8 }} />
          <Maker pose={{ face: "happy", armL: "hold", look: -0.5 }} />
        </Stage>
        <CreamCard title="mismo ritmo, otra marcha" appear={0.3}><Card /></CreamCard>
      </>;
    },

    // 7 BODY 2 — the lever clicks (A) … whip down the cable to the derailleur, which pushes the chain sideways cog by cog (B)
    7: ({ dur }) => {
      const cut = Math.round(1.6 * 30);
      const sh = w(SHIFTER);
      const der0 = w(DERAILLEUR(2));
      const lever = (t: number) => ease(ramp(t, 0.45, 0.65)) * (1 - ease(ramp(t, 0.9, 1.2)));
      return <>
        <Sequence from={0} durationInFrames={cut}>
          <Stage look={macroLook} dur={cut} focusTarget={sh}
            cam={cam([sh[0] + 0.22, sh[1] + 0.12, sh[2] + 0.32], [sh[0] + 0.02, sh[1] - 0.03, sh[2]], 40, [sh[0] + 0.17, sh[1] + 0.1, sh[2] + 0.26], [sh[0] + 0.02, sh[1] - 0.03, sh[2]])}>
            <Street sign={false} />
            <BikeOnStand activo={fixed(2)} lever={lever} glow={{ lever: 1 }} />
          </Stage>
          <Tag text="maneta" x={0.42} y={0.42} appear={0.2} />
        </Sequence>
        <Sequence from={cut} durationInFrames={Math.max(1, dur - cut)}>
          <Stage look={macroLook} dur={Math.max(1, dur - cut)} focusTarget={der0}
            cam={whipPan(cam([der0[0] + 0.2, der0[1] + 0.05, der0[2] + 0.36], [der0[0] - 0.02, der0[1] + 0.03, der0[2]], 40, [der0[0] + 0.12, der0[1] + 0.09, der0[2] + 0.32], [der0[0] - 0.04, der0[1] + 0.04, der0[2]]), 0, -1, 0.45)}>
            <Street sign={false} />
            <BikeOnStand activo={(t) => 2 + 3 * ease(ramp(t, 0.5, 2.1))} glow={{ der: 1, cog: 0.6 }} />
          </Stage>
          <Tag text="desviador" x={0.36} y={0.62} appear={0.3} />
        </Sequence>
      </>;
    },

    // 8 BODY 2 — big cog at the back: the wheel turns only 1,3 times per pedal stroke → slower, but with more force
    8: ({ dur }) => <>
      <Stage look={macroLook} dur={dur} focusTarget={REAR}
        cam={cam([REAR[0] + 0.22, REAR[1] + 0.12, REAR[2] + 0.42], [REAR[0], REAR[1], REAR[2]], 40, [REAR[0] + 0.42, REAR[1] + 0.2, REAR[2] + 0.75], [REAR[0] + 0.12, REAR[1] - 0.02, REAR[2]])}>
        <Street sign={false} />
        <BikeOnStand activo={fixed(0)} glow={{ cog: 1 }} />
      </Stage>
      <InfoPill icon="clock" label="vueltas de rueda por pedalada" value={tween(0, ratio(0), 0.4, 1.6, one)} bar={(t) => (ratio(0) / 4) * ramp(t, 0.4, 1.6)} barColor={REF.blue} appear={0.3} y={0.8} w={0.62} />
    </>,

    // 9 BODY 2 — small cog: 3,8 turns per stroke → fast, but every stroke costs more
    9: ({ dur }) => <>
      <Stage look={macroLook} dur={dur} focusTarget={REAR}
        cam={cam([REAR[0] + 0.42, REAR[1] + 0.2, REAR[2] + 0.75], [REAR[0] + 0.12, REAR[1] - 0.02, REAR[2]], 40, [REAR[0] + 0.2, REAR[1] + 0.1, REAR[2] + 0.42], [REAR[0], REAR[1], REAR[2] + 0.02])}>
        <Street sign={false} />
        <BikeOnStand activo={fixed(8)} glow={{ cog: 1 }} />
      </Stage>
      <InfoPill icon="clock" label="vueltas de rueda por pedalada" value={tween(ratio(0), ratio(8), 0.4, 1.6, one)} bar={(t) => (ratio(0) + (ratio(8) - ratio(0)) * ramp(t, 0.4, 1.6)) / 4} barColor={REF.red} appear={0.2} y={0.8} w={0.62} />
    </>,

    // 10 OPEN LOOP 2 — on the motorbike the engine is the legs: the piston pumps behind the clear cover; rpm climbs to its sweet spot
    10: ({ dur }) => {
      const d = S(dur);
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={CYLINDER}
          cam={cam(motoCam(MOTO_C, 3.6, 0.9, 0.55), MOTO_C, 40, motoCam(CYLINDER, 0.9, 0.18, 0.25), CYLINDER)}>
          <Street sign={false} />
          <MotoOnRoad rpm={16} see={(t) => 1 - 0.62 * ease(ramp(t, 1.0, 2.0))} lamp={1} />
          <Friend pose={{ face: "happy", armR: "point", look: 0.8, talk: false }} />
        </Stage>
        <Tag text="pistón" x={0.5} y={0.4} appear={2.4} />
        <InfoPill icon="bolt" label="motor (rpm)" value={tween(900, 6000, 0.4, d * 0.65, esInt)} bar={(t) => 0.15 + 0.45 * ramp(t, 0.4, d * 0.65)} appear={0.25} y={0.8} w={0.5} />
      </>;
    },

    // 11 BODY 3 — the gearbox on the stand: the casing turns see-through, the 4 pairs are always meshed, oil rises
    11: ({ dur }) => <>
      <Stage look={closeLook} dur={dur} focusTarget={BOX_C}
        cam={cam([BOX_C[0] + 0.85, BOX_C[1] + 0.36, BOX_C[2] + 1.3], [BOX_C[0], BOX_C[1] - 0.02, BOX_C[2]], 40, [BOX_C[0] + 0.5, BOX_C[1] + 0.28, BOX_C[2] + 1.15], [BOX_C[0], BOX_C[1] - 0.04, BOX_C[2]])}>
        <Street sign={false} />
        <GearboxBench spin={(t) => -t * 5} shell={(t) => 1 - 0.88 * ease(ramp(t, 0.4, 1.5))} oil={(t) => 0.45 * ease(ramp(t, 2.6, 3.7))} />
        <Maker pos={[BOX_AT[0] + 1.0, 0.16, BOX_AT[2] + 0.55]} h={1.7} pose={{ face: "happy", armL: "point", look: -0.8 }} />
      </Stage>
      <Tag text="aceite" x={0.3} y={0.6} appear={2.9} />
      <InfoPill icon="cells" label="parejas engranadas" value={() => "4 de 4"} appear={3.9} y={0.8} w={0.5} />
    </>,

    // 12 BODY 3 — the dog collar slides to the next pair (it picks who works), then the clutch discs open: force 100 → 0 → 100 %
    12: ({ dur }) => {
      const shift = (t: number) => ease(ramp(t, 0.6, 2.2));
      const clutch = (t: number) => ease(ramp(t, 3.2, 3.55)) * (1 - ease(ramp(t, 4.4, 4.9)));
      let a = 0; const spin = (t: number) => { a = 0; const n = 40; for (let i = 0; i < n; i++) a += -5 * (1 - 0.85 * clutch(((i + 0.5) / n) * t)) * (t / n); return a; };
      const pct = (t: number) => `${Math.round(100 * (1 - clutch(t)))} %`;
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={[BOX_C[0] - 0.1, BOX_C[1], BOX_C[2]]}
          cam={cam([BOX_C[0] + 0.55, BOX_C[1] + 0.32, BOX_C[2] + 1.05], [BOX_C[0] - 0.08, BOX_C[1] - 0.03, BOX_C[2]], 40, [BOX_C[0] + 0.25, BOX_C[1] + 0.26, BOX_C[2] + 1.1], [BOX_C[0] - 0.22, BOX_C[1] - 0.02, BOX_C[2]])}>
          <Street sign={false} />
          <GearboxBench spin={spin} shell={0.12} oil={0.45} active={(t) => 1 + shift(t)} collar={(t) => COLLAR_1 + (COLLAR_2 - COLLAR_1) * shift(t)} clutch={clutch} showClutch />
        </Stage>
        <Tag text="selector" x={0.56} y={0.55} appear={0.5} />
        <Tag text="embrague" x={0.26} y={0.44} appear={3.15} />
        <InfoPill icon="bolt" label="fuerza a la rueda" value={pct} bar={(t) => 1 - clutch(t)} appear={2.9} y={0.8} w={0.5} />
      </>;
    },

    // 13 CLOSE — on the bike everything is in plain sight: the whole drivetrain lights up
    13: ({ dur }) => <Stage look={streetLook} dur={dur} focusTarget={w([0, 0.5, 0])}
      cam={cam([1.3, 1.35, 7.7], [0.0, 0.85, 4.7], 40, [0.6, 1.25, 7.3], [-0.05, 0.8, 4.7])}>
      <Street sign={false} />
      <BikeOnStand activo={fixed(4)} glow={{ cog: 1, chain: 1, der: 1, ring: 1, lever: 1 }} />
      <Maker pose={{ face: "proud", armR: "show", look: -0.5 }} />
    </Stage>,

    // 14 CLOSE — on the motorbike it all happens inside: the cover closes, the camera pulls back over both; series sign #20
    14: ({ dur }) => <Stage look={streetLook} dur={dur} focusTarget={MOTO_C}
      cam={cam(motoCam(ENGINE(), 0.95, 0.22, 0.15), ENGINE(), 40, [4.0, 1.65, 7.6], [3.15, 0.62, 3.55])}>
      <Street sign={false} />
      <MotoOnRoad rpm={10} cover={(t) => 0.15 + 0.85 * ease(ramp(t, 0.15, 1.0))} lamp={1} />
      <Friend pose={{ face: "smirk", armL: "hips", look: 0.5 }} />
      <SeriesSign20 pos={[1.95, 0.16, 4.75]} s={0.7} />
    </Stage>,
  };
};

export { AssetGate };
