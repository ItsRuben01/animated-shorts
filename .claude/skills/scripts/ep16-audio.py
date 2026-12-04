"""Builds the soundtrack of each ep16 render straight from public/ep16_{lang}/mix.wav, the same way
src/ep16/Episode.tsx places it (Remotion's --codec=wav render redraws every 3D frame, too slow on a CPU).
Long: mix from 0, cut to the composition length. Short n: the voice span of each block (shortSegments),
in order, 5 ms fades at the joins, then the 0.3 s tail in silence.
Usage (from .claude/skills): python3 scripts/ep16-audio.py <outdir_es> <outdir_en>  -> <outdir>/.chunks/<Comp>/audio.wav
"""
import json, math, re, subprocess, sys, os
import numpy as np

FPS, TAIL, LAST_LONG = 30, 1.0, 121
src = open("src/ep16/shorts.ts").read()
SHORTS = {int(k): [int(x) for x in v.split(",")] for k, v in re.findall(r"(\d+):\s*\[([\d,\s]+)\]", src)}

def load(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", "48000", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).reshape(-1, 2).copy()

def save(path, a):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", "48000", "-i", "-", "-c:a", "pcm_s16le", path],
                   input=np.clip(a, -1, 1).astype(np.float32).tobytes(), check=True)

def take(mix, f0, nf):
    a, n = f0 * 1600, nf * 1600  # 48000 / 30
    seg = np.zeros((n, 2), np.float32)
    part = mix[a:a + n]; seg[:len(part)] = part
    return seg

for lang, outdir in (("es", sys.argv[1]), ("en", sys.argv[2])):
    T = json.load(open(f"episodes/ep16_{lang}/timing.json"))
    sh = T["shots"]
    mix = load(f"public/ep16_{lang}/mix.wav")
    longs = [s for s in sh if s["id"] <= LAST_LONG]
    nlong = math.ceil((longs[-1]["end"] + TAIL) * FPS)
    save(f"{outdir}/.chunks/Ep16Long-{lang.upper()}/audio.wav", take(mix, 0, nlong))
    fade = np.linspace(0, 1, 240, dtype=np.float32)[:, None]
    for n, ids in SHORTS.items():
        parts = []
        for id_ in ids:
            i = next(k for k, s in enumerate(sh) if s["id"] == id_)
            s, nxt = sh[i], sh[i + 1] if i + 1 < len(sh) else None
            end = nxt["start"] if nxt and nxt["id"] != LAST_LONG + 1 else s["end"] + 0.35
            a, b = s["start"], min(end, s["end"] + 0.45)
            dur = max(1, round((b - a) * FPS))
            p = take(mix, round(a * FPS), dur)
            p[:240] *= fade; p[-240:] *= fade[::-1]
            parts.append(p)
        parts.append(np.zeros((round(0.3 * FPS) * 1600, 2), np.float32))
        out = np.concatenate(parts)
        save(f"{outdir}/.chunks/Ep16Short{n}-{lang.upper()}/audio.wav", out)
        print(lang, n, len(out) / 48000 / 1 * FPS / FPS, "s")
    print(lang, "long", nlong / FPS, "s")
