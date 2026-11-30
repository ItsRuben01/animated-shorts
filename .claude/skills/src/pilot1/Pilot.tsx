// Pilot 1 — "¿Qué pasa DENTRO de tu secador?" Test stills for the new series format:
// our drawn characters + a detailed code-built object, full-bleed, saturated, one big number.
// 1 = hook (friend + dryer blasting) · 2 = x-ray cutaway with labels · 3 = cover
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage, type Look } from "../engine/Stage";
import { Toon } from "../engine/Toon";
import type { ToonSpec } from "../engine/draw";
import * as THREE from "three";
import { sky } from "../engine/tex";
import { fontFamily } from "../engine/font";
import { Dryer } from "./Dryer";
import { StudioEnv } from "./detail";

type Lang = "es" | "en";

const TXT = {
  es: {
    kicker: "RAYOS X",
    title: ["¿QUÉ PASA", "DENTRO DE TU", "SECADOR?"],
    hi: 2,
    sub: "2.000 W · LO MISMO QUE UN HERVIDOR",
    labels: { motor: "MOTOR", motorN: "chupa aire", fan: "VENTILADOR", fanN: "aire frío", coil: "NÍQUEL-CROMO", coilN: "sobre mica", air: "AIRE", airN: "≈ 60 °C" },
    cover: ["TU SECADOR", "POR DENTRO"],
    coverSub: "EL FALLO QUE MATA A TU SECADOR",
  },
  en: {
    kicker: "X-RAY",
    title: ["WHAT'S INSIDE", "YOUR", "HAIR DRYER?"],
    hi: 2,
    sub: "2,000 W · AS MUCH AS A KETTLE",
    labels: { motor: "MOTOR", motorN: "pulls air in", fan: "FAN", fanN: "cold air", coil: "NICKEL-CHROME", coilN: "on mica", air: "AIR OUT", airN: "≈ 60 °C" },
    cover: ["YOUR HAIR DRYER", "FROM INSIDE"],
    coverSub: "THE FAULT THAT KILLS YOUR DRYER",
  },
};

export const friend: ToonSpec = {
  hat: "none", outfit: "plaid", coat: "#3a7bd5", plaid: "#1d3f7a",
  hair: "#4a2e1e", hairline: "mop", face: "scream", pants: "#2f2f4a", freckles: true,
};

// big gradient dome around the set (the engine's Sky is a unit sphere meant for cameras at the origin)
export const Backdrop: React.FC<{ c: [string, string, string] }> = ({ c }) => {
  const tex = React.useMemo(() => sky(c[0], c[1], c[2], "rgba(255,255,255,0.07)"), [c[0], c[1], c[2]]);
  return (
    <>
    <StudioEnv />
    <mesh scale={[-60, 60, 60]}>
      <sphereGeometry args={[1, 48, 24]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} />
    </mesh>
    </>
  );
};
export const HOOK_BG: [string, string, string] = ["#2ee6d6", "#1a9be6", "#3b2db0"];
export const XRAY_BG: [string, string, string] = ["#0e0b3a", "#2a1f8f", "#7a2aa8"];

const studio = (top: string, mid: string, bottom: string): Look => ({
  fog: bottom, fogNear: 80, fogFar: 300,
  sun: { pos: [-5, 9, 10], color: "#fff4e6", intensity: 2.4, shadow: 8 },
  hemi: { sky: "#e6f4ff", ground: "#3b2f8a", intensity: 1.05 },
  ambient: 0.3, exposure: 1.16, aperture: 0.25, vignette: 0.3, saturation: 1.28, contrast: 1.12,
  warm: "#ffb070", cool: "#4a46d8", ink: 1, bloom: 0.55,
});
export const hookLook = studio("#19c9d6", "#1a8fe0", "#2a2c9a");
export const xrayLook: Look = { ...studio("#16124a", "#2b2290", "#5a2a9a"), bloom: 0.7, exposure: 1.2 };

export const ink = "#140f1f";

// ---------- flat overlays (our own look: white sticker card, thick ink outline, yellow highlight) ----------
export const Kicker: React.FC<{ text: string; y: number }> = ({ text, y }) => {
  const { width, height } = useVideoConfig();
  const s = width / 1080;
  return (
    <div style={{ position: "absolute", top: height * y, left: 0, width, display: "flex", justifyContent: "center" }}>
      <div style={{
        fontFamily, fontWeight: 900, fontSize: 40 * s, letterSpacing: 8 * s, color: "#7ff3ff",
        background: ink, padding: `${8 * s}px ${26 * s}px`, borderRadius: 14 * s, border: `${4 * s}px solid #7ff3ff`,
        boxShadow: `0 0 ${30 * s}px rgba(127,243,255,0.55)`,
      }}>◉ {text}</div>
    </div>
  );
};

