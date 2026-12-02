// Visual test of kit v2 (cel world + world ink): `npx remotion still src/index.ts KitTest out/stills/kit.png --props='{"view":1}'`
// view 1: cars on the town road + a character (must look exactly as before) · 2: workshop + F1 + open bonnet
// view 3: aircraft in the sky · 4: canyon road + bridge · 5: ship at sea
import React from "react";
import { Stage } from "./Stage";
import type { Look } from "./Stage";
import { Toon } from "./Toon";
import { MEME_CAST } from "./CastSheet";
import { Aircraft, Car, CanyonEnv, F1, SeaEnv, Ship, SkyEnv, TownEnv, WorkshopEnv } from "./kit2";

export const dayLook: Look = {
  fog: "#f3ead9", fogNear: 110, fogFar: 380,
  sun: { pos: [-14, 22, 12], color: "#fff4e0", intensity: 2.4, shadow: 26 },
  hemi: { sky: "#cfe6ff", ground: "#c9b58e", intensity: 1.25 },
  ambient: 0.35, exposure: 1.05, aperture: 0.18, vignette: 0.18, saturation: 1.25,
  warm: "#ffd0a0", cool: "#7f8fe0", ink: 1, bloom: 0.12, contrast: 1.08, grade: 0.2, grain: 0.004,
  worldInk: 1, worldInkWidth: 1.6,
};
const cam = (from: [number, number, number], look: [number, number, number], fov = 40) => ({ from, to: from, lookFrom: look, lookTo: look, fov });

export const KitTest: React.FC<{ view?: number }> = ({ view = 1 }) => {
  if (view === 2) return (
    <Stage look={{ ...dayLook, fog: "#e9e2d3", fogNear: 30, fogFar: 90, sun: { pos: [-6, 14, 12], color: "#fff4e0", intensity: 2.0, shadow: 16 } }} dur={60} cam={cam([5.5, 3.2, 8.5], [0, 1.0, 0])}>
      <WorkshopEnv />
      <F1 pos={[-0.6, 0, 0.4]} rotY={0.3} />
      <Car model="bmw" color="#c3c8d0" pos={[4.2, 0, -3.6]} rotY={-0.5} hood={1} />
      <Toon spec={MEME_CAST.mechanic} pos={[2.6, 0, 1.2]} h={2.4} pose={{ armR: "point", look: -0.6 }} />
    </Stage>
  );
  if (view === 3) return (
    <Stage look={{ ...dayLook, fog: "#d8ecfb", fogNear: 120, fogFar: 380 }} dur={60} cam={cam([9, 2.5, 15], [0, 0, 0])}>
      <SkyEnv />
      <Aircraft kind="bomber" pos={[0, 0, 0]} rot={[0.05, -0.3, 0.04]} color="#b9c0c8" />
      <Aircraft kind="fighter" pos={[-7, 3, 6]} rot={[0, -0.3, -0.1]} color="#7d8a62" accent="#c0392b" />
    </Stage>
  );
  if (view === 4) return (
    <Stage look={dayLook} dur={60} cam={cam([6, 3.6, 13], [0, 2.2, 0])}>
      <CanyonEnv />
      <Car model="911" color="#e0a62a" pos={[0, 0, 1.5]} rotY={0.2} />
    </Stage>
  );
  if (view === 6) return (
    <Stage look={dayLook} dur={60} cam={cam([4.6, 1.7, 6.2], [0.2, 0.75, 0.6], 38)}>
      <TownEnv />
      <Car model="911" color="#e0a62a" pos={[-1.6, 0, 1.2]} rotY={0.55} />
      <Car model="bmw" color="#c3c8d0" pos={[2.4, 0, -1.4]} rotY={-0.35} />
    </Stage>
  );
  if (view === 5) return (
    <Stage look={{ ...dayLook, fog: "#fdf0dc", fogNear: 60, fogFar: 320 }} dur={60} cam={cam([10, 4, 20], [0, 2, 0])}>
      <SeaEnv />
      <Ship pos={[0, 0, 0]} />
    </Stage>
  );
  return (
    <Stage look={dayLook} dur={60} cam={cam([6.5, 2.6, 10.5], [0, 1.0, -1])}>
      <TownEnv />
      <Car model="bmw" color="#c3c8d0" pos={[-2.6, 0, 1.6]} rotY={0.25} />
      <Car model="hatch" color="#c0392b" pos={[3.2, 0, -1.8]} rotY={0.25} />
      <Car model="jetfire" color="#6e2228" pos={[9, 0, 1.6]} rotY={0.25} />
      <Toon spec={MEME_CAST.mechanic} pos={[0.6, 0.16, 4.6]} h={2.4} pose={{ armR: "wave", look: -0.3 }} />
    </Stage>
  );
};
