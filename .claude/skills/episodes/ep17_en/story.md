# ep17_en — The servo motor: it pushes back

Native English adaptation of `episodes/ep17_es` (same 16 shots, same `src/ep17/` sets and shots; only the voice, captions, card labels and CTA change). See `../ep17_es/story.md` for the performance brief, topic validation, 8-piece map and fact-check table (sources are the same).

## Voice
- Narrator: ElevenLabs **Brian** (`nPczCjzI2devNBz1zQrb`, `eleven_v4`), `--target=55` → atempo 1.189. **55.3 s**, 3.15 words/s, 2nd line at 2.12 s. Shot 14 re-taken (`[amazed]`) after the flat-take warning.
- Lines 4 and 5 of the 8-piece script are one take / one shot (id 4, `"merged": [4, 5]`): max 16 shots.
- Card labels: GEARS · POTENTIO-METER · CIRCUIT. Keyword: **SERVO** (same word in both languages).

## Script (piece in brackets)
1. (1) Push it… and it pushes back.
2. (1) Let go, and it snaps back to the exact spot.
3. (2) A normal motor just spins; this one knows where it's pointing.
4. (3) Inside, a tiny motor spins insanely fast. The gears work like a bike's low gear: less speed, more force.
6. (3) That's why a 9-gram servo can lift a liter of milk.
7. (4) But that's not the smart part.
8. (5) Its shaft turns a potentiometer, like a volume knob, so it always knows where it is.
9. (5) The command comes down the wire: an electric pulse, 50 times a second.
10. (5) Short pulse, one side. Long, the other. Medium, the middle.
11. (6) And here's the trick.
12. (7) The circuit compares where it should be with where it is, and turns until they match.
13. (7) Push it, and the difference comes back, so the motor pushes against you.
14. (7) That's how robot arms and RC planes move.
15. (8) Did you catch that? Servo comes from servant: it obeys its order, not you.
16. (8) Comment «SERVO» and I'll DM you how to drive one with an Arduino.
17. (8) And follow for more.

## Fact check
Same claims and sources as `../ep17_es/story.md` (SG90 datasheet: 9 g, 1.8 kg·cm stall torque, 50 Hz / ~1–2 ms pulses; SparkFun Hobby Servo Tutorial; Wikipedia, Servomechanism – History: Farcot's "servo-moteur", from Latin *servus*).
