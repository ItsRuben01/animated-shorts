// The 4 Shorts cut from the turbo Long (block ids of episodes/ep16_{es,en}/shots.json). Each opens on a hook with the
// action at frame 0 and closes on the Short CTA (125: «Comenta TURBO» → the full documentary by DM).
// Target 45–55 s each (playbook rule 1); check `shortFrames` after the final voice and drop blocks, never speed up.
export const SHORTS: Record<number, number[]> = {
  1: [1, 2, 3, 4, 26, 27, 28, 29, 30, 31, 33, 125], // the glowing turbine: 200,000 rpm on your exhaust
  2: [122, 45, 46, 48, 49, 50, 51, 52, 53, 125], // 1918: an aircraft engine up Pikes Peak
  3: [123, 71, 72, 73, 74, 76, 77, 78, 79, 125], // the BMW with «turbo» written backwards + turbo lag
  4: [124, 107, 108, 109, 111, 112, 113, 114, 125], // these letters tell you if your car has a turbo
};
