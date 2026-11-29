// ep7 long reuses the ep7 factory looks + a desert look for the history chapter.
import type { Look, V3 } from "../engine/Stage";
export { factoryLook, closeLook, xrayLook, warmLook, studioLook } from "../ep7/world";
export const desertLook: Look = {
  fog: "#f2d8b0", fogNear: 20, fogFar: 80,
  sun: { pos: [10, 14, 10], color: "#ffe0a8", intensity: 2.6, shadow: 30 },
  hemi: { sky: "#fff0d8", ground: "#5a4a8a", intensity: 1.0 },
  ambient: 0.22, exposure: 1.1, aperture: 0.4, vignette: 0.42, saturation: 1.1,
  warm: "#ff9a50", cool: "#5a4fd0", ink: 1, bloom: 0.3,
};
export const seaLook: Look = {
  fog: "#cfe4f2", fogNear: 25, fogFar: 110,
  sun: { pos: [-14, 20, 12], color: "#fff4e0", intensity: 2.6, shadow: 40 },
  hemi: { sky: "#dcecff", ground: "#3e4488", intensity: 1.05 },
  ambient: 0.2, exposure: 1.12, aperture: 0.38, vignette: 0.34, saturation: 1.12,
  warm: "#ffb070", cool: "#5a4fd0", ink: 1,
};
export const microLook: Look = {
  fog: "#2f4a5a", fogNear: 10, fogFar: 40,
  sun: { pos: [-5, 10, 10], color: "#e8fff0", intensity: 2.2, shadow: 10 },
  hemi: { sky: "#a8e0c8", ground: "#2e2c6a", intensity: 0.95 },
  ambient: 0.24, exposure: 1.14, aperture: 0.5, vignette: 0.45, saturation: 1.12,
  warm: "#ffb070", cool: "#5a4fd0", ink: 1, bloom: 0.34,
};
export const kitchenLook: Look = {
  fog: "#f0e2cc", fogNear: 10, fogFar: 40,
  sun: { pos: [-6, 12, 12], color: "#ffe8c8", intensity: 2.5, shadow: 18 },
  hemi: { sky: "#fff2dc", ground: "#4a3f7a", intensity: 1.05 },
  ambient: 0.22, exposure: 1.14, aperture: 0.5, vignette: 0.42, saturation: 1.1,
  warm: "#ff9a50", cool: "#5a4fd0", ink: 1,
};
export const ramp = (t: number, start: number, end: number) => Math.max(0, Math.min(1, (t - start) / Math.max(0.01, end - start)));
export const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
export const cam = (from: V3, look: V3, fov = 40, to: V3 = from, lookTo: V3 = look) => ({ from, to, lookFrom: look, lookTo, fov });
