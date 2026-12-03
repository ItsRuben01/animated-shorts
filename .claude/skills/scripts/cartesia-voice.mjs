// Cartesia master voice (Sonic 3.6 + your cloned voice) — a drop-in for elevenlabs-voice.mjs.
//
//   node scripts/cartesia-voice.mjs clone            clone your samples in voice-refs/ (once; ids saved in voice-refs/cartesia-voices.json)
//   node scripts/cartesia-voice.mjs <ep> [flags]     voice an episode → public/<ep>/voice.wav + episodes/<ep>/timing.json
//
// Flags:
//   --dry-run          print what will be sent and the credit cost (~1 credit per character), call nothing paid
//   --only=3,7         re-take only these shots; the rest comes from the cache (0 credits)
//   --target=48        pick the tempo so the whole voice lasts ~48 s (0.9–1.25), local + free (uses the cache)
//   --tempo=1.1        speed every clip up/down locally with ffmpeg atempo (pitch kept, free)
//   --single           use only your main clone (nebu_ref) for every shot instead of one clone per mood
//   --speed=1.12       base speaking speed asked to Cartesia (0.6–1.5; each emotion nudges it a little)
//   --model=sonic-3.6  Cartesia model id
//   --out=<dir>        write voice.wav + timing.json to <dir> instead of public/<ep> + episodes/<ep>
//   --force            (clone) re-clone samples that already have an id
//
// Emotion in Spanish: Cartesia's emotion tags only work in English, and a clone keeps the mood of its clip.
// So each mood gets its own clone (nebu_picaro, nebu_dramatico, nebu_emocionado, nebu_calmado, nebu_ref — recorded
// with kaggle/guion_grabacion_nebu.md) and every shot uses the clone of its emotion. The text's punctuation does the rest.
//
// Key: env CARTESIA_API_KEY, then the file in CARTESIA_KEY_FILE, then
// C:/Users/rubca/OneDrive/Documentos/Canal_Ingenieria/Cartesia/API_key.txt, then a dummy (an authenticating proxy may inject it).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";

const argv = process.argv.slice(2);
const flags = Object.fromEntries(argv.filter((a) => a.startsWith("--")).map((a) => {
  const [k, ...v] = a.slice(2).split("=");
  return [k, v.length ? v.join("=") : true];
}));
const [cmd] = argv.filter((a) => !a.startsWith("--"));
if (!cmd) { console.error("usage: node scripts/cartesia-voice.mjs clone | <ep> [--dry-run] [--target=48] [--only=3,7]"); process.exit(1); }

const API = "https://api.cartesia.ai";
const VERSION = "2026-08-14";
const MODEL = String(flags.model || "sonic-3.6");
const LANG = "es";
const SR = 24000;
const LEVEL_DB = -21; // same speech level as the ElevenLabs takes, so the music mix stays the same
const CONCURRENCY = 2;
// Sonic reads Spanish slower than ElevenLabs (ep12: 56 s vs 44 s at 1.0); asking for it natively sounds better than atempo.
const BASE_SPEED = Number(flags.speed || 1.12);
const REFS = "voice-refs";
const VOICES_FILE = path.join(REFS, "cartesia-voices.json");
const keyPath = process.env.CARTESIA_KEY_FILE || "C:/Users/rubca/OneDrive/Documentos/Canal_Ingenieria/Cartesia/API_key.txt";
const key = process.env.CARTESIA_API_KEY ||
  (fs.existsSync(keyPath) ? fs.readFileSync(keyPath, "utf8").replace(/^\uFEFF/, "").trim() : "proxy-injected");
const headers = { Authorization: `Bearer ${key}`, "Cartesia-Version": VERSION };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const die = (msg) => { console.error(`\n✖ ${msg}`); process.exit(1); };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const MOODS = ["ref", "calmado", "picaro", "dramatico", "emocionado"];

