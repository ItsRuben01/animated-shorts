// ep16 (turbo long documentary, 16:9): looks + camera helpers.
// One world: a big workshop hangar with a giant cut-away turbo, plus a "room" per chapter
// (engine bench · Pikes Peak · the 1926 liner · the WWII sky · the 70s garage · the F1 pit · today's street).
import type { Look, V3 } from "../engine/Stage";

// kit v2 daylight comic world: cel shading + world ink, warm sun, bright sky (characters untouched)
const dayLook: Look = {
  fog: "#f3ead9", fogNear: 110, fogFar: 380,
  sun: { pos: [-14, 22, 12], color: "#fff4e0", intensity: 2.4, shadow: 26 },
  hemi: { sky: "#cfe6ff", ground: "#c9b58e", intensity: 1.25 },
  ambient: 0.35, exposure: 1.05, aperture: 0.18, vignette: 0.18, saturation: 1.25,
  warm: "#ffd0a0", cool: "#7f8fe0", ink: 1, bloom: 0.12, contrast: 1.08, grade: 0.2, grain: 0.004,
  worldInk: 1, worldInkWidth: 1.6,
};
// the workshop (turbo hero, engine bench): daylight through the windows, short fog, a little more depth of field
export const studioLook: Look = { ...dayLook, fog: "#e9e2d3", fogNear: 30, fogFar: 90, sun: { pos: [-6, 14, 12], color: "#fff4e0", intensity: 2.0, shadow: 16 }, aperture: 0.3 };
// glowing-turbine close-ups: same workshop, a touch more bloom so the red heat reads
export const glowLook: Look = { ...studioLook, bloom: 0.3, aperture: 0.4 };
export const mountainLook: Look = { ...dayLook, fog: "#e8eef6", sun: { pos: [14, 22, 10], color: "#fff8ec", intensity: 2.4, shadow: 30 } };
export const seaLook: Look = { ...dayLook, fog: "#fdf0dc", fogNear: 60, fogFar: 320, sun: { pos: [-14, 20, 12], color: "#fff4e0", intensity: 2.4, shadow: 30 } };
export const skyLook: Look = { ...dayLook, fog: "#d8ecfb", fogNear: 120, fogFar: 380 };
export const seventiesLook: Look = { ...studioLook, sun: { pos: [10, 14, 12], color: "#ffdcaa", intensity: 2.0, shadow: 16 }, warm: "#ffb070", grade: 0.3 };
export const pitLook: Look = { ...dayLook, sun: { pos: [-12, 18, 12], color: "#fff4e0", intensity: 2.4, shadow: 24 } };
export const streetLook: Look = { ...dayLook, sun: { pos: [12, 18, 14], color: "#fff4e0", intensity: 2.4, shadow: 24 } };
export const paperLook: Look = { ...studioLook, sun: { pos: [-5, 12, 9], color: "#ffe6bc", intensity: 2.0, shadow: 12 }, aperture: 0.45, warm: "#ffb070" };
export const hangarLook: Look = studioLook;

export const ramp = (t: number, start: number, end: number) => Math.max(0, Math.min(1, (t - start) / Math.max(0.01, end - start)));
export const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
// the 9:16 Shorts reuse the 16:9 cameras with a wider field of view (set by the top-level composition)
export const VIEW = { fovK: 1 };
export const cam = (from: V3, look: V3, fov = 40, to: V3 = from, lookTo: V3 = look) => ({ from, to, lookFrom: look, lookTo, fov: fov * VIEW.fovK });
// 16:9 helpers (fov 40). `push`: dolly in by `k` of the distance; `orbit`: slide sideways by `dx`.
export const push = (from: V3, look: V3, k = 0.14, fov = 40) =>
  cam(from, look, fov, [from[0] + (look[0] - from[0]) * k, from[1] + (look[1] - from[1]) * k, from[2] + (look[2] - from[2]) * k], look);
export const orbit = (from: V3, look: V3, dx = 1.2, fov = 40) => cam(from, look, fov, [from[0] + dx, from[1], from[2] - Math.abs(dx) * 0.15], look);
