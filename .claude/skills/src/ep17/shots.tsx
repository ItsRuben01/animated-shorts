// ep17 — shots. 8-piece retention structure (styles/retention-rules.md):
// 1–2 hook · 3 promise · 4 + 6 body 1 (lines 4–5 merged in shot 4: max 16 shots) · 7 loop 1 · 8–10 body 2 · 11 loop 2 · 12–14 body 3 · 15–17 CTA (16 = comment keyword)
// One world: the maker workshop with a giant micro servo on the bench. Tracker: three "?" cards
// (gears · potentiometer · circuit) that flip to ✓, and the horn that always comes back to its angle.
import React from "react";
import { Toon } from "../engine/Toon";
import { Stage } from "../engine/Stage";
import type { V3 } from "../engine/Stage";
import type { Arm, Expression, Prop } from "../engine/draw";
import { Counter, ProgressCards, type CardIcon } from "../engine/Hud";
import { CommentCTA, ctaFor, type CtaSpec } from "../engine/CommentCTA";
import { CBox } from "../engine/kit2";
import { maker, friend } from "./cast";
import {
  BENCH_Y, Controller, HORN_LEN, DCMotor, MilkCarton, Radio, RCPlane, RobotArm, Scope, SeriesSign, Servo, TechStage, Workshop, hornTip, shaftPos, useT,
} from "./sets";
import { benchLook, cam, closeLook, ease, push, punchZoom, ramp, techLook, whipPan } from "./world";
import esShots from "../../episodes/ep17_es/shots.json";
import enShots from "../../episodes/ep17_en/shots.json";
import esTiming from "../../episodes/ep17_es/timing.json";
import enTiming from "../../episodes/ep17_en/timing.json";

export type Lang = "es" | "en";
type P = { dur: number };
type Pose = { face?: Expression; armL?: Arm; armR?: Arm; look?: number; talk?: boolean; prop?: Prop };

const Maker: React.FC<{ pos: V3; h?: number; pose?: Pose; seed?: number }> = ({ pos, h = 2.4, pose = {}, seed = 17 }) => (
  <Toon spec={maker} pos={pos} h={h} seed={seed} pose={{ armL: "down", armR: "down", talk: true, ...pose }} />
);
const Friend: React.FC<{ pos: V3; h?: number; pose?: Pose; seed?: number }> = ({ pos, h = 2.35, pose = {}, seed = 9 }) => (
  <Toon spec={friend} pos={pos} h={h} seed={seed} pose={{ armL: "down", armR: "down", ...pose }} />
);

// hand of an armR "point" pose relative to the character's feet (fractions of h), calibrated on the stills
export const HAND = { dx: 0.36, dy: 0.5 };
/** the maker stands ON the bench (tiny next to the giant servo); his pointing hand rests on the horn, sliding along it
 *  so his feet never leave the bench while the horn turns */
const Pusher: React.FC<{ servo: V3; angle: (t: number) => number; h?: number; face?: Expression }> = ({ servo, angle, h = 2.2, face = "rage" }) => {
  const t = useT();
  const a = (angle(t) * Math.PI) / 180;
  const sh = shaftPos(servo);
  const handY = BENCH_Y + HAND.dy * h;
  const d = Math.min(HORN_LEN * 0.95, Math.max(0.5, (handY - sh[1]) / Math.max(0.2, Math.sin(a))));
  const hx = sh[0] + Math.cos(a) * d;
  return <Maker pos={[hx - HAND.dx * h, BENCH_Y, sh[2] + 0.05]} h={h} pose={{ face, armR: "point", talk: false }} />;
};
/** standing on the bench top */
const onBench = (x: number, z = 1.1): V3 => [x, BENCH_Y, z];

// the servo on the bench (body centre)
const SV: V3 = [0.3, BENCH_Y + 0.61, -0.3];
const HOME = 160;
const LABELS = { es: ["ENGRANAJES", "POTENCIÓ-\nMETRO", "CIRCUITO"], en: ["GEARS", "POTENTIO-\nMETER", "CIRCUIT"] };
const CARDS = { y: 0.215, w: 0.86, labels: LABELS.es, icons: ["gears", "dial", "chip"] as CardIcon[] };
/** time (s, local to shot 4) where the gears line starts: "Los engranajes…" / "The gears…" */
const gearsAt = (lang: Lang) => {
  const sh = (lang === "es" ? esTiming : enTiming).shots.find((x) => x.id === 4)!;
  const w = sh.words.find((x) => /^(los|the)$/i.test(String((x as { w?: string }).w ?? "").replace(/[^\p{L}]/gu, "")) && x.start - sh.start > 1.5);
  return w ? w.start - sh.start : 2.83;
};
const jitter = (t: number) => Math.sin(t * 47) * 1.2 + Math.sin(t * 31) * 0.8;