// emotion in shots.json → which clone reads it + a gentle speed hint (Cartesia treats speed as guidance)
const EMOTION = {
  intrigued: ["picaro", 0.97], intriguing: ["picaro", 0.97], mischievous: ["picaro", 0.98], playful: ["picaro", 1.02],
  chuckles: ["picaro", 1.0], laughs: ["picaro", 1.0], sarcastic: ["picaro", 0.98],
  dramatic: ["dramatico", 0.92], serious: ["dramatico", 0.95], suspense: ["dramatico", 0.92],
  amazed: ["emocionado", 1.03], shocked: ["emocionado", 1.02], excited: ["emocionado", 1.06], enthusiastic: ["emocionado", 1.05],
  analytical: ["calmado", 0.99], warm: ["calmado", 0.99], curious: ["picaro", 1.0], proud: ["ref", 1.0],
};

function ffmpeg(args) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8" });
  if (r.status !== 0) die(`ffmpeg falló: ${r.stderr}`);
}

// =====================================================================================
if (cmd === "clone") {
  const files = fs.existsSync(REFS) ? fs.readdirSync(REFS) : [];
  const voices = fs.existsSync(VOICES_FILE) ? JSON.parse(fs.readFileSync(VOICES_FILE, "utf8")) : {};
  for (const mood of MOODS) {
    const src = files.find((f) => new RegExp(`^nebu_${mood}\\.(wav|mp3|m4a|flac|ogg|webm)$`, "i").test(f));
    if (!src) { console.log(`- nebu_${mood}: no hay muestra, se usará nebu_ref`); continue; }
    if (voices[mood] && !flags.force) { console.log(`= nebu_${mood}: ya clonada (${voices[mood]})`); continue; }
    // Sonic 3.6 learns from up to 60 s (keeps the accent better); 16 MB max → 60 s mono 44.1 kHz wav ≈ 5 MB.
    const wav = path.join("tmp", "cartesia", `clip_${mood}.wav`);
    fs.mkdirSync(path.dirname(wav), { recursive: true });
    ffmpeg(["-i", path.join(REFS, src), "-t", "60", "-ac", "1", "-ar", "44100", "-af", "loudnorm=I=-18:TP=-1.5", wav]);
    if (flags["dry-run"]) { console.log(`would clone nebu_${mood} from ${src}`); continue; }
    const form = new FormData();
    form.append("clip", new Blob([fs.readFileSync(wav)], { type: "audio/wav" }), `nebu_${mood}.wav`);
    form.append("name", `Nebu ${mood}`);
    form.append("language", LANG);
    form.append("description", `Nebu (es-andaluz), muestra ${mood}, scripts/cartesia-voice.mjs`);
    const res = await fetch(`${API}/voices/clone`, { method: "POST", headers, body: form });
    const txt = await res.text();
    if (!res.ok) die(`clonar nebu_${mood}: HTTP ${res.status} ${txt}`);
    voices[mood] = JSON.parse(txt).id;
    console.log(`+ nebu_${mood} → ${voices[mood]}`);
    fs.writeFileSync(VOICES_FILE, JSON.stringify(voices, null, 1));
  }
  if (!voices.ref && !flags["dry-run"]) die("Falta nebu_ref en voice-refs/ (tu voz de narrador)");
  console.log(`voces guardadas en ${VOICES_FILE}`);
  process.exit(0);
}

// =====================================================================================
const ep = cmd;
const shotsPath = path.join("episodes", ep, "shots.json");
if (!fs.existsSync(shotsPath)) die(`No existe ${shotsPath}`);
if (!fs.existsSync(VOICES_FILE)) die(`Primero clona tu voz:  node scripts/cartesia-voice.mjs clone`);
const voices = JSON.parse(fs.readFileSync(VOICES_FILE, "utf8"));
if (!voices.ref) die(`${VOICES_FILE} no tiene la voz principal (nebu_ref)`);
const shotsRaw = JSON.parse(fs.readFileSync(shotsPath, "utf8"));
const shots = shotsRaw.shots || shotsRaw;
const ONLY = flags.only ? new Set(String(flags.only).split(",").map((s) => s.trim())) : null;
const cacheDir = path.join("tmp", "cartesia-cache", ep);
fs.mkdirSync(cacheDir, { recursive: true });
const clean = (t) => String(t ?? "").replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();

