// Foto de perfil del canal: personaje meme-fusión con el logo NB en el casco.
// Render: npx remotion still src/index.ts Avatar out/brand/avatar_1.png --props='{"variant":1}'
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { drawToon, Expression, Prop, ToonSpec } from "../engine/draw";

type Variant = {
  bg: string; bg2: string; // fondo plano + centro algo más claro
  spec: ToonSpec;
  face: Expression;
  armR?: "show" | "down" | "point";
  prop?: Prop;
  pickle?: boolean; // pepinillo dibujado en la mano derecha
  logo: "black" | "white";
};

const W = "#f4f4f2";
export const AVATARS: Record<number, Variant> = {
  1: { bg: "#ff7a1a", bg2: "#ffa04d", face: "smirk", logo: "black",
    spec: { hat: "hardhat", hatColor: "#ffd21f", goggles: true, outfit: "overalls", coat: W, denim: "#2f5c9c", face: "smirk" } },
  2: { bg: "#ff7a1a", bg2: "#ffa04d", face: "troll", logo: "black", pickle: true,
    spec: { hat: "hardhat", hatColor: "#ffd21f", goggles: true, outfit: "overalls", coat: W, denim: "#2f5c9c", face: "troll" } },
  3: { bg: "#ffc61a", bg2: "#ffdc66", face: "lol", logo: "black",
    spec: { hat: "hardhat", hatColor: "#e2472b", goggles: true, outfit: "plaid", coat: "#2f5c9c", plaid: "#1c3a66", face: "lol" } },
  4: { bg: "#1f5fbf", bg2: "#3a7ee0", face: "neutral", logo: "black",
    spec: { hat: "hardhat", hatColor: "#f4f4f2", goggles: true, outfit: "labcoat", coat: W, tie: "#e2472b", face: "neutral" } },
};

// Geometría de drawToonMeme (lienzo 768x1024, H = 880): cabeza centrada en (384, ~345), radio ~187.
const CW = 768, CH = 1024;

const drawPickle = (g: CanvasRenderingContext2D, x: number, y: number) => {
  // brazo negro grueso desde el hombro derecho hasta la mano, como los brazos de draw.ts
  g.save();
  g.lineCap = "round"; g.strokeStyle = "#111"; g.lineWidth = 15;
  g.beginPath(); g.moveTo(505, 600); g.quadraticCurveTo(585, 590, x + 8, y + 70); g.stroke();
  g.restore();
  g.save();
  g.translate(x, y);
  g.rotate(0.35);
  const w = 34, h = 92;
  g.beginPath();
  g.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
  g.fillStyle = "#5f9e2f";
  g.fill();
  g.lineWidth = 11; g.strokeStyle = "#111"; g.stroke();
  // banda oscura de cel a la izquierda
  g.save(); g.clip();
  g.fillStyle = "#3f7420"; g.fillRect(-w, -h, w * 0.55, h * 2);
  g.restore();
  // verrugas
  g.fillStyle = "#cfe8a0";
  for (const [px, py] of [[10, -90], [-14, -40], [16, 10], [-8, 60], [12, 105], [-18, -110]]) {
    g.beginPath(); g.arc(px * 0.62, py * 0.62, 5, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  // manopla negra agarrando la base
  g.fillStyle = "#111";
  g.beginPath(); g.ellipse(x + 6, y + 62, 30, 25, 0.3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(x - 20, y + 48, 11, 16, -0.6, 0, Math.PI * 2); g.fill();
};

export const Avatar: React.FC<{ variant?: number; debug?: boolean }> = ({ variant = 1, debug = false }) => {
  const v = AVATARS[variant] ?? AVATARS[1];
  // escala y posición: la cabeza ocupa ~62 % del ancho, centrada algo por encima del medio
  const S = 1.95; // 768 px de lienzo -> 1498 px
  const headCx = 384 * S, headCy = 345 * S;
  const left = 540 - headCx, top = 470 - headCy;
  const helmetY = top + (345 - 187 * 0.92) * S; // zona frontal del casco
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${v.bg2} 0%, ${v.bg} 62%)`, overflow: "hidden" }}>
      <canvas width={CW} height={CH}
        style={{ position: "absolute", left, top, width: CW * S, height: CH * S }}
        ref={(c) => {
          const g = c?.getContext("2d");
          if (!g) return;
          drawToon(g, v.spec, { t: 0.6, face: v.face, armR: v.armR ?? "down", prop: v.prop });
          if (v.pickle) drawPickle(g, 592, 420);
          if (debug) { g.strokeStyle = "red"; g.lineWidth = 3; g.beginPath(); g.arc(384, 345, 187, 0, Math.PI * 2); g.stroke(); }
        }} />
      {/* pegatina redonda sobre la cresta del casco, con el logo NB */}
      <div style={{ position: "absolute", left: 540 - 78, top: helmetY - 52, width: 156, height: 156, borderRadius: "50%",
        background: "#f7f5f0", border: "9px solid #111", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center",
        boxShadow: "inset -14px 0 0 rgba(0,0,0,0.10)" }}>
        <Img src={staticFile(`brand/nb_logo_${v.logo}.png`)} style={{ width: 92 }} />
      </div>
    </AbsoluteFill>
  );
};