export const makeShots = (lang: Lang): Record<number, React.FC<P>> => {
  const cta = ctaFor((lang === "es" ? esShots : enShots) as Array<{ cta?: CtaSpec }>)!;
  const CARDS_L = { ...CARDS, labels: LABELS[lang] };
  const S = (dur: number) => dur / 30;
  const tipNow = (a: number) => hornTip(SV, a);
  return {
    // 1 HOOK — frame 0: the maker is already pushing the horn; it fights back (red strain ring), angle 160° → 132°
    1: ({ dur }) => {
      const ang = (t: number) => HOME - 28 * ease(ramp(t, 0, S(dur) * 0.75)) + jitter(t) * ramp(t, 0.2, 0.6);
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={tipNow(145)} cam={punchZoom(cam([-0.6, 2.4, 6.4], [-0.1, 1.9, 0.8], 42, [-0.5, 2.3, 5.6], [-0.1, 1.9, 0.8]), S(dur) * 0.55, 0.1)}>
          <Workshop />
          <Servo pos={SV} angle={ang} strain={(t) => 0.6 + 0.4 * ramp(t, 0.3, 1.2)} />
          <Pusher servo={SV} angle={ang} />
        </Stage>
        <Counter from={HOME} to={HOME - 28} start={0} end={S(dur) * 0.75} appear={0} suffix="°" lang={lang} y={0.74} size={130} accent="#ff5a4a" />
      </>;
    },

    // 2 HOOK — he lets go: the horn snaps back to exactly 160° (overshoot + settle)
    2: ({ dur }) => {
      const ang = (t: number) => { const u = Math.max(0, t - 0.35); return t < 0.35 ? HOME - 28 : HOME - 28 * Math.exp(-u * 5.5) * Math.cos(u * 11); };
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={shaftPos(SV)} cam={cam([-0.5, 2.5, 6.2], [-0.3, 1.9, 0.8], 42, [-0.4, 2.45, 5.6], [-0.3, 1.9, 0.8])}>
          <Workshop />
          <Servo pos={SV} angle={ang} />
          <Maker pos={onBench(-1.25)} h={2.2} pose={{ face: "lol", armR: "up", armL: "shrug", talk: false }} />
        </Stage>
        <Counter from={HOME - 28} to={HOME} start={0.35} end={1.0} appear={0} suffix="°" lang={lang} y={0.74} size={130} accent="#7dff9a" />
      </>;
    },

    // 3 PROMISE — a normal motor just spins; this one knows where it points. Three "?" cards
    3: ({ dur }) => <>
      <Stage look={benchLook} dur={dur} focusTarget={[0, 1.8, 0.4]} cam={whipPan(cam([0, 2.5, 6.3], [0, 1.6, 0], 44, [0, 2.45, 5.8], [0, 1.6, 0]), 0, 1, 0.4)}>
        <Workshop />
        <DCMotor pos={[-1.0, BENCH_Y + 0.45, 0.3]} s={0.8} spin={(t) => t * 18} />
        <Servo pos={[1.05, BENCH_Y + 0.61 * 0.75, -0.3]} s={0.75} angle={(t) => 90 + 3 * Math.sin(t * 2)} cable={false} />
        <Maker pos={onBench(-0.2, 1.2)} h={1.7} pose={{ face: "skeptical", armR: "point", look: 0.7 }} />
      </Stage>
      <ProgressCards total={3} appear={0.4} y={CARDS.y} w={CARDS.w} labels={CARDS_L.labels} icons={CARDS.icons} />
    </>,

    // 4 BODY 1 — (voice lines 4+5 in one continuous shot) inside: the case goes see-through and the tiny motor races;
    // then, on "the gears", a punch-in and the gear train slides apart (exploded view): a bike's low gear
    4: ({ dur }) => {
      const G = gearsAt(lang); // "Los engranajes…" / "The gears…" starts here (s)
      return <>
        <Stage look={techLook} dur={dur} focusTarget={[0.0, 1.3, 1.4]} cam={punchZoom(cam([1.2, 2.4, 6.2], [-0.2, 1.0, 0], 40, [0.9, 3.0, 5.4], [0.2, 1.5, 1.6]), G, 0.12)}>
          <TechStage />
          <Servo pos={[0, 1.0, 0]} angle={(t) => 90 + Math.max(0, t - G) * 12} xray={(t) => ease(ramp(t, 0.1, 0.9))} explode={(t) => 0.75 * ease(ramp(t, G, G + (S(dur) - G) * 0.6))} spin={(t) => t * 60} cable={false} />
        </Stage>
        <ProgressCards total={3} active={0} y={CARDS.y} w={CARDS.w} labels={CARDS_L.labels} icons={CARDS.icons} />
      </>;
    },

    // 6 BODY 1 — a 9 g servo lifts a 1 L milk carton off the floor; card 1 ✓
    6: ({ dur }) => {
      const P0: V3 = [2.5, BENCH_Y + 1.2 + 0.61, -0.3];
      const ang = (t: number) => -75 + 60 * ease(ramp(t, 0.3, S(dur) * 0.8));
      const Lift: React.FC = () => {
        const t = useT();
        const tip = hornTip(P0, ang(t));
        const y = Math.max(0, tip[1] - 0.35 - 1.2);
        return <>
          <mesh position={[tip[0], (tip[1] + y + 1.15) / 2, tip[2]]}><cylinderGeometry args={[0.012, 0.012, Math.max(0.05, tip[1] - y - 1.15), 6]} /><meshStandardMaterial color="#f4efe2" /></mesh>
          <MilkCarton pos={[tip[0], y, tip[2]]} s={0.7} swing={y > 0.02 ? Math.sin(t * 5) * 0.05 : 0} />
        </>;
      };
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={[3.6, 1.5, 1.2]} cam={cam([1.0, 2.6, 7.4], [3.4, 1.6, 0.8], 42, [1.3, 2.5, 6.8], [3.4, 1.7, 0.8])}>
          <Workshop />
          <CBox s={[2.6, 1.2, 1.8]} p={[2.4, BENCH_Y + 0.6, -0.3]} c="#b88a58" k="wood" />
          <Servo pos={P0} angle={ang} cable={false} strain={(t) => 0.3 * ramp(t, 0.3, 0.8)} />
          <Lift />
        </Stage>
        <ProgressCards total={3} flips={[S(dur) - 0.5]} active={0} y={CARDS.y} w={CARDS.w} labels={CARDS_L.labels} icons={CARDS.icons} />
        <Counter from={0} to={1000} start={0.3} end={S(dur) * 0.8} suffix=" g" lang={lang} y={0.74} size={120} />
      </>;
    },

    // 7 LOOP 1 — "but that's not the smartest part": punch into the servo, the maker grins
    7: ({ dur }) => <Stage look={closeLook} dur={dur} focusTarget={shaftPos(SV)} cam={punchZoom(cam([-0.7, 2.4, 5.2], [-0.7, 2.0, 0.8], 42, [-0.7, 2.35, 4.6], [-0.7, 2.0, 0.8]), 0.25, 0.18)}>
      <Workshop />
      <Servo pos={SV} angle={HOME} />
      <Maker pos={onBench(-1.0)} h={2.2} pose={{ face: "troll", armR: "point", look: 0.6 }} />
    </Stage>,

    // 8 BODY 2 — the shaft turns a potentiometer, like a radio's volume knob: the servo knows its angle; card 2 ✓
    8: ({ dur }) => {
      const ang = (t: number) => 30 + 120 * ease(ramp(t, 0.4, S(dur) * 0.8));
      return <>
        <Stage look={techLook} dur={dur} focusTarget={[0.3, 1.0, 1.0]} cam={cam([0.6, 2.4, 7.0], [0.2, 1.1, 0], 42, [0.4, 2.2, 6.2], [0.2, 1.1, 0])}>
          <TechStage />
          <Servo pos={[0, 1.6, 0]} s={0.9} angle={ang} xray={1} potGlow={(t) => ramp(t, 0.2, 0.8)} cable={false} />
          <Radio pos={[0.2, 0, 1.4]} s={0.8} knob={(t) => -(ang(t) - 30) * Math.PI / 180 * 2} />
        </Stage>
        <ProgressCards total={3} flips={[-1, S(dur) - 0.5]} active={1} y={CARDS.y} w={CARDS.w} labels={CARDS_L.labels} icons={CARDS.icons} />
        <Counter from={30} to={150} start={0.4} end={S(dur) * 0.8} suffix="°" lang={lang} y={0.74} size={120} />
      </>;
    },

    // 9 BODY 2 — the order arrives through the cable: an electric pulse, 50 times a second
    9: ({ dur }) => <>
      <Stage look={benchLook} dur={dur} focusTarget={[-1.6, 1.2, 0]} cam={cam([-2.4, 2.8, 6.2], [-1.4, 1.3, -0.2], 42, [-1.4, 2.6, 5.6], [-1.0, 1.4, -0.2])}>
        <Workshop />
        <Servo pos={SV} angle={90} pulses={(t) => ramp(t, 0.2, 0.5)} cableTo={[-3.4, -0.5, -0.2]} />
        <Controller pos={[-3.1, BENCH_Y + 0.02, -0.5]} blink={1} />
      </Stage>
      <Counter from={0} to={50} start={0.6} end={S(dur) * 0.75} suffix=" /s" lang={lang} y={0.74} size={130} />
    </>,

    // 10 BODY 2 — short pulse: one side · long: the other · medium: the centre (scope shows the pulse width)
    10: ({ dur }) => {
      const d = S(dur);
      const w = (t: number) => t < d * 0.33 ? 0 : t < d * 0.66 ? 1 : 0.5;
      const ang = (t: number) => {
        const target = (x: number) => (x < d * 0.33 ? 0 : x < d * 0.66 ? 180 : 90);
        const seg = t < d * 0.33 ? 0 : t < d * 0.66 ? d * 0.33 : d * 0.66;
        const prev = seg === 0 ? 90 : target(seg - 0.01);
        return prev + (target(t) - prev) * ease(ramp(t, seg, seg + 0.35));
      };
      return <Stage look={benchLook} dur={dur} focusTarget={shaftPos(SV)} cam={cam([0.5, 3.0, 7.0], [0.4, 2.3, -0.6], 44, [0.4, 2.9, 6.5], [0.4, 2.3, -0.6])}>
        <Workshop />
        <CBox s={[2.2, 2.2, 1.0]} p={[0.4, 1.1, -2.4]} c="#6b7a8a" />
        <Scope pos={[0.4, 2.2, -2.4]} s={0.9} width={w} />
        <Servo pos={SV} angle={ang} pulses={1} pulseW={w} cableTo={[-3.4, -0.5, -0.2]} />
        <Controller pos={[-3.1, BENCH_Y + 0.02, -0.5]} blink={1} />
      </Stage>;
    },

    // 11 LOOP 2 — "and here comes the trick": the maker leans in
    11: ({ dur }) => <Stage look={closeLook} dur={dur} focusTarget={[-0.9, 2.6, 1.4]} cam={punchZoom(cam([-0.6, 2.4, 5.0], [-0.7, 2.2, 1.2], 42, [-0.6, 2.35, 4.1], [-0.7, 2.25, 1.2]), 0.2, 0.16)}>
      <Workshop />
      <Servo pos={SV} angle={HOME} />
      <Maker pos={onBench(-0.9, 1.4)} h={2.2} pose={{ face: "troll", armR: "point", look: 0.3 }} />
    </Stage>,

    // 12 BODY 3 — the circuit compares where it should be (orange ghost) with where it is, and turns until they match
    12: ({ dur }) => <>
      <Stage look={techLook} dur={dur} focusTarget={[0.5, 1.0, 1.4]} cam={cam([0.8, 2.0, 6.6], [0.3, 1.0, 0.4], 42, [0.6, 1.9, 5.8], [0.3, 1.0, 0.4])}>
        <TechStage />
        <Servo pos={[0, 1.0, 0]} angle={(t) => 150 - 90 * ease(ramp(t, 0.8, S(dur) * 0.85))} xray={0.85} pcbGlow={(t) => 0.5 + 0.5 * ramp(t, 0.1, 0.5)} ghost={60} spin={(t) => (t > 0.8 && t < S(dur) * 0.85 ? t * 40 : 0)} cable={false} />
      </Stage>
      <ProgressCards total={3} flips={[-1, -1]} active={2} y={CARDS.y} w={CARDS.w} labels={CARDS_L.labels} icons={CARDS.icons} />
      <Counter from={150} to={60} start={0.8} end={S(dur) * 0.85} suffix="°" lang={lang} y={0.74} size={120} />
    </>,

    // 13 BODY 3 — push it: the difference comes back (ghost stays home) and the motor pushes against you; card 3 ✓
    13: ({ dur }) => {
      const ang = (t: number) => HOME - 30 * ease(ramp(t, 0, S(dur) * 0.6)) + jitter(t) * ramp(t, 0.3, 0.8);
      return <>
        <Stage look={closeLook} dur={dur} focusTarget={tipNow(145)} cam={cam([0.4, 2.5, 6.4], [0.0, 1.9, 0.8], 42, [0.2, 2.4, 5.8], [0.0, 1.9, 0.8])}>
          <Workshop />
          <Servo pos={SV} angle={ang} ghost={HOME} strain={(t) => ramp(t, 0.4, 1.4)} />
          <Pusher servo={SV} angle={ang} face="scream" />
        </Stage>
        <ProgressCards total={3} flips={[-1, -1, S(dur) - 0.5]} active={2} y={CARDS.y} w={CARDS.w} labels={CARDS_L.labels} icons={CARDS.icons} />
      </>;
    },

    // 14 BODY 3 — that's how robot arms and RC planes move: a servo robot arm on the bench, an RC plane overhead
    14: ({ dur }) => <Stage look={benchLook} dur={dur} focusTarget={[0.4, 2.2, 0]} cam={whipPan(cam([0.8, 3.6, 8.8], [0.4, 2.6, 0], 44, [0.6, 3.4, 8.0], [0.4, 2.6, 0]), 0, -1, 0.45)}>
      <Workshop />
      <RobotArm pos={[-1.2, BENCH_Y, -0.2]} s={0.9} a1={(t) => Math.sin(t * 1.4) * 0.8} a2={(t) => -0.5 + Math.sin(t * 1.8) * 0.35} a3={(t) => 1.1 + Math.sin(t * 2.2 + 1) * 0.4} />
      <RCPlane pos={[1.6, 4.6, -0.8]} s={0.8} rot={[0.1, -0.5, 0.05]} flap={(t) => Math.sin(t * 5) * 0.35} />
      <Servo pos={[2.0, BENCH_Y + 0.61 * 0.6, 0.6]} s={0.6} angle={(t) => 90 + Math.sin(t * 5) * 30} cable={false} />
    </Stage>,

    // 15 CTA (close the loop) — "servo comes from servant": the servo stands at its angle, the maker proud, the friend
    15: ({ dur }) => <>
      <Stage look={benchLook} dur={dur} focusTarget={shaftPos(SV)} cam={cam([0.3, 2.6, 7.4], [0.3, 1.8, 0.4], 44, [0.3, 2.8, 8.2], [0.3, 1.9, 0.4])}>
        <Workshop />
        <Servo pos={SV} angle={HOME} />
        <Maker pos={onBench(-1.5)} h={1.9} pose={{ face: "proud", armR: "point", look: 0.6 }} />
        <Friend pos={onBench(1.85)} h={1.85} pose={{ face: "lol", armL: "point", look: -0.6 }} />
      </Stage>
      <ProgressCards total={3} flips={[-1, -1, -1]} y={CARDS.y} w={CARDS.w} labels={CARDS_L.labels} icons={CARDS.icons} />
    </>,

    // 16 CTA — comment keyword: the phone on the bench types «SERVO», sends it, the DM lands
    16: ({ dur }) => <Stage look={benchLook} dur={dur} cam={cam([0.3, 2.6, 6.2], [0.3, 2.5, 0.8], 40, [0.3, 2.55, 5.8], [0.3, 2.5, 0.8])}>
      <Workshop clutter={false} />
      <CommentCTA keyword={cta.keyword} reply={cta.reply} channel={cta.channel} mode={cta.mode} lang={lang} position={[0.3, 2.15, 0.8]} />
      <Servo pos={[-1.5, BENCH_Y + 0.61 * 0.5, 0.4]} s={0.5} angle={(t) => 90 + Math.sin(t * 3) * 40} cable={false} />
      <Maker pos={onBench(1.55, 1.2)} h={1.7} pose={{ face: "happy", armL: "point", look: -0.8 }} />
    </Stage>,

    // 17 CTA — follow: both wave, the "#17" series sign on the bench
    17: ({ dur }) => <Stage look={benchLook} dur={dur} focusTarget={[0, 1.8, 1.2]} cam={cam([0.2, 2.5, 6.6], [0.2, 1.9, 0], 44, [0.2, 2.6, 7.2], [0.2, 2.0, 0])}>
      <Workshop />
      <Servo pos={SV} angle={(t) => 90 + 25 * Math.sin(t * 4) * ramp(t, 0.3, 0.6)} />
      <SeriesSign pos={[-1.75, BENCH_Y + 0.85, 0.9]} s={0.7} />
      <Maker pos={onBench(-0.6, 1.3)} h={1.9} pose={{ armR: "wave", face: "happy" }} />
      <Friend pos={onBench(1.75, 1.3)} h={1.85} pose={{ face: "happy", armL: "wave" }} />
    </Stage>,
  };
};