export const TitleCard: React.FC<{ lines: string[]; hi: number; y: number; size?: number; tilt?: number }> = ({ lines, hi, y, size = 104, tilt = -2.5 }) => {
  const { width, height } = useVideoConfig();
  const s = width / 1080;
  return (
    <div style={{ position: "absolute", top: height * y, left: 0, width, display: "flex", justifyContent: "center" }}>
      <div style={{
        transform: `rotate(${tilt}deg)`, background: "#ffffff", border: `${8 * s}px solid ${ink}`, borderRadius: 34 * s,
        padding: `${18 * s}px ${40 * s}px ${22 * s}px`, boxShadow: `${14 * s}px ${16 * s}px 0 ${ink}`, textAlign: "center",
      }}>
        {lines.map((l, i) => (
          <div key={i} style={{ fontFamily, fontWeight: 900, fontSize: size * s, lineHeight: 1.02, letterSpacing: -2 * s, color: ink }}>
            {i === hi
              ? <span style={{ background: "#ffd23f", padding: `0 ${14 * s}px`, borderRadius: 12 * s, boxDecorationBreak: "clone" as const }}>{l}</span>
              : l}
          </div>
        ))}
      </div>
    </div>
  );
};

export const SubPill: React.FC<{ text: string; y: number; size?: number }> = ({ text, y, size = 42 }) => {
  const { width, height } = useVideoConfig();
  const s = width / 1080;
  return (
    <div style={{ position: "absolute", top: height * y, left: 0, width, display: "flex", justifyContent: "center" }}>
      <div style={{
        fontFamily, fontWeight: 900, fontSize: size * s, color: "#ffd23f", background: ink, borderRadius: 999,
        padding: `${12 * s}px ${34 * s}px`, letterSpacing: 1 * s, border: `${4 * s}px solid #ffd23f`, maxWidth: width * 0.9, textAlign: "center",
      }}>{text}</div>
    </div>
  );
};

