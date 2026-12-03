"""Genera las tomas de un episodio con IndexTTS 2.5 y las alinea con Whisper.

Se ejecuta dentro del entorno de IndexTTS (uv run), lanzado por el notebook:
    PYTHONPATH=. uv run --no-sync python gen_indextts.py job.json

Por cada plano y toma escribe <takes_dir>/shot_XX_tN.wav (24 kHz mono, silencios
de los bordes recortados) y, al final, <takes_dir>/align.json con las palabras
de Whisper y el parecido entre lo dicho y el guion (para elegir la mejor toma).
"""
import difflib, gc, json, os, re, sys, time, unicodedata

import numpy as np
import soundfile as sf
import torch

job = json.load(open(sys.argv[1], encoding="utf-8"))
TAKES_DIR = job["takes_dir"]
os.makedirs(TAKES_DIR, exist_ok=True)
SR = 24000


def norm_words(text):
    t = unicodedata.normalize("NFKD", text.lower())
    t = "".join(c for c in t if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", t)


def trim(wav, sr):
    """Recorta silencios de los bordes (umbral 1,5 % del pico, para no comerse vocales suaves como «A…»)."""
    peak = float(np.max(np.abs(wav))) if wav.size else 0.0
    if peak <= 0:
        return wav
    idx = np.nonzero(np.abs(wav) >= peak * 0.015)[0]
    pad = int(0.06 * sr)
    a = max(0, idx[0] - pad)
    b = min(len(wav), idx[-1] + pad * 2)
    return wav[a:b]


def to_24k_mono(path):
    wav, sr = sf.read(path, dtype="float32", always_2d=True)
    wav = wav.mean(axis=1)
    if sr != SR:
        import librosa
        wav = librosa.resample(wav, orig_sr=sr, target_sr=SR)
    return wav


# ---------- 1. Síntesis ----------
todo = [(s, t) for s in job["shots"] for t in range(1, job["takes"] + 1)
        if job["force_all"] or s["id"] in job["only"]
        or not os.path.exists(f"{TAKES_DIR}/shot_{s['id']:02d}_t{t}.wav")]
print(f"tomas por generar: {len(todo)}", flush=True)

if todo:
    from indextts.infer_v2_5 import IndexTTS2

    bf16 = torch.cuda.is_available() and torch.cuda.get_device_capability()[0] >= 8  # la T4 no tiene bf16
    tts = IndexTTS2(cfg_path=f"{job['model_dir']}/config.yaml", model_dir=job["model_dir"],
                    use_bf16=bf16, use_cuda_kernel=False, use_deepspeed=False, use_qwen_emo=False)
    for s, t in todo:
        out = f"{TAKES_DIR}/shot_{s['id']:02d}_t{t}.wav"
        seed = 1000 * s["id"] + t
        torch.manual_seed(seed)
        np.random.seed(seed)
        kw, spk = {}, s["ref"]
        mode = job.get("emo_mode", "vector")
        if job["emo_alpha"] <= 0 or mode == "off":
            spk = s.get("spk", s["ref"])                      # solo tu muestra principal: máximo parecido
        elif mode == "library":
            spk = s.get("spk", s["ref"])                      # identidad = muestra principal
            emo_ref = s.get("emo_ref") or (s["ref"] if s["ref"] != spk else None)
            if emo_ref:                                       # emoción = toma de Cartesia de esa emoción (o tu muestra)
                kw["emo_audio_prompt"] = emo_ref
                kw["emo_alpha"] = job["emo_alpha"]
        elif mode == "audio":
            spk = s.get("spk", s["ref"])                      # identidad = muestra principal
            if s["ref"] != spk:                               # emoción = la muestra de ese estado de ánimo
                kw["emo_audio_prompt"] = s["ref"]
                kw["emo_alpha"] = job["emo_alpha"]
        elif s["emo_vector"] is not None:
            kw["emo_vector"] = tts.normalize_emo_vec(s["emo_vector"], apply_bias=True)  # igual que la WebUI
            kw["emo_alpha"] = job["emo_alpha"]
        t0 = time.time()
        tts.infer(spk_audio_prompt=spk, text=s["text"], output_path=out, lang=job["lang"],
                  use_random=False, verbose=False, duration_factor=job.get("duration_factor", 1.0), **kw)
        wav = trim(to_24k_mono(out), SR)
        sf.write(out, wav, SR, subtype="PCM_16")
        print(f"#{s['id']} toma {t}: {len(wav) / SR:.2f} s de audio en {time.time() - t0:.1f} s "
              f"[{s['emotion'] or 'neutral'}] semilla {seed}", flush=True)
    del tts
    gc.collect()
    torch.cuda.empty_cache()

# ---------- 2. Alineación con Whisper (palabras + control de pronunciación) ----------
import whisper

asr = whisper.load_model(job["whisper_model"], device="cuda" if torch.cuda.is_available() else "cpu")
align_path = f"{TAKES_DIR}/align.json"
align = json.load(open(align_path, encoding="utf-8")) if os.path.exists(align_path) else {}
redo = {f"{s['id']:02d}_{t}" for s, t in todo}

for s in job["shots"]:
    script_words = s["text"].split()
    for t in range(1, job["takes"] + 1):
        key = f"{s['id']:02d}_{t}"
        path = f"{TAKES_DIR}/shot_{s['id']:02d}_t{t}.wav"
        if not os.path.exists(path) or (key in align and key not in redo):
            continue
        wav = to_24k_mono(path)
        import librosa
        r = asr.transcribe(librosa.resample(wav, orig_sr=SR, target_sr=16000), language=job["lang"],
                           word_timestamps=True, fp16=torch.cuda.is_available(), condition_on_previous_text=False)
        ww = [w for seg in r["segments"] for w in seg.get("words", [])]
        heard = [(norm_words(w["word"]), w["start"], w["end"]) for w in ww]
        heard_flat, times = [], []
        for toks, a, b in heard:
            for tok in toks:
                heard_flat.append(tok)
                times.append((a, b))
        # Palabras del guion (con su puntuación) ↔ palabras oídas
        script_norm = [" ".join(norm_words(w)) for w in script_words]
        sm = difflib.SequenceMatcher(a=script_norm, b=heard_flat, autojunk=False)
        spans = [None] * len(script_words)
        for blk in sm.get_matching_blocks():
            for k in range(blk.size):
                spans[blk.a + k] = times[blk.b + k]
        dur = len(wav) / SR
        known = [i for i, sp in enumerate(spans) if sp]
        for i in range(len(spans)):  # interpola las que Whisper no reconoció
            if spans[i]:
                continue
            prev = max([k for k in known if k < i], default=None)
            nxt = min([k for k in known if k > i], default=None)
            a = spans[prev][1] if prev is not None else 0.0
            b = spans[nxt][0] if nxt is not None else dur
            n_gap = (nxt if nxt is not None else len(spans)) - (prev if prev is not None else -1) - 1
            pos = i - (prev if prev is not None else -1)
            step = (b - a) / max(1, n_gap)
            spans[i] = (a + step * (pos - 1), a + step * pos)
        ratio = difflib.SequenceMatcher(a=" ".join(norm_words(s["text"])),
                                        b=" ".join(heard_flat), autojunk=False).ratio()
        align[key] = {"heard": r["text"].strip(), "match": round(ratio, 3),
                      "words": [{"w": w, "start": round(float(sp[0]), 3), "end": round(float(sp[1]), 3)}
                                for w, sp in zip(script_words, spans)]}
        print(f"#{s['id']} toma {t}: parecido con el guion {ratio:.0%} → «{r['text'].strip()}»", flush=True)

# ---------- 3. Parecido con tu voz (ECAPA) + expresividad frente a la referencia de emoción ----------
def f0_std_st(wav):
    import librosa
    f0, vf, _ = librosa.pyin(wav, fmin=70, fmax=400, sr=SR, frame_length=1024)
    f0 = f0[vf & np.isfinite(f0)]
    return float(np.std(12 * np.log2(f0 / 100))) if f0.size > 10 else 0.0

try:
    from speechbrain.inference.speaker import EncoderClassifier
    import librosa
    enc = EncoderClassifier.from_hparams(source="speechbrain/spkrec-ecapa-voxceleb", savedir="/tmp/ecapa",
                                         run_opts={"device": "cuda" if torch.cuda.is_available() else "cpu"})
    def emb(wav):
        x = torch.tensor(librosa.resample(wav, orig_sr=SR, target_sr=16000))[None]
        with torch.no_grad():
            e = enc.encode_batch(x)[0, 0]
        return e / e.norm()
    spk_emb, tgt = {}, {}
    for s in job["shots"]:
        spk = s.get("spk", s["ref"])
        if spk not in spk_emb: spk_emb[spk] = emb(to_24k_mono(spk))
        ref = s.get("emo_ref")
        if ref and ref not in tgt: tgt[ref] = f0_std_st(to_24k_mono(ref))
        for t in range(1, job["takes"] + 1):
            key = f"{s['id']:02d}_{t}"
            a = align.get(key)
            if not a or ("sim" in a and key not in redo):
                continue
            wav = to_24k_mono(f"{TAKES_DIR}/shot_{key.rsplit('_', 1)[0]}_t{t}.wav")
            a["sim"] = round(float(emb(wav) @ spk_emb[spk]), 3)
            a["f0_std"] = round(f0_std_st(wav), 2)
            target = tgt.get(ref) if ref else None
            # puntuación: se entiende bien (Whisper) + suena a ti (ECAPA) + emoción parecida a la de Cartesia (tono)
            a["score"] = round(a["match"] + a["sim"] - (abs(a["f0_std"] - target) / max(target, 1.0) * 0.5 if target else 0)
                               - (1.0 if a["match"] < 0.85 else 0), 3)
            print(f"#{s['id']} toma {t}: parecido {a['sim']:.2f} · tono ±{a['f0_std']:.1f} st"
                  f"{f' (objetivo {target:.1f})' if target else ''} · puntuación {a['score']:.2f}", flush=True)
except Exception as e:  # sin speechbrain se elige solo por Whisper
    print("AVISO: sin medida de parecido/expresividad:", e)

json.dump(align, open(align_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("alineación lista:", align_path)
