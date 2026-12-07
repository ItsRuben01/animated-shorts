// Screen HUD: the only things allowed flat on top of the 3D picture (besides captions).
// Measured on the reference Shorts in styles/retention-rules.md:
// - <Counter>: an animated number pill (▶ 58,8 mil → 10,5 M, 100 → 62). Every claim with a number shows one.
// - <ProgressCards>: gold "1 ? 2 ? 3 ?" cards that flip to ✓ as each promised item is told (or, with `labels`/`icons`,
//   to a solid yellow card naming the objective: icon + label, "\n" splits a long label in two lines).
// - <NativeComment>: the flat comment sheet of a social app, rising from the bottom.
// All times are in seconds, local to the shot (the Sequence the HUD is placed in).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { fontFamily } from "./font"; // local Montserrat (offline / cloud-safe)

export const GOLD = "#f2c14e";
const ease = Easing.bezier(0.22, 1, 0.36, 1);

const useLocal = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return { t: frame / fps, width, height, s: Math.min(width, height) / 1080 };
};

export type Lang = "es" | "en";

export const formatNumber = (v: number, decimals = 0, lang: Lang = "es") =>
  v.toLocaleString(lang === "es" ? "es-ES" : "en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: Math.abs(v) >= 10000 });

export type CounterProps = {
  from: number; to: number;
  start?: number; end?: number;              // when the number runs (s, local to the shot)
  appear?: number;                           // when the pill pops in (default = start - 0.2)
  decimals?: number; lang?: Lang;
  prefix?: string; suffix?: string;          // e.g. suffix " %" or " M"
  play?: boolean;                            // ▶ icon like a view counter
  x?: number; y?: number;                    // centre, as a fraction of the frame
  size?: number;                             // font size at 1080 px wide
  accent?: string;                           // number colour at the end of the run
  curve?: (k: number) => number;             // custom progress curve 0..1 → 0..1 (e.g. fast then slow)
  label?: string;                            // small caption under the number
};

export const Counter: React.FC<CounterProps> = ({
  from, to, start = 0.2, end = 1.6, appear, decimals = 0, lang = "es", prefix = "", suffix = "", play = false,
  x = 0.5, y = 0.62, size = 120, accent = GOLD, curve, label,
}) => {
  const { t, width, height, s } = useLocal();
  const a = appear ?? Math.max(0, start - 0.2);
  if (t < a) return null;
  const k0 = interpolate(t, [start, end], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const k = curve ? curve(k0) : ease(k0);
  const v = from + (to - from) * k;
  const pop = interpolate(t - a, [0, 0.1, 0.2], [0.6, 1.08, 1], { extrapolateRight: "clamp" });
  const done = interpolate(t, [end, end + 0.12, end + 0.3], [1, 1.12, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const running = t >= start && t <= end + 0.3;
  const color = k0 >= 1 ? accent : "#ffffff";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: width * x, top: height * y, transform: `translate(-50%,-50%) scale(${pop * done})`, textAlign: "center" }}>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 18 * s, padding: `${14 * s}px ${36 * s}px`, borderRadius: 999,
          background: "rgba(14,16,26,0.82)", border: `${3 * s}px solid ${running ? "rgba(255,255,255,0.22)" : accent}`,
          boxShadow: `0 ${10 * s}px ${30 * s}px rgba(0,0,0,0.45)`,
        }}>
          {play ? <svg width={size * 0.42 * s} height={size * 0.48 * s} viewBox="0 0 10 12"><path d="M0 0 L10 6 L0 12 Z" fill={color} /></svg> : null}
          <span style={{ fontFamily, fontWeight: 900, fontSize: size * s, color, letterSpacing: -1, fontVariantNumeric: "tabular-nums", lineHeight: 1, whiteSpace: "nowrap" }}>
            {prefix}{formatNumber(v, decimals, lang)}{suffix}
          </span>
        </div>
        {label ? <div style={{ fontFamily, fontWeight: 700, fontSize: size * 0.26 * s, color: "rgba(255,255,255,0.85)", marginTop: 12 * s, letterSpacing: 3 * s, textTransform: "uppercase", textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}>{label}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

export type ProgressCardsProps = {
  total: number;
  flips?: number[];          // local time (s) at which card i turns into ✓ (omit or Infinity = still "?"); negative = already ✓
  active?: number;           // index of the card being told now (raised + glowing)
  x?: number; y?: number; w?: number;  // centre and total width as fractions of the frame
  appear?: number;
  /** what each card resolves to: shown with its ✓ when it flips (the name of the result, never a full answer) */
  labels?: string[];
  /** optional picture per card, drawn above the label: a key of CARD_ICONS */
  icons?: (keyof typeof CARD_ICONS | CardIcon | undefined)[];
  // solid-yellow style (ep17): used when the icons are CardIcon glyphs (gears/dial/chip/check)
  hide?: number;             // local time (s) at which the row leaves (default: stays)
};

export type CardIcon = "gears" | "dial" | "chip" | "bolt" | "check";
const CardGlyph: React.FC<{ kind: CardIcon; size: number; color: string }> = ({ kind, size, color }) => {
  const st = { stroke: color, strokeWidth: 2.2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const gear = (cx: number, cy: number, r: number, n: number) => {
    const d: string[] = [];
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2; const rr = i % 2 ? r : r * 1.28; d.push(`${i ? "L" : "M"}${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)}`); }
    return <g><path d={d.join(" ") + "Z"} {...st} /><circle cx={cx} cy={cy} r={r * 0.38} {...st} /></g>;
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      {kind === "gears" ? <>{gear(9, 10, 5, 8)}{gear(17, 17, 3.4, 6)}</> : null}
      {kind === "dial" ? <><circle cx={12} cy={13} r={7.5} {...st} /><path d="M12 13 L16.5 8.5" {...st} strokeWidth={2.8} />{[200, 250, 300, 350, 40].map((d) => { const a = (d * Math.PI) / 180; return <path key={d} d={`M${12 + Math.cos(a) * 9.6} ${13 - Math.sin(a) * 9.6} L${12 + Math.cos(a) * 11} ${13 - Math.sin(a) * 11}`} {...st} />; })}</> : null}
      {kind === "chip" ? <><rect x={6} y={6} width={12} height={12} rx={1.5} {...st} /><rect x={9.5} y={9.5} width={5} height={5} {...st} />{[8.5, 12, 15.5].map((v) => <g key={v}><path d={`M${v} 6 V3 M${v} 18 V21 M6 ${v} H3 M18 ${v} H21`} {...st} /></g>)}</> : null}
      {kind === "bolt" ? <path d="M13 2 L5 14 H11 L10 22 L19 9 H13 Z" {...st} /> : null}
      {kind === "check" ? <path d="M4 12.5 L9.5 18 L20 6.5" {...st} strokeWidth={3.2} /> : null}
    </svg>
  );
};


// simple line pictures for the resolved cards (24×24 viewBox, stroked in gold)
export const CARD_ICONS = {
  fan: "M12 12 m-1.6 0 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M12 10.4 C11 6 13 3 16 3.5 C15 6.5 14 8.5 12 10.4 M13.6 12 C18 11 21 13 20.5 16 C17.5 15 15.5 14 13.6 12 M12 13.6 C13 18 11 21 8 20.5 C9 17.5 10 15.5 12 13.6 M10.4 12 C6 13 3 11 3.5 8 C6.5 9 8.5 10 10.4 12",
  wind: "M3 8 H14 a3 3 0 1 0 -3 -3 M3 12 H19 a3 3 0 1 1 -3 3 M3 16 H10",
  bolt: "M13 2 L5 13.5 H11 L10 22 L19 10 H13 Z",
  mountain: "M2 20 L9 7 L13 13 L16 9 L22 20 Z M7.5 9.8 L9 7 L10.6 9.4",
  plane: "M2 13 L10 11 L13 3 H15 L14 11 L21 11.5 a1 1 0 0 1 0 2 L14 14 L15 21 H13 L10 15 L2 14 Z",
  percent: "M6 18 L18 6 M7.5 6 m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M16.5 18 m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0",
  mirror: "M4 8 H20 V14 a2 2 0 0 1 -2 2 H6 a2 2 0 0 1 -2 -2 Z M12 16 V20 M8 11 H16",
  clock: "M12 12 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M12 7 V12 L15.5 14",
  fuel: "M12 3 C9 8 6 11 6 15 a6 6 0 0 0 12 0 C18 11 15 8 12 3 Z",
  letters: "M3 17 L6 7 L9 17 M4 14 H8 M11 7 H14 a2.5 2.5 0 0 1 0 5 H11 Z M11 12 H15 a2.5 2.5 0 0 1 0 5 H11 Z M21 8 a4 4 0 1 0 0 8",
  oil: "M4 14 H16 L20 10 H22 M16 14 V19 H4 V14 M6 14 V11 H12 V14 M21 15 C20.4 16.4 20 17 20 17.6 a1 1 0 0 0 2 0 C22 17 21.6 16.4 21 15 Z",
  user: "M12 8 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M4 21 C4 16 8 14 12 14 C16 14 20 16 20 21",
  flag: "M5 21 V4 M5 4 H17 L15 8 L17 12 H5",
  speaker: "M4 9 H8 L13 5 V19 L8 15 H4 Z M16 9 C17.5 10.5 17.5 13.5 16 15 M18.5 7 C21 9.5 21 14.5 18.5 17",
} as const;

const Check: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#2fbf71" stroke="#0d1410" strokeWidth="1.4" />
    <path d="M6.5 12.5 L10.3 16.2 L17.5 8" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export const ProgressCards: React.FC<ProgressCardsProps> = ({ total, flips = [], active, x = 0.5, y = 0.3, w = 0.62, appear = 0, labels, icons, hide }) => {
  const { t, width, height, s } = useLocal();
  if (t < appear) return null;
  if (hide !== undefined && t > hide + 0.25) return null;
  const cw = (width * w) / (total + (total - 1) * 0.18);
  const solid = !!labels && !!icons?.some((k) => k !== undefined && !(k in CARD_ICONS));
  const ch = cw * (solid ? 1.05 : 1.35);
  const out = hide !== undefined ? interpolate(t, [hide, hide + 0.25], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const pop = interpolate(t - appear, [0, 0.15, 0.3], [0.7, 1.05, 1], { extrapolateRight: "clamp" }) * out;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: width * x, top: height * y, transform: `translate(-50%,-50%) scale(${pop})`, display: "flex", gap: cw * 0.18 }}>
        {Array.from({ length: total }).map((_, i) => {
          const f = flips[i] ?? Infinity;
          // flip: scaleX 1 → 0 → 1 around f, face changes at the midpoint
          const sx = Number.isFinite(f) ? Math.abs(interpolate(t, [f - 0.16, f, f + 0.16], [1, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })) : 1;
          const done = t >= f;
          const isActive = active === i;
          const lift = isActive ? -0.08 * ch : 0;
          const named = solid && done && labels?.[i] !== undefined;
          if (named) {
            const label = labels![i];
            const lines = label.split("\n");
            const fs = Math.min(cw * 0.14, (cw * 0.84) / Math.max(1, Math.max(...lines.map((l) => l.length)) * 0.8));
            return (
              <div key={i} style={{
                width: cw, height: ch, borderRadius: 14 * s, position: "relative", transform: `translateY(${lift}px) scaleX(${Math.max(0.02, sx)}) scale(${isActive ? 1.12 : 1})`,
                background: `linear-gradient(160deg, #ffd86a, ${GOLD} 55%, #d9a22e)`, border: `${4 * s}px solid #fff1b8`,
                boxShadow: `0 0 ${34 * s}px rgba(242,193,78,0.6), 0 ${8 * s}px ${20 * s}px rgba(0,0,0,0.45)`,
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: ch * 0.04,
              }}>
                <div style={{ position: "absolute", top: 8 * s, left: 12 * s, fontFamily, fontWeight: 800, fontSize: cw * 0.13, color: "#1b1a20" }}>{i + 1}</div>
                <CardGlyph kind={(icons?.[i] as CardIcon | undefined) ?? "check"} size={cw * (lines.length > 1 ? 0.36 : 0.44)} color="#1b1a20" />
                <div style={{ fontFamily, fontWeight: 900, fontSize: fs, lineHeight: 1.02, color: "#1b1a20", whiteSpace: "pre", textAlign: "center" }}>{label}</div>
              </div>
            );
          }
          return (
            <div key={i} style={{
              width: cw, height: ch, borderRadius: 14 * s, position: "relative", transform: `translateY(${lift}px) scaleX(${Math.max(0.02, sx)}) scale(${isActive ? 1.12 : 1})`,
              background: "linear-gradient(160deg, #23212a, #121117)", border: `${4 * s}px solid ${GOLD}`,
              boxShadow: isActive ? `0 0 ${40 * s}px rgba(242,193,78,0.55)` : `0 ${8 * s}px ${20 * s}px rgba(0,0,0,0.5)`,
              opacity: done || isActive || active === undefined ? 1 : 0.8,
            }}>
              <div style={{ position: "absolute", top: 10 * s, left: 14 * s, fontFamily, fontWeight: 800, fontSize: cw * 0.2, color: GOLD }}>{i + 1}</div>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily, fontWeight: 900, fontSize: cw * 0.6, color: GOLD }}>
                {done && (labels?.[i] || icons?.[i]) ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: ch * 0.05, padding: `0 ${cw * 0.06}px`, marginTop: ch * 0.06 }}>
                    {icons?.[i] ? <svg width={cw * 0.46} height={cw * 0.46} viewBox="0 0 24 24"><path d={CARD_ICONS[icons[i] as keyof typeof CARD_ICONS]} stroke={GOLD} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}
                    {labels?.[i] ? <div style={{ fontSize: Math.min(cw * 0.2, (cw * 0.84) / (Math.max(4, labels[i].length) * 0.66)), fontWeight: 900, color: "#fff", lineHeight: 1.05, textAlign: "center", letterSpacing: -0.5, whiteSpace: "nowrap" }}>{labels[i]}</div> : null}
                  </div>
                ) : done ? <svg width={cw * 0.5} height={cw * 0.5} viewBox="0 0 24 24"><path d="M4 12.5 L9.5 18 L20 6.5" stroke={GOLD} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg> : "?"}
              </div>
              {done && (labels?.[i] || icons?.[i]) ? <div style={{ position: "absolute", right: -cw * 0.1, bottom: -cw * 0.1, transform: `scale(${interpolate(t, [f, f + 0.12, f + 0.28], [0, 1.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})` }}><Check size={cw * 0.34} /></div> : null}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const AVATAR_COLORS = ["#5b7cfa", "#f27a54", "#3fb68b", "#c264d6", "#e0a83a", "#4bb0d8", "#e25d7b", "#7d8a99"];

export type NativeCommentProps = {
  username: string; question: string; seed?: number; lang?: Lang;
  appear?: number; ago?: string;
  height?: number;   // sheet height as a fraction of the frame
};

export const NativeComment: React.FC<NativeCommentProps> = ({ username, question, seed = 1, lang = "es", appear = 0.1, ago = "1 d", height: hFrac = 0.34 }) => {
  const { t, width, height, s } = useLocal();
  if (t < appear) return null;
  const k = ease(interpolate(t, [appear, appear + 0.35], [0, 1], { extrapolateRight: "clamp" }));
  const sheetH = height * hFrac;
  const av = AVATAR_COLORS[Math.abs(seed) % AVATAR_COLORS.length];
  const L = lang === "es" ? { title: "Comentarios", reply: "Responder" } : { title: "Comments", reply: "Reply" };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${0.35 * k})` }} />
      <div style={{
        position: "absolute", left: 0, right: 0, bottom: 0, height: sheetH, transform: `translateY(${(1 - k) * sheetH}px)`,
        background: "#1c1c21", borderTopLeftRadius: 34 * s, borderTopRightRadius: 34 * s, boxShadow: "0 -10px 40px rgba(0,0,0,0.5)",
        fontFamily, color: "#f2f2f5",
      }}>
        <div style={{ width: 90 * s, height: 9 * s, borderRadius: 9, background: "#4a4a52", margin: `${18 * s}px auto ${16 * s}px` }} />
        <div style={{ textAlign: "center", fontWeight: 700, fontSize: 34 * s }}>{L.title}</div>
        <div style={{ height: 1, background: "#2e2e35", margin: `${22 * s}px 0` }} />
        <div style={{ display: "flex", gap: 24 * s, padding: `0 ${44 * s}px` }}>
          <div style={{ width: 86 * s, height: 86 * s, borderRadius: "50%", background: av, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 40 * s, color: "#fff" }}>
            {username.replace(/[^a-zA-Z]/g, "").charAt(0).toUpperCase() || "?"}
          </div>
          <div>
            <div style={{ fontSize: 28 * s, color: "#a3a3ad", fontWeight: 600 }}>{username} <span style={{ marginLeft: 10 * s }}>{ago}</span></div>
            <div style={{ fontSize: 40 * s, fontWeight: 600, lineHeight: 1.3, marginTop: 8 * s }}>{question}</div>
            <div style={{ fontSize: 27 * s, color: "#8d8d97", fontWeight: 700, marginTop: 14 * s }}>{L.reply}</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