const plan = shots.map((shot) => {
  const emo = String(shot.emotion || "").toLowerCase();
  const [mood, speed] = EMOTION[emo] || ["ref", 1.0];
  const useMood = flags.single ? "ref" : (voices[mood] ? mood : "ref");
  const body = {
    model_id: MODEL, transcript: clean(shot.text), voice: { id: voices[useMood] },
    output_format: { container: "raw", encoding: "pcm_s16le", sample_rate: SR },
    language: LANG, add_timestamps: true, generation_config: { speed: +clamp(Number(shot.cartesiaSpeed ?? speed * BASE_SPEED), 0.6, 1.5).toFixed(3) },
  };
  const hash = crypto.createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 12);
  const file = path.join(cacheDir, `${shot.id}_${hash}.json`);
  const cached = fs.existsSync(file) && !(ONLY && ONLY.has(String(shot.id)));
  return { shot, body, file, cached, mood: useMood };
});
const cost = plan.filter((p) => !p.cached).reduce((a, p) => a + p.body.transcript.length, 0);
console.log(`modelo ${MODEL} · ${shots.length} planos · clones: ${Object.keys(voices).join(", ")}`);
for (const p of plan) console.log(`${p.cached ? "cache" : "NUEVO"} #${p.shot.id} [${p.mood}] vel ${p.body.generation_config.speed} | ${p.body.transcript}`);
console.log(`créditos: ~${cost} (${plan.filter((p) => !p.cached).length} tomas nuevas, ${plan.filter((p) => p.cached).length} en caché)`);
if (flags["dry-run"]) process.exit(0);

// ---------- API ----------
async function generate(body, id) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}/tts/sse`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.status === 429 || res.status >= 500) {
      if (attempt >= 5) die(`#${id}: HTTP ${res.status} ${await res.text()}`);
      await sleep(2000 * attempt);
      continue;
    }
    if (!res.ok) die(`#${id}: HTTP ${res.status} ${await res.text()}`);
    const text = await res.text();
    const audio = [], words = [];
    for (const block of text.split(/\r?\n\r?\n/)) {
      const data = block.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
      if (!data) continue;
      const ev = JSON.parse(data);
      if (ev.type === "chunk" && ev.data) audio.push(Buffer.from(ev.data, "base64"));
      else if (ev.type === "timestamps" && ev.word_timestamps) {
        const wt = ev.word_timestamps;
        wt.words.forEach((w, i) => words.push({ w, start: wt.start[i], end: wt.end[i] }));
      } else if (ev.type === "error") die(`#${id}: ${ev.title || ""} ${ev.message || data}`);
    }
    if (!audio.length) die(`#${id}: la respuesta no trae audio`);
    return { audio_b64: Buffer.concat(audio).toString("base64"), words };
  }
}

// ---------- audio helpers ----------
function pcm(buf) { const s = new Int16Array(buf.length / 2); for (let i = 0; i < s.length; i++) s[i] = buf.readInt16LE(i * 2); return s; }
function writeWav(file, samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) buf.writeInt16LE(samples[i], 44 + i * 2);
  fs.writeFileSync(file, buf);
}
function readWavData(file) { const b = fs.readFileSync(file); const i = b.indexOf("data"); return pcm(b.subarray(i + 8)); }
function rms(s) { let a = 0; for (let i = 0; i < s.length; i++) a += s[i] * s[i]; return Math.sqrt(a / Math.max(1, s.length)); }
function speechDb(s) {
  const win = Math.round(0.05 * SR), lv = [];
  for (let i = 0; i + win <= s.length; i += win) lv.push(20 * Math.log10(rms(s.subarray(i, i + win)) / 32768 + 1e-9));
  lv.sort((a, b) => a - b);
  return lv.length ? lv[Math.floor(lv.length * 0.9)] : -90;
}
function dynamics(s) {
  const win = Math.round(0.05 * SR), lv = [];
  for (let i = 0; i + win <= s.length; i += win) { const r = rms(s.subarray(i, i + win)); if (r > 300) lv.push(20 * Math.log10(r)); }
  if (lv.length < 4) return 0;
  lv.sort((a, b) => a - b);
  return lv[Math.floor(lv.length * 0.9)] - lv[Math.floor(lv.length * 0.1)];
}

