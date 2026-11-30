// Pilot 1 — 10 covers in the SERIES style (not the old cream/blueprint template):
// full-bleed 3D scene, white sticker title card with thick ink outline + yellow highlight,
// dark pill, tilted red stamp, giant yellow number. Text stays inside the centre 3:4 band
// (y 12.5 %–87.5 %) so it survives the Instagram profile-grid crop.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { Stage, type V3 } from "../engine/Stage";
import { Toon } from "../engine/Toon";
import type { Expression, Arm } from "../engine/draw";
import { fontFamily } from "../engine/font";
import { Dryer } from "./Dryer";
import { Bathroom, Bimetal, Toothbrush } from "./parts";
import { Backdrop, HOOK_BG, XRAY_BG, Callout, Kicker, SubPill, TitleCard, friend, hookLook, ink, xrayLook } from "./Pilot";

type Lang = "es" | "en";
const cam = (from: V3, look: V3, fov = 42) => ({ from, to: from, lookFrom: look, lookTo: look, fov });

const Stamp: React.FC<{ text: string; x: number; y: number; tilt?: number; size?: number; color?: string }> = ({ text, x, y, tilt = -8, size = 92, color = "#ff3b4f" }) => {
  const { width, height } = useVideoConfig();
  const s = width / 1080;
  return (
    <div style={{ position: "absolute", left: width * x, top: height * y, transform: `translate(-50%,-50%) rotate(${tilt}deg)` }}>
      <div style={{
        fontFamily, fontWeight: 900, fontSize: size * s, color: "#fff", background: color, letterSpacing: 2 * s,
        padding: `${6 * s}px ${30 * s}px`, borderRadius: 18 * s, border: `${8 * s}px solid ${ink}`, boxShadow: `${10 * s}px ${12 * s}px 0 ${ink}`, whiteSpace: "nowrap",
      }}>{text}</div>
    </div>
  );
};

const BigNumber: React.FC<{ text: string; x?: number; y: number; size?: number; color?: string; tilt?: number }> = ({ text, x = 0.5, y, size = 230, color = "#ffd23f", tilt = -4 }) => {
  const { width, height } = useVideoConfig();
  const s = width / 1080;
  return (
    <div style={{ position: "absolute", left: width * x, top: height * y, transform: `translate(-50%,-50%) rotate(${tilt}deg)`, whiteSpace: "nowrap" }}>
      <span style={{
        fontFamily, fontWeight: 900, fontSize: size * s, color, letterSpacing: -6 * s, lineHeight: 1,
        WebkitTextStroke: `${14 * s}px ${ink}`, paintOrder: "stroke fill", textShadow: `${12 * s}px ${14 * s}px 0 ${ink}`,
      }}>{text}</span>
    </div>
  );
};

const Kid: React.FC<{ pos: V3; h?: number; face?: Expression; armL?: Arm; armR?: Arm; look?: number; wind?: number; seed?: number }> = ({ pos, h = 3.6, face = "scream", armL = "up", armR = "down", look = 0.8, wind = 0, seed = 3 }) => (
  <Toon spec={friend} pos={pos} h={h} seed={seed} groundShadow={false} pose={{ face, armL, armR, look, wind, windDir: -1 }} />
);

