// ep16 (turbo long documentary, 16:9): looks + camera helpers.
// One world: a big workshop hangar with a giant cut-away turbo, plus a "room" per chapter
// (engine bench · Pikes Peak · the 1926 liner · the WWII sky · the 70s garage · the F1 pit · today's street).
import type { Look, V3 } from "../engine/Stage";

// warm workshop light, violet-blue shadows (never black)
export const hangarLook: Look = {
  fog: "#3c4170", fogNear: 16, fogFar: 60,
  sun: { pos: [-8, 16, 12], color: "#ffe9cc", intensity: 2.3, shadow: 22 },
  hemi: { sky: "#b9c3f0", ground: "#38377a", intensity: 0.95 },
  ambient: 0.22, exposure: 1.12, aperture: 0.48, vignette: 0.4, saturation: 1.08,
  warm: "#ffb070", cool: "#5a4fd0", ink: 1, bloom: 0.34, contrast: 1.16,
};
// product-render studio (dark cyclorama, glossy floor, rim lights) for the turbo / engine hero shots
export const studioLook: Look = {
  fog: "#0d1019", fogNear: 18, fogFar: 60,
  sun: { pos: [-6, 14, 10], color: "#fff2e0", intensity: 1.7, shadow: 10 },
  hemi: { sky: "#7f8fc8", ground: "#1a1a3a", intensity: 0.55 },
  ambient: 0.14, exposure: 1.12, aperture: 0.5, vignette: 0.5, saturation: 1.06,
  warm: "#ffb070", cool: "#4f6fd0", ink: 1, bloom: 0.42, contrast: 1.18,
};
// the glowing-turbine close-ups: the same studio, a little darker so the red glow carries the frame
export const glowLook: Look = { ...studioLook, sun: { pos: [-6, 12, 10], color: "#ffe2c0", intensity: 1.3, shadow: 8 }, aperture: 0.6, bloom: 0.55, vignette: 0.55 };
export const mountainLook: Look = {
  fog: "#d8e6f4", fogNear: 30, fogFar: 140,
  sun: { pos: [14, 22, 10], color: "#fff4e0", intensity: 2.7, shadow: 40 },
  hemi: { sky: "#dcecff", ground: "#4a4a8c", intensity: 1.05 },
  ambient: 0.2, exposure: 1.12, aperture: 0.36, vignette: 0.34, saturation: 1.1,
  warm: "#ffb070", cool: "#5a4fd0", ink: 1,
};
export const seaLook: Look = {
  fog: "#cfe4f2", fogNear: 25, fogFar: 110,
  sun: { pos: [-14, 20, 12], color: "#fff4e0", intensity: 2.6, shadow: 40 },
  hemi: { sky: "#dcecff", ground: "#3e4488", intensity: 1.05 },
  ambient: 0.2, exposure: 1.12, aperture: 0.38, vignette: 0.34, saturation: 1.12,
  warm: "#ffb070", cool: "#5a4fd0", ink: 1,
};
export const skyLook: Look = {
  fog: "#9ec2ea", fogNear: 30, fogFar: 160,
  sun: { pos: [10, 24, 14], color: "#fff6e4", intensity: 2.8, shadow: 40 },
  hemi: { sky: "#e4f0ff", ground: "#5a64a8", intensity: 1.1 },
  ambient: 0.22, exposure: 1.1, aperture: 0.3, vignette: 0.32, saturation: 1.12,
  warm: "#ffb070", cool: "#5a4fd0", ink: 1,
};
export const seventiesLook: Look = {
  fog: "#e8d0b0", fogNear: 20, fogFar: 80,
  sun: { pos: [10, 14, 12], color: "#ffd9a8", intensity: 2.6, shadow: 30 },
  hemi: { sky: "#ffeccc", ground: "#5a4688", intensity: 1.0 },
  ambient: 0.22, exposure: 1.12, aperture: 0.42, vignette: 0.42, saturation: 1.14,
  warm: "#ff9a50", cool: "#5a4fd0", ink: 1, bloom: 0.3,
};
export const pitLook: Look = {
  fog: "#d6dce8", fogNear: 22, fogFar: 90,
  sun: { pos: [-12, 18, 12], color: "#fff0dc", intensity: 2.7, shadow: 34 },
  hemi: { sky: "#e6eeff", ground: "#45468a", intensity: 1.05 },
  ambient: 0.2, exposure: 1.12, aperture: 0.4, vignette: 0.36, saturation: 1.14,
  warm: "#ffb070", cool: "#5a4fd0", ink: 1,
};
export const streetLook: Look = {
  fog: "#d9e4f0", fogNear: 22, fogFar: 90,
  sun: { pos: [12, 18, 14], color: "#fff2dc", intensity: 2.6, shadow: 34 },
  hemi: { sky: "#e3eeff", ground: "#45468a", intensity: 1.05 },
  ambient: 0.2, exposure: 1.12, aperture: 0.44, vignette: 0.36, saturation: 1.1,
  warm: "#ffb070", cool: "#5a4fd0", ink: 1,
};
// old documents / the 1905 patent: warm paper light
export const paperLook: Look = {
  ...hangarLook,
  fog: "#5a4a6a", fogNear: 10, fogFar: 40,
  sun: { pos: [-5, 12, 9], color: "#ffe2b0", intensity: 2.2, shadow: 10 },
  aperture: 0.58, warm: "#ff9a50", saturation: 1.0,
};

export const ramp = (t: number, start: number, end: number) => Math.max(0, Math.min(1, (t - start) / Math.max(0.01, end - start)));
export const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
// the 9:16 Shorts reuse the 16:9 cameras with a wider field of view (set by the top-level composition)
export const VIEW = { fovK: 1 };
export const cam = (from: V3, look: V3, fov = 40, to: V3 = from, lookTo: V3 = look) => ({ from, to, lookFrom: look, lookTo, fov: fov * VIEW.fovK });
// 16:9 helpers (fov 40). `push`: dolly in by `k` of the distance; `orbit`: slide sideways by `dx`.
export const push = (from: V3, look: V3, k = 0.14, fov = 40) =>
  cam(from, look, fov, [from[0] + (look[0] - from[0]) * k, from[1] + (look[1] - from[1]) * k, from[2] + (look[2] - from[2]) * k], look);
export const orbit = (from: V3, look: V3, dx = 1.2, fov = 40) => cam(from, look, fov, [from[0] + dx, from[1], from[2] - Math.abs(dx) * 0.15], look);
