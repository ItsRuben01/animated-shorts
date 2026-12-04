# ep17_en — The servo motor: it pushes back

Native English adaptation of `episodes/ep17_es` (same 16 shots, same `src/ep17/` sets and shots; only the voice, captions, card labels and CTA change). See `../ep17_es/story.md` for the performance brief, topic validation, 8-piece map and fact-check table (sources are the same).

## Performance brief (from insights/playbook.md, review 2026-11-29; stats not refreshed this session)
- Length: 45–55 s zone, 60 s hard limit. Master: **55.3 s** (Brian, atempo 1.19).
- Hook resolved in ≤ 1.5 s with the action on frame 0 (the maker already pushing the horn); 2nd line at 2.12 s; no bridge line.
- Tangible object (Arduino kits, RC toys), no jargon in the first line.
- **Experiment (1 variable):** a competitor format (the 9 g servo Short the user sent) remade in our style vs. our own topics; plus H-EN from the playbook: does the EN Short do better on NebuEN (176 subs) than ES on NebuES?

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

| Claim in the script | Verified as | Source |
|---|---|---|
| A micro servo weighs 9 g | Yes (SG90: 9 g) | [TowerPro SG90 datasheet](http://www.ee.ic.ac.uk/pcheung/teaching/DE1_EE/stores/sg90_datasheet.pdf) |
| A 9 g servo can lift a liter of milk (~1 kg) | Yes with the short arm: stall torque 1.8 kg·cm at 4.8 V → ~1.8 kg at 1 cm (≈ 1.1 kg at the outer hole, ~1.6 cm) | [SG90 datasheet](http://www.ee.ic.ac.uk/pcheung/teaching/DE1_EE/stores/sg90_datasheet.pdf) |
| Inside: a small fast motor + reduction gear train (less speed, more torque) | Yes | [SparkFun, Hobby servo tutorial](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| The output shaft turns a potentiometer that reads the angle | Yes | [SparkFun, Hobby servo tutorial](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| The command is a pulse 50 times a second (20 ms period) | Yes (50 Hz PWM) | [SG90 datasheet](http://www.ee.ic.ac.uk/pcheung/teaching/DE1_EE/stores/sg90_datasheet.pdf) |
| Short pulse → one end, long → the other, medium → middle (~1 / ~2 / ~1.5 ms) | Yes | [SparkFun](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| The circuit compares requested vs. real position and drives the motor until they match; push it and it pushes back | Yes (closed loop with error amplifier) | [SparkFun](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| Used in robot arms and RC planes | Yes | [SparkFun](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| "Servo" comes from servant (Latin *servus*) | Yes: Joseph Farcot's "servo-moteur" (1873) | [Wikipedia, Servomechanism – History](https://en.wikipedia.org/wiki/Servomechanism#History) |
