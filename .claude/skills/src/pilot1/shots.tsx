// Pilot 1 — «¿Qué pasa dentro de tu secador?» · 15 shots, 8-piece retention structure.
// 1–2 hook · 3 promise · 4–6 body 1 · 7 loop 1 · 8–9 body 2 · 10 loop 2 · 11–12 body 3 · 13–15 CTA (14 = comment keyword)
// One world: the hair dryer in x-ray. Tracker: three "?" cards (how it heats · why it doesn't burn · the fault that kills it).
import React from "react";
import { AbsoluteFill } from "remotion";
import { Stage, type V3 } from "../engine/Stage";
import { Toon } from "../engine/Toon";
import type { Arm, Expression } from "../engine/draw";
import { Counter, ProgressCards } from "../engine/Hud";
import { CommentCTA, ctaFor, type CtaSpec } from "../engine/CommentCTA";
import { Box } from "../engine/kit";
import { Dryer } from "./Dryer";
import { Bathroom, Bimetal, Kettle, Toothbrush } from "./parts";
import { Backdrop, HOOK_BG, XRAY_BG, friend, hookLook, xrayLook } from "./Pilot";
import esShots from "../../episodes/pilot1_secador_es/shots.json";
import enShots from "../../episodes/pilot1_secador_en/shots.json";
import { useCurrentFrame, useVideoConfig } from "remotion";

export type Lang = "en" | "es";
type P = { dur: number };

const ramp = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / Math.max(0.01, b - a)));
const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const cam = (from: V3, look: V3, fov = 42, to: V3 = from, lookTo: V3 = look) => ({ from, to, lookFrom: look, lookTo, fov });
const useT = () => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return f / fps; };

const CARDS = { y: 0.215, w: 0.44 };
const Friend: React.FC<{ pos: V3; h?: number; face?: Expression; armL?: Arm; armR?: Arm; look?: number; seed?: number; wind?: number }> = ({ pos, h = 3.6, face = "scream", armL = "down", armR = "down", look = 0.8, seed = 3, wind = 0 }) => (
  <Toon spec={friend} pos={pos} h={h} seed={seed} groundShadow={false} pose={{ face, armL, armR, look, talk: false, wind, windDir: -1 }} />
);

// the cut-away view used across the body (same pose as the test still)
const CUT = { pos: [0, 0.15, 0] as V3, rot: [0.05, -0.25, 0.5] as V3, s: 0.92 };
const WIDE = cam([0, 0.25, 4.6], [0, -0.05, 0], 42);

// shot 12: the cut-out trips again and again (heat on → off → on)
const tripping = (t: number) => { const ph = (t % 1.3) / 1.3; return ph < 0.65 ? 1 + ph / 0.65 : 0.25; };
const tripBend = (t: number) => { const ph = (t % 1.3) / 1.3; return ph < 0.6 ? ph / 0.6 * 0.45 : 1; };

const Brushing: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const S = dur / 30;
  const k = ramp(t, 0.2, S * 0.85);
  const sweep = Math.sin(t * 9) * 0.32;
  return (
    <>
      <Dryer pos={[0, -0.2, 0]} rot={[0.0, Math.PI / 2 - 0.35, 0]} s={1.1} lint={1 - ease(k)} />
      <Toothbrush pos={[-0.3 + sweep * 0.8, -0.1 + Math.cos(t * 9) * 0.08, 1.3]} rot={[Math.PI / 2 - 0.5, 0.0, 0.9]} s={0.6} />
    </>
  );
};