// big RPM dial (ours: round gauge, not a bar)
export const RpmDial: React.FC<{ x: number; y: number; value: string; unit: string; k: number }> = ({ x, y, value, unit, k }) => {
  const { width, height } = useVideoConfig();
  const s = width / 1080;
  const R = 120 * s;
  const a0 = -220, a1 = 40;
  const a = a0 + (a1 - a0) * k;
  const arc = (from: number, to: number) => {
    const p = (d: number) => [R + Math.cos((d * Math.PI) / 180) * R * 0.82, R + Math.sin((d * Math.PI) / 180) * R * 0.82];
    const [x0, y0] = p(from), [x1, y1] = p(to);
    return `M ${x0} ${y0} A ${R * 0.82} ${R * 0.82} 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  return (
    <div style={{ position: "absolute", left: width * x - R, top: height * y - R, width: R * 2, height: R * 2 }}>
      <svg width={R * 2} height={R * 2}>
        <circle cx={R} cy={R} r={R - 4 * s} fill={ink} stroke="#ffffff" strokeWidth={6 * s} />
        <path d={arc(a0, a1)} stroke="rgba(255,255,255,0.18)" strokeWidth={16 * s} fill="none" strokeLinecap="round" />
        <path d={arc(a0, a)} stroke="#ff4d6d" strokeWidth={16 * s} fill="none" strokeLinecap="round" />
        <line x1={R} y1={R} x2={R + Math.cos((a * Math.PI) / 180) * R * 0.62} y2={R + Math.sin((a * Math.PI) / 180) * R * 0.62} stroke="#ffd23f" strokeWidth={8 * s} strokeLinecap="round" />
        <circle cx={R} cy={R} r={12 * s} fill="#ffd23f" />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: R * 1.22, textAlign: "center", fontFamily, fontWeight: 900, color: "#fff", fontSize: 40 * s, lineHeight: 1 }}>
        {value}
        <div style={{ fontSize: 20 * s, letterSpacing: 3 * s, color: "#7ff3ff", marginTop: 4 * s }}>{unit}</div>
      </div>
    </div>
  );
};

// callout: dot on the part + line + label
export const Callout: React.FC<{ at: [number, number]; to: [number, number]; title: string; num: string; color?: string; side?: "L" | "R" }> = ({ at, to, title, num, color = "#7ff3ff", side }) => {
  const { width, height } = useVideoConfig();
  const s = width / 1080;
  const [ax, ay] = [at[0] * width, at[1] * height];
  const [bx, by] = [to[0] * width, to[1] * height];
  const right = side ? side === "R" : bx > ax;
  return (
    <AbsoluteFill>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke={ink} strokeWidth={12 * s} strokeLinecap="round" />
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke={color} strokeWidth={5 * s} strokeLinecap="round" />
        <circle cx={ax} cy={ay} r={16 * s} fill={color} stroke={ink} strokeWidth={6 * s} />
      </svg>
      <div style={{
        position: "absolute", top: by, left: bx, transform: `translate(${right ? "0" : "-100%"}, -50%)`,
        background: ink, border: `${5 * s}px solid ${color}`, borderRadius: 18 * s, padding: `${10 * s}px ${20 * s}px`,
        fontFamily, textAlign: right ? "left" : "right",
      }}>
        <div style={{ fontWeight: 900, fontSize: 34 * s, color: "#fff", letterSpacing: 1 * s, whiteSpace: "nowrap" }}>{title}</div>
        <div style={{ fontWeight: 900, fontSize: 44 * s, color, lineHeight: 1.05, whiteSpace: "nowrap" }}>{num}</div>
      </div>
    </AbsoluteFill>
  );
};

const cam = (from: [number, number, number], look: [number, number, number], fov = 40) => ({ from, to: from, lookFrom: look, lookTo: look, fov });

// ---------- shots ----------
const Hook: React.FC<{ lang: Lang }> = ({ lang }) => {
  const T = TXT[lang];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={hookLook} dur={90} cam={cam([0, -0.6, 6.2], [0, -0.95, 0], 42)} focusTarget={[0.5, -0.6, 1.0]}>
        <Backdrop c={HOOK_BG} />
        <Toon spec={friend} pos={[-0.62, -3.55, -0.6]} h={3.6} seed={3} groundShadow={false} pose={{ face: "scream", armL: "up", armR: "down", look: 0.9, wind: 1, windDir: -1 }} />
        <Dryer pos={[0.78, -0.55, 1.0]} rot={[0.12, Math.PI + 0.45, -0.1]} s={0.72} rpm={4} heat={1} air={1} />
      </Stage>
      <Kicker text={T.kicker} y={0.06} />
      <TitleCard lines={T.title} hi={T.hi} y={0.105} size={98} />
      <SubPill text={T.sub} y={0.86} size={38} />
      <RpmDial x={0.8} y={0.7} value={lang === "es" ? "2.000" : "2,000"} unit={lang === "es" ? "VATIOS" : "WATTS"} k={0.85} />
    </AbsoluteFill>
  );
};

const Cutaway: React.FC<{ lang: Lang }> = ({ lang }) => {
  const L = TXT[lang].labels;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={xrayLook} dur={90} cam={cam([0, 0.25, 4.6], [0, -0.05, 0], 42)}>
        <Backdrop c={XRAY_BG} />
        <Dryer pos={[0.0, 0.15, 0]} rot={[0.05, -0.25, 0.5]} s={0.92} cut rpm={4} heat={1} air={1} blur={1} />
      </Stage>
      <Kicker text={TXT[lang].kicker} y={0.06} />
      <Callout at={[0.19, 0.52]} to={[0.06, 0.26]} title={L.fan} num={L.fanN} side="R" />
      <Callout at={[0.35, 0.47]} to={[0.06, 0.64]} side="R" title={L.motor} num={L.motorN} color="#ffd23f" />
      <Callout at={[0.6, 0.43]} to={[0.6, 0.72]} title={L.coil} num={L.coilN} color="#ff8a3d" />
      <Callout at={[0.92, 0.33]} to={[0.94, 0.14]} title={L.air} num={L.airN} color="#ffd23f" side="L" />
    </AbsoluteFill>
  );
};

const Cover: React.FC<{ lang: Lang }> = ({ lang }) => {
  const T = TXT[lang];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={xrayLook} dur={90} cam={cam([0, 0.1, 4.3], [0, -0.1, 0], 44)}>
        <Backdrop c={XRAY_BG} />
        <Dryer pos={[0.08, 0.2, 0]} rot={[0.05, -0.25, 0.42]} s={0.95} cut rpm={4} heat={1} air={1} blur={1} />
        <Toon spec={friend} pos={[-0.55, -2.15, 1.2]} h={1.95} seed={5} groundShadow={false} pose={{ face: "scream", armL: "up", armR: "up", look: -0.9 }} />
      </Stage>
      <TitleCard lines={T.cover} hi={1} y={0.07} size={108} tilt={-3} />
      <SubPill text={T.coverSub} y={0.72} size={31} />
    </AbsoluteFill>
  );
};

const SHOTS: Record<number, React.FC<{ lang: Lang }>> = { 1: Hook, 2: Cutaway, 3: Cover };

export const PilotStillES: React.FC<{ id: number }> = ({ id }) => { const S = SHOTS[id]; return S ? <S lang="es" /> : null; };
export const PilotStillEN: React.FC<{ id: number }> = ({ id }) => { const S = SHOTS[id]; return S ? <S lang="en" /> : null; };
