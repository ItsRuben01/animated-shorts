// The 4 Shorts cut from the turbo Long (block ids of episodes/ep16_{es,en}/shots.json). Each opens on a hook with the
// action at frame 0 and closes on the Short CTA (125: «Comenta TURBO» → the full documentary by DM).
// Target 45–55 s each (playbook rule 1); check `shortFrames` after the final voice and drop blocks, never speed up.
export const SHORTS: Record<number, number[]> = {
  1: [1, 2, 3, 4, 28, 29, 30, 31, 33, 125], // the glowing turbine: 200,000 rpm on your exhaust
  2: [122, 45, 48, 49, 50, 51, 52, 53, 125], // 1918: an aircraft engine up Pikes Peak
  3: [123, 71, 72, 73, 76, 77, 78, 79, 125], // the BMW with «turbo» written backwards + turbo lag
  4: [124, 107, 108, 109, 111, 112, 113, 114, 125], // these letters tell you if your car has a turbo
};

// Objective cards of each Short («?» cards that turn into ✓ + the name of what was solved, never a final answer
// line), in short_cards.json (also read by scripts/ep16-audio.py for their chimes): `appear` = block where the row
// comes in, each card `at` = [block id, seconds into that block] (`frac`: a fraction of the block instead — 79 flips
// at the same moment as the Long's tracker, so the Long mix already has its chime); the row leaves at the CTA (125).
import cardsJson from "./short_cards.json";
type Card = { at: number[]; frac?: boolean; es: string; en: string; icon: "fan" | "wind" | "bolt" | "mountain" | "plane" | "percent" | "mirror" | "clock" | "fuel" | "letters" | "oil" | "user" };
export const SHORT_CARDS = cardsJson as unknown as Record<number, { appear: number; cards: Card[] }>;
// the Long's tracker (shots 6–9 promise the three, 40 / 63 / 79 solve them)
export const LONG_CARDS = {
  es: ["Büchi 1905", "Bombarderos", "Turbo lag"],
  en: ["Büchi 1905", "Bombers", "Turbo lag"],
  icons: ["user", "plane", "clock"] as const,
};
