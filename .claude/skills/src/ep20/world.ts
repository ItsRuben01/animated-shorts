// ep20 (los cambios de la bici vs. las marchas de la moto, Short 9:16): same world and looks as ep19 (bright cream street,
// thin ink on the world, soft blue shadows), so the channel keeps one visual identity. Close-ups of real-size parts use
// a slightly wider aperture so the cassette stays sharp and the street melts behind it.
import type { Look } from "../engine/Stage";
import { closeLook as ep19Close, streetLook as ep19Street } from "../ep19/world";

export const streetLook: Look = ep19Street;
export const closeLook: Look = { ...ep19Close, aperture: 0.3, fogNear: 14, fogFar: 90 };
export const macroLook: Look = { ...ep19Close, aperture: 0.38, bloom: 0.2, fogNear: 8, fogFar: 60, particles: "dust", particleCount: 60 };
export { cam, ease, punchZoom, ramp, whipPan } from "../ep19/world";
