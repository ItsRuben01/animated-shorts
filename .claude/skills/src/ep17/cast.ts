import type { ToonSpec } from "../engine/draw";

// Meme-fusion cast. The maker: headphones, navy polo, safety goggles on, a screwdriver-ready grin.
export const maker: ToonSpec = {
  hat: "none", hair: "#6b4426", hairline: "brush", headphones: true, goggles: true,
  outfit: "polo", coat: "#22345a", pants: "#3a4a5a", face: "smirk",
};

// "Your friend" (recurring, as in ep11–ep15)
export const friend: ToonSpec = {
  hat: "none", outfit: "plaid", coat: "#d45a4a", plaid: "#7a2a22",
  hair: "#4a2e1e", hairline: "mop", face: "troll", pants: "#2f4e8a", freckles: true,
};
