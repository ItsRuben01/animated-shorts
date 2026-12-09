// ep19 (el coche que se carga mientras frena, Short 9:16): looks + camera helpers.
// One world: a town street with a traffic light. The red car comes apart into a plank on wheels and is rebuilt
// piece by piece; the inside views (motor, chassis) happen on the dark TechStage.
import type { CamFx, Look, V3 } from "../engine/Stage";

// Measured on the reference (styles/sabiooesp.md): high-key warm daylight, cream paving (#fce0c5), cream walls (#fdf0d0),
// soft low-contrast shadows, almost no vignette. Realistic PBR materials, no cartoon characters.
// Illustrated look measured on the reference: flat bright daylight, low contrast, soft bluish shadows, thin dark outlines
// on the whole world (worldInk), almost no depth blur.
const base: Look = {
  envKind: "sky", fog: "#f6ead8", fogNear: 40, fogFar: 160,
  sun: { pos: [-9, 18, 12], color: "#fff4e2", intensity: 2.2, shadow: 14 },
  hemi: { sky: "#e6eeff", ground: "#b9a6c8", intensity: 0.95 },
  ambient: 0.22, exposure: 1.16, aperture: 0.18, vignette: 0.06, saturation: 1.12,
  warm: "#ffd8b0", cool: "#9aa6e8", ink: 1, worldInk: 1, bloom: 0.1, contrast: 0.96, grade: 0.45, grain: 0.0,
  env: 0.35, particles: "none", softShadow: 10,
};
export const streetLook: Look = base;
export const closeLook: Look = { ...base, aperture: 0.26, bloom: 0.16, fogNear: 20, fogFar: 100 };
export const techLook: Look = {
  ...base, envKind: "room", fog: "#06080c", fogNear: 30, fogFar: 120, sun: { pos: [-4, 14, 8], color: "#fff1dc", intensity: 2.6, shadow: 8 },
  hemi: { sky: "#9fb6d8", ground: "#141824", intensity: 0.42 }, rim: { pos: [6, 5, -8], color: "#8fd0ff", intensity: 1.6 },
  vignette: 0.3, grade: 0.35, saturation: 1.08, env: 0.45, bloom: 0.4, aperture: 0.55, contrast: 1.12, exposure: 1.06,
};

export const ramp = (t: number, start: number, end: number) => Math.max(0, Math.min(1, (t - start) / Math.max(0.01, end - start)));
export const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
type CamK = { from: V3; to: V3; lookFrom: V3; lookTo: V3; fov: number; fx?: CamFx[] };
// 9:16 frames are narrow: every camera is pulled back by DIST along its view line
export const VIEW = { dist: 1.35 };  // closer than ep17: the reference keeps its subjects big in frame
const away = (p: V3, l: V3): V3 => [l[0] + (p[0] - l[0]) * VIEW.dist, l[1] + (p[1] - l[1]) * VIEW.dist, l[2] + (p[2] - l[2]) * VIEW.dist];
export const cam = (from: V3, look: V3, fov = 40, to: V3 = from, lookTo: V3 = look): CamK => ({ from: away(from, look), to: away(to, lookTo), lookFrom: look, lookTo, fov });
export const punchZoom = (c: CamK, at: number, k = 0.16, shake = 0.6): CamK => ({ ...c, fx: [...(c.fx ?? []), { kind: "punch", at, k, shake }] });
export const whipPan = (c: CamK, at = 0, dir: 1 | -1 = 1, amount = 0.55): CamK => ({ ...c, fx: [...(c.fx ?? []), { kind: "whip", at, dir, amount }] });
