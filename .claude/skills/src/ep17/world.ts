// ep17 (the servo motor, Short 9:16): looks + camera helpers.
// One world: the maker workshop, with a giant SG90-style micro servo on the front bench (Blender-maquette PBR, no world ink).
import type { CamFx, Look, V3 } from "../engine/Stage";

const base: Look = {
  fog: "#d9cdb8", fogNear: 22, fogFar: 90,
  sun: { pos: [-7, 13, 10], color: "#ffe4bc", intensity: 2.3, shadow: 10 },
  hemi: { sky: "#cfe0ff", ground: "#6a5a7a", intensity: 0.55 },
  ambient: 0.08, exposure: 0.95, aperture: 0.6, vignette: 0.36, saturation: 1.16,
  warm: "#ffc08a", cool: "#5a5ad0", ink: 1, bloom: 0.26, contrast: 1.25, grade: 0.75, grain: 0.008,
  env: 0.36, particles: "dust",
};
export const benchLook: Look = base;
// close-ups of the servo: shallower focus, a touch more bloom for the glowing parts
export const closeLook: Look = { ...base, aperture: 0.66, bloom: 0.34, fogNear: 10, fogFar: 60 };
// x-ray / inside the servo: dark engineering showroom (TechStage), cool rim
export const techLook: Look = {
  ...base, fog: "#06080c", fogNear: 30, fogFar: 120, sun: { pos: [-4, 14, 8], color: "#fff1dc", intensity: 2.6, shadow: 8 },
  hemi: { sky: "#9fb6d8", ground: "#141824", intensity: 0.4 }, rim: { pos: [6, 5, -8], color: "#8fd0ff", intensity: 1.6 },
  vignette: 0.42, grade: 0.35, saturation: 1.08, particles: "none", env: 0.4, bloom: 0.4, aperture: 0.62,
};

export const ramp = (t: number, start: number, end: number) => Math.max(0, Math.min(1, (t - start) / Math.max(0.01, end - start)));
export const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
type CamK = { from: V3; to: V3; lookFrom: V3; lookTo: V3; fov: number; fx?: CamFx[] };
// 9:16 frames are narrow (horizontal fov ≈ 24° at fov 42): every camera is pulled back by DIST along its view line
export const VIEW = { dist: 1.6 };
const away = (p: V3, l: V3): V3 => [l[0] + (p[0] - l[0]) * VIEW.dist, l[1] + (p[1] - l[1]) * VIEW.dist, l[2] + (p[2] - l[2]) * VIEW.dist];
export const cam = (from: V3, look: V3, fov = 40, to: V3 = from, lookTo: V3 = look): CamK => ({ from: away(from, look), to: away(to, lookTo), lookFrom: look, lookTo, fov });
/** dolly in by k of the distance */
export const push = (from: V3, look: V3, k = 0.14, fov = 40) =>
  cam(from, look, fov, [from[0] + (look[0] - from[0]) * k, from[1] + (look[1] - from[1]) * k, from[2] + (look[2] - from[2]) * k], look);
export const punchZoom = (c: CamK, at: number, k = 0.16, shake = 0.6): CamK => ({ ...c, fx: [...(c.fx ?? []), { kind: "punch", at, k, shake }] });
export const whipPan = (c: CamK, at = 0, dir: 1 | -1 = 1, amount = 0.55): CamK => ({ ...c, fx: [...(c.fx ?? []), { kind: "whip", at, dir, amount }] });