// ---------- reusable full-bleed scenes ----------
const HookScene: React.FC = () => (
  <Stage look={hookLook} dur={1} cam={cam([0.2, -0.75, 6.3], [0.15, -1.05, 0], 42)} focusTarget={[0.5, -0.6, 1.0]}>
    <Backdrop c={HOOK_BG} /><Bathroom />
    <Kid pos={[-0.62, -3.55, -0.6]} wind={1} />
    <Dryer pos={[0.78, -0.55, 1.0]} rot={[0.12, Math.PI + 0.45, -0.1]} s={0.72} rpm={4} heat={1} air={1} ghost={0.85} />
  </Stage>
);
const CoilScene: React.FC<{ heat?: number }> = ({ heat = 1 }) => (
  <Stage look={xrayLook} dur={1} cam={cam([0.2, 0.32, 2.3], [0.18, 0.28, 0], 42)}>
    <Backdrop c={XRAY_BG} />
    <Dryer pos={[0, 0.15, 0]} rot={[0.05, -0.25, 0.5]} s={0.92} cut rpm={0} heat={heat} air={heat > 1 ? 0 : 1} />
  </Stage>
);
const CutScene: React.FC<{ kid?: boolean }> = ({ kid }) => (
  <Stage look={xrayLook} dur={1} cam={cam([0, 0.1, 4.6], [0, -0.05, 0], 44)}>
    <Backdrop c={XRAY_BG} />
    <Dryer pos={[0.05, 0.1, 0]} rot={[0.05, -0.25, 0.45]} s={0.92} cut rpm={0} blur={0.6} heat={1} air={1} />
    {kid ? <Kid pos={[-0.55, -2.45, 1.2]} h={1.95} armR="up" look={-0.9} seed={5} /> : null}
  </Stage>
);
const LintScene: React.FC<{ lint?: number; brush?: boolean; kid?: Expression }> = ({ lint = 1, brush, kid }) => (
  <Stage look={hookLook} dur={1} cam={cam([0.1, 0.0, 3.8], [-0.2, -0.2, 0.4], 40)}>
    <Backdrop c={HOOK_BG} /><Bathroom />
    <Dryer pos={[0, -0.2, 0]} rot={[0.0, Math.PI / 2 - 0.35, 0]} s={1.1} lint={lint} />
    {brush ? <Toothbrush pos={[-0.2, -0.05, 1.3]} rot={[Math.PI / 2 - 0.5, 0, 0.9]} s={0.6} /> : null}
    {kid ? <Kid pos={[-0.62, -2.6, 1.7]} h={1.7} face={kid} armL="down" armR="point" look={0.8} seed={7} /> : null}
  </Stage>
);
const BimetalScene: React.FC = () => (
  <Stage look={xrayLook} dur={1} cam={cam([0.0, 0.55, 3.9], [0.0, 0.12, 0], 40)}>
    <Backdrop c={XRAY_BG} />
    <group rotation={[0.4, -0.3, 0.3]} scale={0.72}><group position={[-0.75, 0.35, 0]}><Bimetal bend={0.85} /></group></group>
    <pointLight position={[0.2, -0.8, -0.6]} color="#ff3a18" intensity={7} distance={4} />
  </Stage>
);

const T = {
  es: {
    k: "RAYOS X",
    c1: [["UN HILO", "ARDIENDO EN", "TU CABEZA"], 1, "¿QUÉ HAY DENTRO DE TU SECADOR?"],
    c2: [["TU SECADOR", "GASTA"], 1, "2.000 W", "LO MISMO QUE UN HERVIDOR"],
    c3: [["LA PIEZA QUE", "LO SALVA"], 1, "SIN AIRE", "CORTA LA CORRIENTE SOLA"],
    c4: [["DEJA DE", "IGNORAR ESTO"], 1, "PELUSA = SE RECALIENTA"],
    c5: [["ENTRA FRÍO", "SALE A 60 °C"], 1],
    c6: [["UN CEPILLO", "DE DIENTES"], 1, "Y TU SECADOR DURA MÁS"],
    c7: [["SI EL AIRE", "SE PARA…"], 1, "AL ROJO VIVO"],
    c8: [["TU SECADOR", "POR DENTRO"], 1],
    c9: [["¿SE APAGA", "SOLO?"], 1, "PELUSA", "EL FALLO MÁS COMÚN"],
    c10: [["TU SECADOR", "POR DENTRO"], 1, "EL FALLO QUE LO MATA"],
    L: { fan: "VENTILADOR", fanN: "aire frío", motor: "MOTOR", motorN: "chupa aire", coil: "NÍQUEL-CROMO", coilN: "sobre mica", air: "AIRE", airN: "≈ 60 °C" },
  },
  en: {
    k: "X-RAY",
    c1: [["A BURNING", "WIRE AT", "YOUR HEAD"], 1, "WHAT'S INSIDE YOUR HAIR DRYER?"],
    c2: [["YOUR DRYER", "PULLS"], 1, "2,000 W", "AS MUCH AS A KETTLE"],
    c3: [["THE PART THAT", "SAVES IT"], 1, "NO AIR", "IT CUTS THE POWER ITSELF"],
    c4: [["STOP", "IGNORING THIS"], 1, "FLUFF = OVERHEATING"],
    c5: [["GOES IN COLD", "OUT AT 60 °C"], 1],
    c6: [["ONE OLD", "TOOTHBRUSH"], 1, "AND YOUR DRYER LASTS LONGER"],
    c7: [["IF THE AIR", "STOPS…"], 1, "RED-HOT"],
    c8: [["YOUR HAIR DRYER", "FROM INSIDE"], 1],
    c9: [["CUTS OUT", "BY ITSELF?"], 1, "FLUFF", "THE MOST COMMON FAULT"],
    c10: [["YOUR HAIR DRYER", "FROM INSIDE"], 1, "THE FAULT THAT KILLS IT"],
    L: { fan: "FAN", fanN: "cold air", motor: "MOTOR", motorN: "pulls air in", coil: "NICKEL-CHROME", coilN: "on mica", air: "AIR OUT", airN: "≈ 60 °C" },
  },
};

