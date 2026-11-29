// Banner de YouTube (2560x1440). Zona segura visible en todos los dispositivos: 1546x423 centrada.
// Escritorio muestra la franja 2560x423 central; TV muestra todo.
// Render: npx remotion still src/index.ts Banner out/brand/banner_es.png --props='{"lang":"es"}'
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { drawToon, Expression, Prop, ToonSpec } from "../engine/draw";
import { AVATARS } from "./Avatar";

const W = "#f4f4f2";
const INK = "#16131a";
const SAFE = { x: 507, y: 508, w: 1546, h: 423 };
const BAND = { y: 508, h: 423 }; // franja visible en escritorio

const TEXT = {
  es: { title: "¿CÓMO SE HACE?", sub: "Fábricas e ingeniería en dibujos animados", tag: "Procesos reales · con humor · en menos de 1 minuto" },
  en: { title: "HOW IS IT MADE?", sub: "Factories and engineering, in cartoons", tag: "Real processes · with humor · in under a minute" },
};

// Personaje dibujado con draw.ts. (hx, hy) = centro de la cabeza en el banner; r = radio de la cabeza en px.
const Toon: React.FC<{ spec: ToonSpec; face: Expression; hx: number; hy: number; r: number; armR?: any; armL?: any; prop?: Prop; flip?: boolean; logo?: boolean }> =
  ({ spec, face, hx, hy, r, armR = "down", armL = "down", prop, flip, logo }) => {
    const S = r / 187; // radio de cabeza en el lienzo 768x1024 ≈ 187
    const left = hx - 384 * S, top = hy - 345 * S;
    return (
      <>
        <canvas width={768} height={1024}
          style={{ position: "absolute", left, top, width: 768 * S, height: 1024 * S, transform: flip ? "scaleX(-1)" : undefined }}
          ref={(c) => { const g = c?.getContext("2d"); if (g) drawToon(g, spec, { t: 0.6, face, armR, armL, prop }); }} />
        {logo && (
          <div style={{ position: "absolute", left: hx - 0.42 * r, top: hy - 1.30 * r, width: 0.84 * r, height: 0.84 * r, borderRadius: "50%",
            background: "#f7f5f0", border: `${0.05 * r}px solid #111`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Img src={staticFile("brand/nb_logo_black.png")} style={{ width: 0.5 * r }} />
          </div>
        )}
      </>
    );
  };

// Objetos de la cinta transportadora
const Item: React.FC<{ kind: "pickle" | "sausage" | "gear" | "bolt"; x: number; y: number; s?: number }> = ({ kind, x, y, s = 1 }) => {
  const st = { position: "absolute" as const, left: x, top: y, transform: `scale(${s})`, transformOrigin: "bottom center" };
  if (kind === "pickle") return (
    <svg style={st} width="150" height="80" viewBox="0 0 150 80"><ellipse cx="75" cy="42" rx="66" ry="30" fill="#5f9e2f" stroke={INK} strokeWidth="8" />
      <path d="M15 42 A60 26 0 0 0 135 42" fill="none" stroke="#3f7420" strokeWidth="10" opacity=".6" />
      {[30, 55, 80, 105].map((cx, i) => <circle key={i} cx={cx} cy={i % 2 ? 34 : 46} r="5" fill="#cfe8a0" />)}</svg>);
  if (kind === "sausage") return (
    <svg style={st} width="170" height="80" viewBox="0 0 170 80"><rect x="8" y="14" width="154" height="54" rx="27" fill="#c8553d" stroke={INK} strokeWidth="8" />
      <rect x="20" y="22" width="120" height="10" rx="5" fill="#e98a6e" /></svg>);
  if (kind === "gear") return (
    <svg style={st} width="100" height="100" viewBox="-50 -50 100 100">
      {Array.from({ length: 8 }).map((_, i) => <rect key={i} x="-9" y="-48" width="18" height="22" rx="3" fill="#9aa3ad" stroke={INK} strokeWidth="6" transform={`rotate(${i * 45})`} />)}
      <circle r="32" fill="#9aa3ad" stroke={INK} strokeWidth="7" /><circle r="11" fill="#e7e2d8" stroke={INK} strokeWidth="6" /></svg>);
  return (
    <svg style={st} width="70" height="110" viewBox="0 0 70 110"><rect x="25" y="34" width="20" height="70" rx="4" fill="#b9c0c8" stroke={INK} strokeWidth="6" />
      <polygon points="5,12 35,2 65,12 65,34 5,34" fill="#9aa3ad" stroke={INK} strokeWidth="6" strokeLinejoin="round" /></svg>);
};

export const Banner: React.FC<{ lang?: "es" | "en"; guides?: boolean }> = ({ lang = "es", guides = false }) => {
  const t = TEXT[lang];
  const hero = AVATARS[1];
  const beltY = 846; // cinta en el borde inferior de la franja visible
  const items: { k: "pickle" | "sausage" | "gear" | "bolt"; x: number }[] = [
    { k: "gear", x: 30 }, { k: "pickle", x: 470 }, { k: "bolt", x: 2060 }, { k: "sausage", x: 1830 }, { k: "gear", x: 2430 },
  ];
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, #ffa04d 0%, #ff7a1a 55%, #e8620c 100%)`, overflow: "hidden" }}>
      {/* trama de puntos sutil */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.16) 3px, transparent 3.5px)", backgroundSize: "44px 44px" }} />

      {/* cinta transportadora a lo ancho */}
      <div style={{ position: "absolute", left: -20, top: beltY, width: 2600, height: 46, background: "#3b3f46", border: `8px solid ${INK}`, borderRadius: 23 }} />
      <div style={{ position: "absolute", left: 0, top: beltY + 13, width: 2560, height: 4, backgroundImage: "repeating-linear-gradient(90deg,#6b717a 0 40px,transparent 40px 80px)" }} />
      {Array.from({ length: 33 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: 10 + i * 80, top: beltY + 46, width: 34, height: 34, borderRadius: "50%", background: "#9aa3ad", border: `7px solid ${INK}` }} />
      ))}
      {items.map((it, i) => <Item key={i} kind={it.k} x={it.x} y={beltY - (it.k === "gear" ? 92 : it.k === "bolt" ? 104 : 74)} />)}

      {/* personajes laterales (solo escritorio/TV) */}
      <Toon spec={{ hat: "hardhat", hatColor: "#e2472b", outfit: "plaid", coat: "#2f5c9c", plaid: "#1c3a66", face: "lol" }} face="lol"
        hx={290} hy={BAND.y + 130} r={95} armR="point" />
      <Toon spec={{ hat: "none", hair: "#6b4426", hairline: "mop", outfit: "labcoat", coat: W, tie: "#e2472b", face: "skeptical" }} face="skeptical"
        hx={2250} hy={BAND.y + 130} r={95} armR="hips" armL="hips" />

      {/* protagonista: el mismo de la foto de perfil */}
      <Toon spec={hero.spec} face={hero.face} hx={SAFE.x + 250} hy={SAFE.y + 180} r={140} logo />

      {/* texto dentro de la zona segura */}
      <div style={{ position: "absolute", left: SAFE.x + 460, top: SAFE.y + 34, width: 1080, fontFamily: "Inter Display, Inter, sans-serif", color: INK }}>
        <div style={{ fontWeight: 900, fontSize: 124, lineHeight: 1, letterSpacing: -3, whiteSpace: "nowrap", color: "#fff",
          WebkitTextStroke: `12px ${INK}`, paintOrder: "stroke fill", textShadow: `0 9px 0 ${INK}` }}>{t.title}</div>
        <div style={{ marginTop: 22, fontWeight: 800, fontSize: 48, lineHeight: 1.05, whiteSpace: "nowrap" }}>{t.sub}</div>
        <div style={{ marginTop: 16, display: "inline-block", fontWeight: 700, fontSize: 32, whiteSpace: "nowrap", background: INK, color: "#ffd21f", padding: "10px 22px", borderRadius: 14 }}>{t.tag}</div>
      </div>

      {guides && (<>
        <div style={{ position: "absolute", left: 0, top: BAND.y, width: 2560, height: BAND.h, outline: "4px dashed #00e" }} />
        <div style={{ position: "absolute", left: SAFE.x, top: SAFE.y, width: SAFE.w, height: SAFE.h, outline: "4px dashed red" }} />
      </>)}
    </AbsoluteFill>
  );
};