// Caption words (with punctuation, as in shots.json) ↔ Cartesia's words; if the counts differ
// (numbers read as words), spread the caption words over the real speech window.
function captionWords(display, got, dur) {
  const words = String(display).trim().split(/\s+/).filter(Boolean);
  let spans = got;
  if (got.length !== words.length && got.length) {
    const t0 = got[0].start, t1 = got[got.length - 1].end;
    const wts = words.map((w) => Math.max(1, w.length)), tot = wts.reduce((a, b) => a + b, 0);
    let acc = 0;
    spans = wts.map((w) => { const start = t0 + (acc / tot) * (t1 - t0); acc += w; return { start, end: t0 + (acc / tot) * (t1 - t0) }; });
  }
  return words.map((w, i) => {
    const r = spans[i] || { start: (i / words.length) * dur, end: ((i + 1) / words.length) * dur };
    const start = clamp(Number(r.start) || 0, 0, dur);
    return { w, start, end: clamp(Number(r.end) || start + 0.03, start + 0.03, dur) };
  });
}

async function renderShot(p, tempo) {
  let json;
  if (p.cached) json = JSON.parse(fs.readFileSync(p.file, "utf8"));
  else { json = await generate(p.body, p.shot.id); fs.writeFileSync(p.file, JSON.stringify(json)); p.cached = true; }
  let raw = pcm(Buffer.from(json.audio_b64, "base64"));
  // trim edges (3 % of the peak) like elevenlabs-voice.mjs
  let peak = 0; for (let i = 0; i < raw.length; i++) peak = Math.max(peak, Math.abs(raw[i]));
  const th = peak * 0.03, pad = Math.round(0.04 * SR);
  let a = 0, b = raw.length - 1;
  while (a < b && Math.abs(raw[a]) < th) a++;
  while (b > a && Math.abs(raw[b]) < th) b--;
  a = Math.max(0, a - pad); b = Math.min(raw.length, b + pad * 2);
  raw = raw.slice(a, b);
  const cut = a / SR;
  const gain = LEVEL_DB - speechDb(raw);
  const tmp = path.join(cacheDir, `_work_${p.shot.id}`);
  writeWav(`${tmp}_in.wav`, raw);
  ffmpeg(["-i", `${tmp}_in.wav`, "-af", `${tempo !== 1 ? `atempo=${tempo},` : ""}volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:level=false`,
    "-ar", String(SR), "-ac", "1", "-c:a", "pcm_s16le", `${tmp}_out.wav`]);
  const samples = readWavData(`${tmp}_out.wav`);
  fs.rmSync(`${tmp}_in.wav`, { force: true }); fs.rmSync(`${tmp}_out.wav`, { force: true });
  const dur = samples.length / SR;
  const got = (json.words || []).map((w) => ({ start: (w.start - cut) / tempo, end: (w.end - cut) / tempo }));
  return { samples, dur, raw, words: captionWords(p.shot.text, got, dur), dyn: dynamics(samples) };
}

