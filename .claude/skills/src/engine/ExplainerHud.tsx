// Explainer HUD (ep19+): the flat overlay language measured on the SabiooEsp reference (styles/sabiooesp.md).
// - <BuildCaptions>: the phrase builds up word by word near the top (y ≈ 0.13), white bold with a black outline,
//   key words in red (#ff0608). Up to two lines.
// - <CreamCard>: an off-white diagram card (#fef7e7) with a small caps header between two rules; children = SVG drawing.
// - <DarkPanel>: the black "blackboard" panel (#100f12) with the same header; children = SVG drawing.
// - <InfoPill>: the dark rounded pill with an icon square, a small label, a big value and an optional green bar.
// - <Tag>: the small "● name" label pill that points at a part of the 3D scene.
// Only these and the captions are flat on top of the picture; everything else lives in the 3D world.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { fontFamily } from "./font";
import { groupPhrases, type Word } from "./Captions";

export const REF = { red: "#ff0608", cream: "#fef7e7", ink: "#17161a", panel: "#100f12", green: "#42c778", blue: "#3ab4f2", line: "#2a2a30" };
const MONO = "'JetBrains Mono', 'Consolas', 'Courier New', monospace";
const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}%]/gu, "");

// ---------- captions ----------
export const BuildCaptions: React.FC<{ words: Word[]; red?: string[]; y?: number; size?: number }> = ({ words, red = [], y = 0.115, size = 60 }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  const phrases = groupPhrases(words, 6, 34, 0.5);
  const ph = phrases.find((p, i) => t >= p.start - 0.02 && t < (phrases[i + 1]?.start ?? p.end + 0.6));
  if (!ph) return null;
  const k = width / 1080;
  const redSet = new Set(red.map(norm));
  const shown = ph.words.filter((w) => t >= w.start - 0.02);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: `${y * 100}%`, left: "7%", right: "7%", textAlign: "center", lineHeight: 1.08 }}>
        {shown.map((w, i) => (
          <span key={i} style={{
            fontFamily, fontWeight: 900, fontSize: size * k, letterSpacing: -0.5 * k,
            color: redSet.has(norm(w.w)) ? REF.red : "#ffffff",
            WebkitTextStroke: `${9 * k}px ${REF.ink}`, paintOrder: "stroke fill",
          }}>{w.w.replace(/[«»]/g, (m) => m)}{i < shown.length - 1 ? " " : ""}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- shared card frame ----------
const pop = (frame: number, fps: number, appear: number) => interpolate(frame / fps - appear, [0, 0.12, 0.2], [0.85, 1.03, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const fade = (frame: number, fps: number, appear: number) => interpolate(frame / fps - appear, [0, 0.08], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Card: React.FC<{ dark: boolean; title: string; appear?: number; y?: number; h?: number; children: React.ReactNode }> = ({ dark, title, appear = 0.15, y = 0.585, h = 0.3, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const k = width / 1080;
  const fg = dark ? "#e8e6ea" : REF.ink;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: "4.5%", width: "91%", top: height * y, height: height * h,
        background: dark ? REF.panel : REF.cream, border: `${3 * k}px solid ${dark ? "#2c2b31" : "#d8cfbd"}`,
        boxShadow: `0 ${8 * k}px ${24 * k}px rgba(0,0,0,0.28)`, opacity: fade(frame, fps, appear),
        transform: `scale(${pop(frame, fps, appear)})`, transformOrigin: "50% 60%", display: "flex", flexDirection: "column",
      }}>
        <div style={{ margin: `${16 * k}px ${22 * k}px 0`, borderTop: `${2 * k}px solid ${fg}`, borderBottom: `${1.5 * k}px solid ${fg}`, padding: `${5 * k}px 0`,
          textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 21 * k, letterSpacing: 1.5 * k, color: fg }}>{title.toUpperCase()}</div>
        <div style={{ flex: 1, position: "relative" }}>{children}</div>
      </div>
    </AbsoluteFill>
  );
};
export const CreamCard: React.FC<{ title: string; appear?: number; y?: number; h?: number; children: React.ReactNode }> = (p) => <Card dark={false} {...p} />;
export const DarkPanel: React.FC<{ title: string; appear?: number; y?: number; h?: number; children: React.ReactNode }> = (p) => <Card dark {...p} />;

/** helper: an SVG that fills the card body with a 900×420 drawing space */
export const Draw: React.FC<{ children: React.ReactNode; zoom?: number }> = ({ children, zoom = 1.22 }) => (
  <svg viewBox="0 0 900 420" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} fontFamily={MONO}>
    <g transform={`translate(450 225) scale(${zoom}) translate(-450 -225)`}>{children}</g>
  </svg>
);

// ---------- pill ----------
export type PillIcon = "bolt" | "clock" | "cells" | "leaf";
const PillGlyph: React.FC<{ kind: PillIcon }> = ({ kind }) => {
  const st = { stroke: REF.green, strokeWidth: 2.2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return <svg viewBox="0 0 24 24" width="100%" height="100%">
    {kind === "bolt" ? <path d="M13 2 L5 13.5 H11 L10 22 L19 10 H13 Z" {...st} /> : null}
    {kind === "clock" ? <path d="M12 12 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M12 7 V12 L15 14" {...st} stroke={REF.blue} /> : null}
    {kind === "cells" ? <path d="M6 6 H10 V20 H6 Z M14 6 H18 V20 H14 Z M7 4 H9 M15 4 H17" {...st} stroke={REF.blue} /> : null}
    {kind === "leaf" ? <path d="M5 19 C5 10 11 5 20 4 C19 13 14 19 5 19 Z M5 19 L13 11" {...st} /> : null}
  </svg>;
};
/** value(t) → shown text; bar(t) 0..1 (omit = no bar) */
export const InfoPill: React.FC<{
  label: string; value: (t: number) => string; bar?: (t: number) => number; icon?: PillIcon; appear?: number;
  x?: number; y?: number; w?: number; barColor?: string;
}> = ({ label, value, bar, icon = "bolt", appear = 0.1, x = 0.5, y = 0.79, w = 0.5, barColor = REF.green }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const k = width / 1080;
  const o = fade(frame, fps, appear);
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: width * (x - w / 2), top: height * y, width: width * w, transform: `translateY(-50%) scale(${pop(frame, fps, appear)})`,
        background: "rgba(30,31,36,0.94)", borderRadius: 18 * k, padding: `${16 * k}px ${22 * k}px ${bar ? 18 * k : 16 * k}px`, opacity: o,
        boxShadow: `0 ${8 * k}px ${22 * k}px rgba(0,0,0,0.3)`, border: `${2 * k}px solid rgba(255,255,255,0.08)`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 * k }}>
          <div style={{ width: 46 * k, height: 46 * k, borderRadius: 10 * k, background: "rgba(66,199,120,0.12)", border: `${2 * k}px solid rgba(255,255,255,0.12)`, padding: 8 * k, boxSizing: "border-box" }}><PillGlyph kind={icon} /></div>
          <div>
            <div style={{ fontFamily, fontSize: 22 * k, color: "#b9bcc6", lineHeight: 1 }}>{label}</div>
            <div style={{ fontFamily, fontWeight: 800, fontSize: 44 * k, color: "#ffffff", lineHeight: 1.1 }}>{value(t)}</div>
          </div>
        </div>
        {bar ? <div style={{ marginTop: 12 * k, height: 12 * k, borderRadius: 6 * k, background: "rgba(255,255,255,0.14)", overflow: "hidden" }}>
          <div style={{ width: `${Math.max(0, Math.min(1, bar(t))) * 100}%`, height: "100%", background: barColor, borderRadius: 6 * k }} />
        </div> : null}
      </div>
    </AbsoluteFill>
  );
};

/** number tween helper for pills */
export const tween = (from: number, to: number, a: number, b: number, fmt: (v: number) => string) => (t: number) => {
  const u = Math.max(0, Math.min(1, (t - a) / Math.max(0.01, b - a)));
  const e = u * u * (3 - 2 * u);
  return fmt(from + (to - from) * e);
};
export const esInt = (v: number) => Math.round(v).toLocaleString("es-ES").replace(/,/g, ".");

// ---------- label tag ----------
export const Tag: React.FC<{ text: string; x: number; y: number; appear?: number; to?: [number, number] }> = ({ text, x, y, appear = 0.3, to }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const k = width / 1080;
  const o = fade(frame, fps, appear);
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: o }}>
      {to ? <svg style={{ position: "absolute", inset: 0 }} width={width} height={height}><line x1={width * x} y1={height * y} x2={width * to[0]} y2={height * to[1]} stroke={REF.ink} strokeWidth={2.5 * k} /></svg> : null}
      <div style={{ position: "absolute", left: width * x, top: height * y, transform: "translate(-50%,-50%)", background: REF.ink, color: "#f4f2ee",
        borderRadius: 999, padding: `${6 * k}px ${16 * k}px`, fontFamily, fontWeight: 700, fontSize: 24 * k, whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 8 * k }}>
        <span style={{ width: 10 * k, height: 10 * k, borderRadius: 99, background: "#ff7a3a", display: "inline-block" }} />{text}
      </div>
    </AbsoluteFill>
  );
};
