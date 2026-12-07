"""ep16: writes the generated sound effects into episodes/ep16_{es,en}/sound.json (entries marked "gen": true are
replaced on every run; hand-written ones are kept) and switches the music to the modern "drive" bed.
- a soft swish on every coverage cut inside a shot (src/engine/Stage.tsx coverageCuts, COVER_EVERY in Episode.tsx)
- the Long tracker: pop when the cards come in, a chime (check) when each one is solved
- impacts on the punch-ins, the turbo spooling up, engine revs on the car moments
Then run: node scripts/sound.mjs ep16_es && node scripts/sound.mjs ep16_en
"""
import json

FPS, EVERY, LAST_LONG = 30, 2.4, 121

def cover_cuts(dur_frames):
    sec = dur_frames / FPS
    n = 1 if sec < EVERY * 1.35 else max(2, round(sec / EVERY))
    return [round(k * dur_frames / n) for k in range(n)]

for lang in ("es", "en"):
    T = json.load(open(f"episodes/ep16_{lang}/timing.json"))
    sh = T["shots"]
    longs = [s for s in sh if s["id"] <= LAST_LONG]
    import math
    total_long = math.ceil((longs[-1]["end"] + 1.0) * FPS)
    dur = {}  # frames of each block, as the composition lays it out
    for i, s in enumerate(longs):
        a = 0 if i == 0 else round(s["start"] * FPS)
        b = round(longs[i + 1]["start"] * FPS) if i + 1 < len(longs) else total_long
        dur[s["id"]] = b - a
    for i, s in enumerate(sh):
        if s["id"] > LAST_LONG:  # Short-only blocks (blockSpan in Episode.tsx)
            nxt = sh[i + 1] if i + 1 < len(sh) else None
            end = nxt["start"] if nxt else s["end"] + 0.35
            dur[s["id"]] = max(1, round((min(end, s["end"] + 0.45) - s["start"]) * FPS))
    sec = lambda i: dur[i] / FPS

    S = json.load(open(f"episodes/ep16_{lang}/sound.json"))
    sfx = [x for x in S.get("sfx", []) if not x.get("gen")]
    g = lambda shot, at, typ, **k: sfx.append({"shot": shot, "at": round(at, 3), "type": typ, "gen": True, **k})
    for i in dur:
        for c in cover_cuts(dur[i])[1:]:
            g(i, c / FPS - 0.06, "swish")
    g(6, sec(6) * 0.2, "pop")
    for shot, k in ((40, 0.6), (63, 0.5), (79, 0.5)):
        g(shot, sec(shot) * k, "check")
    for shot, k in ((1, 0.75), (56, 0.7), (89, 0.8), (116, 0.0)):
        g(shot, max(0.1, sec(shot) * k), "impact")
    for shot, at in ((1, 0.0), (30, 0.3), (33, 0.5), (78, 0.1)):
        g(shot, at, "spool")
    for shot, at in ((77, 0.4), (78, 0.0), (80, 0.0), (107, 0.05)):
        g(shot, at, "rev")
    S["sfx"] = sfx
    S["style"] = "drive"
    S["music"] = 0.12
    json.dump(S, open(f"episodes/ep16_{lang}/sound.json", "w"), ensure_ascii=False, indent=1)
    print(lang, len([x for x in sfx if x.get("gen")]), "generated effects")
