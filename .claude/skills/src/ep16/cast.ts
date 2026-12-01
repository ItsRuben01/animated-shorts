import type { ToonSpec } from "../engine/draw";

// The guide in the hangar (meme style): cap, plaid shirt, toolbelt — the channel's mechanic.
export const guide: ToonSpec = { hat: "cap", hatColor: "#b8392f", outfit: "plaid", coat: "#3f6fae", plaid: "#1f3a66", face: "smirk", toolbelt: true };
// Alfred Büchi (1905): labcoat, moustache, side parting.
export const buchi: ToonSpec = { hat: "none", hair: "#4a3226", hairline: "side", moustache: true, outfit: "labcoat", coat: "#f4f4f2", tie: "#2f4e8a", face: "neutral" };
// Sanford Moss (GE, 1918): glasses, tie, hard look.
export const moss: ToonSpec = { hat: "none", hair: "#6b6b70", hairline: "brush", glasses: true, outfit: "labcoat", coat: "#e8e4da", tie: "#7a2a2a", face: "neutral" };
// test-flight pilot (1920): leather cap + goggles.
export const pilot: ToonSpec = { hat: "cap", hatColor: "#6a4a2a", goggles: true, outfit: "shirt", coat: "#7a5a3a", face: "neutral" };
// 70s driver.
export const driver: ToonSpec = { hat: "none", hair: "#3b2b27", hairline: "mop", outfit: "polo", coat: "#d9832a", badge: "#d9832a", face: "happy" };
