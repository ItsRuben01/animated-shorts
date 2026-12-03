// ep16 (turbo long documentary, 16:9): looks + camera helpers.
// One world: a big workshop hangar with a giant cut-away turbo, plus a "room" per chapter
// (engine bench · Pikes Peak · the 1926 liner · the WWII sky · the 70s garage · the F1 pit · today's street).
import type { CamFx, Look, V3 } from "../engine/Stage";

// Blender/Eevee maquette world (engine 2026-12): stylized PBR + procedural surfaces, NO world ink, warm key,
// indigo bounce, soft shadows, dust motes and a real depth of field on the subject. Characters untouched (ink on).
const dayLook: Look = {
  fog: "#efe3cf", fogNear: 60, fogFar: 260,
  sun: { pos: [-14, 22, 12], color: "#ffe6c2", intensity: 2.8, shadow: 18 },
  hemi: { sky: "#cfe0ff", ground: "#7a6a5a", intensity: 0.55 },
  ambient: 0.08, exposure: 0.92, aperture: 0.55, vignette: 0.34, saturation: 1.18,
  warm: "#ffc08a", cool: "#5a5ad0", ink: 1, bloom: 0.2, contrast: 1.26, grade: 0.75, grain: 0.008,
  env: 0.3, particles: "dust",
};
// the workshop (turbo hero, engine bench): daylight through the windows, short fog, a little more depth of field
export const studioLook: Look = { ...dayLook, fog: "#d9cdb8", fogNear: 28, fogFar: 120, sun: { pos: [-7, 13, 10], color: "#ffe4bc", intensity: 2.3, shadow: 12 }, aperture: 0.62 };
// glowing-turbine close-ups: same workshop, a touch more bloom so the red heat reads
export const glowLook: Look = { ...studioLook, bloom: 0.42, aperture: 0.62, particles: "sparks" };
export const mountainLook: Look = { ...dayLook, envKind: "sky", cool: "#6f8cb8", grade: 0.5, saturation: 1.08, fog: "#e8eef6", sun: { pos: [14, 22, 10], color: "#fff8ec", intensity: 2.4, shadow: 30 } };
export const seaLook: Look = { ...dayLook, envKind: "sky", cool: "#6f8cb8", grade: 0.5, saturation: 1.08, fog: "#e4edf5", fogNear: 60, fogFar: 320, sun: { pos: [-14, 20, 12], color: "#fff4e0", intensity: 2.4, shadow: 30 } };
export const skyLook: Look = { ...dayLook, envKind: "sky", cool: "#6f8cb8", warm: "#ffd8a8", grade: 0.4, saturation: 1.14, exposure: 0.88, fog: "#b9d2ec", fogNear: 160, fogFar: 520 };
export const seventiesLook: Look = { ...studioLook, sun: { pos: [10, 14, 12], color: "#ffdcaa", intensity: 2.0, shadow: 16 }, warm: "#ffb070", grade: 0.3 };
export const pitLook: Look = { ...dayLook, envKind: "sky", cool: "#6f8cb8", grade: 0.5, fog: "#e6edf3", sun: { pos: [-12, 18, 12], color: "#fff4e0", intensity: 2.4, shadow: 24 } };
export const streetLook: Look = { ...dayLook, envKind: "sky", cool: "#6f8cb8", grade: 0.5, fog: "#e6edf3", sun: { pos: [12, 18, 14], color: "#fff4e0", intensity: 2.4, shadow: 24 } };
export const paperLook: Look = { ...studioLook, sun: { pos: [-5, 12, 9], color: "#ffe6bc", intensity: 2.2, shadow: 10 }, aperture: 0.6, warm: "#ffb070" };
export const hangarLook: Look = studioLook;

export const ramp = (t: number, start: number, end: number) => Math.max(0, Math.min(1, (t - start) / Math.max(0.01, end - start)));
export const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
// the 9:16 Shorts reuse the 16:9 cameras with a wider field of view (set by the top-level composition)
export const VIEW = { fovK: 1 };
export const cam = (from: V3, look: V3, fov = 40, to: V3 = from, lookTo: V3 = look): { from: V3; to: V3; lookFrom: V3; lookTo: V3; fov: number; fx?: CamFx[] } => ({ from, to, lookFrom: look, lookTo, fov: fov * VIEW.fovK });
// 16:9 helpers (fov 40). `push`: dolly in by `k` of the distance; `orbit`: slide sideways by `dx`.
export const push = (from: V3, look: V3, k = 0.14, fov = 40) =>
  cam(from, look, fov, [from[0] + (look[0] - from[0]) * k, from[1] + (look[1] - from[1]) * k, from[2] + (look[2] - from[2]) * k], look);
export const orbit = (from: V3, look: V3, dx = 1.2, fov = 40) => cam(from, look, fov, [from[0] + dx, from[1], from[2] - Math.abs(dx) * 0.15], look);
// impact moves on top of any camera: `punchZoom` (zoom-in hit at `at` s, overshoots and settles, k = fov reduction)
// and `whipPan` (the shot arrives with a fast pan from one side that springs onto the framing); 12-frame damped springs
type CamK = ReturnType<typeof cam>;
export const punchZoom = (c: CamK, at: number, k = 0.16, shake = 0.6): CamK => ({ ...c, fx: [...(c.fx ?? []), { kind: "punch", at, k, shake }] });
export const whipPan = (c: CamK, at = 0, dir: 1 | -1 = 1, amount = 0.55): CamK => ({ ...c, fx: [...(c.fx ?? []), { kind: "whip", at, dir, amount }] });
// dark engineering showroom (TechStage): cool rim, warm key from above, no fog haze, no dust, high contrast
export const techLook: Look = { ...studioLook, fog: "#030405", fogNear: 40, fogFar: 140, sun: { pos: [-4, 14, 8], color: "#fff1dc", intensity: 2.6, shadow: 10 },
  hemi: { sky: "#9fb6d8", ground: "#0a0c10", intensity: 0.32 }, rim: { pos: [6, 5, -8], color: "#8fd0ff", intensity: 1.6 }, vignette: 0.42, grade: 0.35, saturation: 1.05, particles: "none", env: 0.36 };