async function renderAll(tempo, quiet) {
  const out = new Array(plan.length);
  let next = 0;
  async function worker() {
    while (next < plan.length) {
      const i = next++;
      const p = plan[i];
      const fresh = !p.cached;
      out[i] = await renderShot(p, tempo);
      if (!quiet) console.log(`${i + 1}/${plan.length} #${p.shot.id} ${out[i].dur.toFixed(2)}s dyn ${out[i].dyn.toFixed(1)} dB [${p.mood}]${fresh ? "" : " (cache)"}`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return out;
}

let tempo = flags.tempo ? clamp(Number(flags.tempo), 0.5, 2) : 1;
let rendered = await renderAll(tempo, false);
if (flags.target) {
  const gaps = shots.reduce((a, s) => a + Number(s.gap ?? 0.06), 0);
  const speech = rendered.reduce((a, r) => a + r.dur, 0) * tempo;
  tempo = +clamp(speech / Math.max(1, Number(flags.target) - gaps), 0.9, 1.25).toFixed(3);
  console.log(`--target ${flags.target}s: voz ${speech.toFixed(1)}s + pausas ${gaps.toFixed(1)}s → atempo ${tempo}`);
  if (tempo > 1.2) console.log("AVISO: atempo > 1.2 empieza a sonar atropellado; mejor recorta texto");
  rendered = await renderAll(tempo, true);
}

const parts = [], timing = [];
let t = 0;
const label = new Set(plan.map((p) => p.mood)).size > 1 ? "Nebu (Cartesia, clon por emoción)" : "Nebu (Cartesia)";
for (let i = 0; i < shots.length; i++) {
  const s = shots[i], r = rendered[i];
  timing.push({ id: s.id, voice: label, model: MODEL, emotion: s.emotion || null, start: +t.toFixed(3), end: +(t + r.dur).toFixed(3),
    words: r.words.map((w) => ({ w: w.w, start: +(w.start + t).toFixed(3), end: +(w.end + t).toFixed(3) })) });
  parts.push(r.samples, new Int16Array(Math.round(Number(s.gap ?? 0.06) * SR)));
  t += r.dur + Number(s.gap ?? 0.06);
}
const all = new Int16Array(parts.reduce((a, p) => a + p.length, 0));
let off = 0; for (const p of parts) { all.set(p, off); off += p.length; }

const outAudioDir = flags.out ? String(flags.out) : path.join("public", ep);
const outTimingDir = flags.out ? String(flags.out) : path.join("episodes", ep);
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
for (const f of [path.join(outAudioDir, "voice.wav"), path.join(outTimingDir, "timing.json")]) {
  if (!fs.existsSync(f)) continue;
  const bdir = path.join("tmp", "cartesia", "backup", `${ep}-${stamp}`);
  fs.mkdirSync(bdir, { recursive: true });
  fs.copyFileSync(f, path.join(bdir, path.basename(f)));
}
fs.mkdirSync(outAudioDir, { recursive: true });
fs.mkdirSync(outTimingDir, { recursive: true });
writeWav(path.join(outAudioDir, "voice.wav"), all);
fs.writeFileSync(path.join(outTimingDir, "timing.json"), JSON.stringify({ voice: label, model: MODEL, speed: 1, tempo, total: +t.toFixed(3), shots: timing }, null, 1));

// Emotion library for the free Kaggle path (kaggle-voice.mjs): one Cartesia take per emotion, used by IndexTTS
// as the emotion reference while the identity still comes from nebu_ref. Keeps the longest take (≤ 12 s) per emotion.
const emoDir = path.join(REFS, "emo");
fs.mkdirSync(emoDir, { recursive: true });
const savedEmo = [];
for (let i = 0; i < shots.length; i++) {
  const emo = String(shots[i].emotion || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!emo) continue;
  const f = path.join(emoDir, `${emo}.wav`);
  const raw = rendered[i].raw.slice(0, 12 * SR);
  const prev = fs.existsSync(f) ? (fs.statSync(f).size - 44) / 2 : 0;
  if (raw.length > prev) { writeWav(f, raw); savedEmo.push(emo); }
}
if (savedEmo.length) console.log(`biblioteca de emociones para Kaggle actualizada (${emoDir}): ${[...new Set(savedEmo)].join(", ")}`);
const wps = timing.reduce((a, s) => a + s.words.length, 0) / t;
console.log(`total ${t.toFixed(1)} s · ${wps.toFixed(2)} palabras/s · ${label} → ${outAudioDir}/voice.wav`);
const flat = rendered.map((r, i) => ({ id: shots[i].id, dyn: r.dyn })).filter((x) => x.dyn > 0 && x.dyn < 9);
if (flat.length) console.log(`posiblemente planos (dyn < 9 dB): ${flat.map((x) => `#${x.id}`).join(" ")} → repite con --only=${flat.map((x) => x.id).join(",")}`);