const Y_TITLE = 0.14; // below the top 12.5 % that the profile grid crops away

const covers: Record<number, React.FC<{ lang: Lang }>> = {
  1: ({ lang }) => { const [l, h, sub] = T[lang].c1 as [string[], number, string]; return <AbsoluteFill><HookScene /><TitleCard lines={l} hi={h} y={Y_TITLE} size={104} /><SubPill text={sub} y={0.82} size={34} /></AbsoluteFill>; },
  2: ({ lang }) => { const [l, h, n, sub] = T[lang].c2 as [string[], number, string, string]; return <AbsoluteFill><CoilScene /><TitleCard lines={l} hi={h} y={Y_TITLE} size={112} /><BigNumber text={n} y={0.56} /><SubPill text={sub} y={0.8} size={38} /></AbsoluteFill>; },
  3: ({ lang }) => { const [l, h, st, sub] = T[lang].c3 as [string[], number, string, string]; return <AbsoluteFill><BimetalScene /><TitleCard lines={l} hi={h} y={Y_TITLE} size={104} /><Stamp text={st} x={0.62} y={0.66} /><SubPill text={sub} y={0.8} size={36} /></AbsoluteFill>; },
  4: ({ lang }) => { const [l, h, sub] = T[lang].c4 as [string[], number, string]; return <AbsoluteFill><LintScene /><TitleCard lines={l} hi={h} y={Y_TITLE} size={110} /><SubPill text={sub} y={0.8} size={38} /></AbsoluteFill>; },
  5: ({ lang }) => { const [l, h] = T[lang].c5 as [string[], number]; const L = T[lang].L; return <AbsoluteFill><CutScene /><TitleCard lines={l} hi={h} y={Y_TITLE} size={104} /><Callout at={[0.2, 0.57]} to={[0.1, 0.75]} title={L.fan} num={L.fanN} side="R" /><Callout at={[0.85, 0.42]} to={[0.93, 0.62]} title={L.air} num={L.airN} color="#ffd23f" side="L" /></AbsoluteFill>; },
  6: ({ lang }) => { const [l, h, sub] = T[lang].c6 as [string[], number, string]; return <AbsoluteFill><LintScene lint={0.45} brush /><TitleCard lines={l} hi={h} y={Y_TITLE} size={110} /><SubPill text={sub} y={0.8} size={34} /></AbsoluteFill>; },
  7: ({ lang }) => { const [l, h, st] = T[lang].c7 as [string[], number, string]; return <AbsoluteFill><CoilScene heat={2} /><TitleCard lines={l} hi={h} y={Y_TITLE} size={112} /><Stamp text={st} x={0.5} y={0.72} tilt={-6} size={100} color="#ff5a1f" /></AbsoluteFill>; },
  8: ({ lang }) => { const [l, h] = T[lang].c8 as [string[], number]; const L = T[lang].L; return <AbsoluteFill><CutScene /><Kicker text={T[lang].k} y={0.14} /><TitleCard lines={l} hi={h} y={0.19} size={96} /><Callout at={[0.38, 0.52]} to={[0.08, 0.72]} title={L.motor} num={L.motorN} color="#ffd23f" side="R" /><Callout at={[0.6, 0.47]} to={[0.6, 0.78]} title={L.coil} num={L.coilN} color="#ff8a3d" /></AbsoluteFill>; },
  9: ({ lang }) => { const [l, h, st, sub] = T[lang].c9 as [string[], number, string, string]; return <AbsoluteFill><LintScene /><TitleCard lines={l} hi={h} y={Y_TITLE} size={112} /><Stamp text={st} x={0.4} y={0.55} tilt={-10} /><SubPill text={sub} y={0.8} size={38} /></AbsoluteFill>; },
  10: ({ lang }) => { const [l, h, sub] = T[lang].c10 as [string[], number, string]; return <AbsoluteFill><CutScene kid /><TitleCard lines={l} hi={h} y={Y_TITLE} size={104} tilt={-3} /><SubPill text={sub} y={0.76} size={36} /></AbsoluteFill>; },
};

export const Pilot1CoverES: React.FC<{ id: number }> = ({ id }) => { const C = covers[id]; return C ? <C lang="es" /> : null; };
export const Pilot1CoverEN: React.FC<{ id: number }> = ({ id }) => { const C = covers[id]; return C ? <C lang="en" /> : null; };