export const makeShots = (lang: Lang): Record<number, React.FC<P>> => {
  const cta = ctaFor((lang === "es" ? esShots : enShots) as Array<{ cta?: CtaSpec }>)!;
  const S = (dur: number) => dur / 30;
  return {
    // 1 HOOK — frame 0: hot air already blasting the friend's head; the shell turns x-ray and the glowing wire appears
    1: ({ dur }) => <Stage look={hookLook} dur={dur} cam={cam([0, -0.6, 6.2], [0, -0.95, 0], 42, [0, -0.55, 5.6], [0, -0.9, 0])} focusTarget={[0.5, -0.6, 1.0]}>
      <Backdrop c={HOOK_BG} />
      <Bathroom />
      <Friend pos={[-0.62, -3.55, -0.6]} armL="up" wind={1} />
      <Dryer pos={[0.78, -0.55, 1.0]} rot={[0.12, Math.PI + 0.45, -0.1]} s={0.72} rpm={4} heat={1} air={1} ghost={(t) => 0.85 * ease(ramp(t, 0.5, 1.4))} />
    </Stage>,

    // 2 HOOK — as much power as a kettle: dryer and kettle side by side, 0 → 2.000 W
    2: ({ dur }) => <>
      <Stage look={hookLook} dur={dur} cam={cam([0, -0.6, 7.4], [0, -1.0, 0], 42, [0, -0.65, 6.8], [0, -1.0, 0])}>
        <Backdrop c={HOOK_BG} />
        <Bathroom />
        <Box size={[4.2, 2.3, 1.6]} pos={[0, -2.45, 0.2]} color="#ffffff" rough={0.4} ink />
        <Dryer pos={[-0.75, -0.35, 0.4]} rot={[0.1, -0.35, 0.25]} s={0.62} rpm={4} heat={1} air={1} ghost={0.85} />
        <KettleNow pos={[0.95, -1.3, 0.4]} s={0.85} />
      </Stage>
      <Counter from={0} to={2000} start={0.4} end={S(dur) * 0.7} suffix={"\u00a0W"} lang={lang} y={0.74} size={130} />
    </>,

    // 3 PROMISE — the whole dryer turning in x-ray space; three "?" cards
    3: ({ dur }) => <>
      <Stage look={xrayLook} dur={dur} cam={cam([0, 0.0, 5.2], [0, -0.2, 0], 42, [0, 0.0, 4.6], [0, -0.2, 0])}>
        <Backdrop c={XRAY_BG} />
        <SpinningDryer />
      </Stage>
      <ProgressCards total={3} appear={0.4} y={CARDS.y} w={CARDS.w} />
    </>,

    // 4 BODY 1 — at the back, the fan pulls in cold air (blue)
    4: ({ dur }) => <Stage look={xrayLook} dur={dur} cam={cam([-0.25, 0.0, 3.1], [-0.55, -0.15, 0], 40, [-0.35, -0.05, 2.6], [-0.5, -0.12, 0])}>
      <Backdrop c={XRAY_BG} />
      <Dryer {...CUT} cut rpm={4} blur={1} heat={0.12} air={1} />
    </Stage>,

    // 5 BODY 1 — the camera travels along the nickel-chrome wire on its mica cross; it starts to glow
    5: ({ dur }) => <Stage look={xrayLook} dur={dur} cam={cam([-0.3, 0.1, 2.8], [-0.1, 0.05, 0], 40, [0.5, 0.45, 2.7], [0.45, 0.42, 0])}>
      <Backdrop c={XRAY_BG} />
      <Dryer {...CUT} cut rpm={4} blur={1} heat={(t) => 0.25 + 0.75 * ease(ramp(t, 0.3, S(dur) * 0.8))} air={1} />
    </Stage>,

    // 6 BODY 1 — air turns blue → orange crossing the wire and leaves at ~60 °C; card 1 ✓
    6: ({ dur }) => <>
      <Stage look={xrayLook} dur={dur} cam={cam([0, 0.25, 4.6], [0, -0.05, 0], 42, [0.1, 0.25, 4.2], [0.05, 0, 0])}>
        <Backdrop c={XRAY_BG} />
        <Dryer {...CUT} cut rpm={4} blur={1} heat={1} air={1} />
      </Stage>
      <ProgressCards total={3} flips={[S(dur) - 0.6]} active={0} y={CARDS.y} w={CARDS.w} />
      <Counter from={20} to={60} start={0.4} end={S(dur) * 0.75} suffix={"\u00a0°C"} lang={lang} y={0.8} size={130} />
    </>,

    // 7 LOOP 1 — quick push into the glowing wire
    7: ({ dur }) => <Stage look={xrayLook} dur={dur} cam={cam([0, 0.25, 4.6], [0.15, 0.2, 0], 42, [0.25, 0.35, 1.9], [0.2, 0.3, 0])}>
      <Backdrop c={XRAY_BG} />
      <Dryer {...CUT} cut rpm={4} blur={1} heat={1} air={1} />
    </Stage>,

    // 8 BODY 2 — the fan stops, the air stops, the wire goes red-hot
    8: ({ dur }) => <Stage look={xrayLook} dur={dur} cam={cam([0.1, 0.25, 3.6], [0.05, 0.05, 0], 42, [0.15, 0.3, 3.1], [0.1, 0.1, 0])}>
      <Backdrop c={XRAY_BG} />
      <Dryer {...CUT} cut rpm={(t) => 4 * (1 - ease(ramp(t, 0.2, 1.4)))} blur={(t) => 1 - ramp(t, 0.2, 1.0)} air={(t) => 1 - ramp(t, 0.2, 1.1)}
        heat={(t) => 1 + ease(ramp(t, 0.9, S(dur) * 0.85))} />
    </Stage>,

    // 9 BODY 2 — close-up of the bimetal strip: heat bends it, the contact opens with a spark; card 2 ✓
    9: ({ dur }) => <>
      <Stage look={xrayLook} dur={dur} cam={cam([0.0, 0.3, 4.6], [0.0, 0.0, 0], 40, [0.05, 0.3, 4.1], [0.05, 0.05, 0])}>
        <Backdrop c={XRAY_BG} />
        <BimetalNow dur={dur} />
        <pointLight position={[0.2, -0.8, -0.6]} color="#ff3a18" intensity={7} distance={4} />
      </Stage>
      <ProgressCards total={3} flips={[-1, S(dur) - 0.5]} active={1} y={CARDS.y} w={CARDS.w} />
    </>,

    // 10 LOOP 2 — "and here's the trick": the friend leans in with a troll grin
    10: ({ dur }) => <Stage look={hookLook} dur={dur} cam={cam([0, -0.4, 5.6], [0, -0.7, 0], 42, [0, -0.55, 3.9], [0, -0.75, 0])}>
      <Backdrop c={HOOK_BG} />
      <Bathroom />
      <Friend pos={[0, -3.55, 0]} face="troll" armR="point" look={0.2} />
    </Stage>,

    // 11 BODY 3 — the back grille of the dryer, full of fluff
    11: ({ dur }) => <Stage look={hookLook} dur={dur} cam={cam([0.1, 0.1, 3.6], [-0.2, -0.15, 0.4], 40, [0.0, 0.0, 3.0], [-0.3, -0.18, 0.6])}>
      <Backdrop c={HOOK_BG} />
      <Bathroom />
      <Dryer pos={[0, -0.2, 0]} rot={[0.0, Math.PI / 2 - 0.35, 0]} s={1.1} lint={1} />
    </Stage>,

    // 12 BODY 3 — x-ray with the fluff: little air, the wire overheats and the cut-out trips again and again; card 3 ✓
    12: ({ dur }) => <>
      <Stage look={xrayLook} dur={dur} cam={cam([0, 0.25, 4.6], [0, -0.05, 0], 42, [-0.1, 0.2, 4.0], [-0.05, -0.05, 0])}>
        <Backdrop c={XRAY_BG} />
        <Dryer {...CUT} cut rpm={1.2} blur={0.3} air={0.3} lint={1} heat={tripping} bimetal={tripBend} />
      </Stage>
      <ProgressCards total={3} flips={[-1, -1, S(dur) - 0.6]} active={2} y={CARDS.y} w={CARDS.w} />
    </>,

    // 13 CTA (close the loop) — an old toothbrush cleans the grille; the fluff disappears
    13: ({ dur }) => <>
      <Stage look={hookLook} dur={dur} cam={cam([0.1, 0.1, 3.6], [-0.2, -0.15, 0.4], 40)}>
        <Backdrop c={HOOK_BG} />
        <Bathroom />
        <Brushing dur={dur} />
      </Stage>
      <ProgressCards total={3} flips={[-1, -1, -1]} y={CARDS.y} w={CARDS.w} />
    </>,

    // 14 CTA — comment keyword on a phone in the bathroom
    14: ({ dur }) => <Stage look={hookLook} dur={dur} cam={cam([0.3, -0.72, 6.6], [0.3, -0.78, 0.8], 40, [0.3, -0.76, 6.2], [0.3, -0.78, 0.8])}>
      <Backdrop c={HOOK_BG} />
      <Bathroom />
      <Box size={[2.2, 0.9, 1.4]} pos={[0.3, -3.15, 0.8]} color="#ffffff" rough={0.5} ink />
      <CommentCTA keyword={cta.keyword} reply={cta.reply} channel={cta.channel} mode={cta.mode} lang={lang} position={[0.3, -1.52, 0.8]} />
      <Friend pos={[-1.05, -3.6, 1.4]} h={2.2} face="happy" armR="point" look={0.8} seed={4} />
    </Stage>,

    // 15 CTA — follow: the friend happily drying their hair, the dryer working in x-ray
    15: ({ dur }) => <Stage look={hookLook} dur={dur} cam={cam([0, -0.55, 5.6], [0, -0.9, 0], 42, [0, -0.6, 6.4], [0, -0.95, 0])}>
      <Backdrop c={HOOK_BG} />
      <Bathroom />
      <Friend pos={[-0.62, -3.55, -0.6]} face="happy" armL="wave" look={0.6} seed={6} wind={0.8} />
      <Dryer pos={[0.78, -0.55, 1.0]} rot={[0.12, Math.PI + 0.45, -0.1]} s={0.72} rpm={4} heat={1} air={1} ghost={0.85} />
    </Stage>,
  };
};

const KettleNow: React.FC<{ pos: V3; s: number }> = ({ pos, s }) => {
  const t = useT();
  return <Kettle pos={pos} s={s} rotY={-0.4} steam={1} t={t} />;
};

const SpinningDryer: React.FC = () => {
  const t = useT();
  return <Dryer pos={[0.1, 0.0, 0]} rot={[0.1, -0.6 + t * 0.7, 0.15]} s={0.95} rpm={4} heat={1} air={1} ghost={0.85} />;
};

const BimetalNow: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const S = dur / 30;
  return (
    <group rotation={[0.4, -0.3, 0.3]} scale={0.72}>
      <group position={[-0.75, 0.35, 0]}>
        <Bimetal bend={ease(ramp(t, 0.6, S * 0.55))} />
      </group>
    </group>
  );
};
