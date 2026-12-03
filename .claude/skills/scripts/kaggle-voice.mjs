// Free master voice on Kaggle (IndexTTS 2.5 + your cloned voice + emotion) — a drop-in for elevenlabs-voice.mjs.
//
//   node scripts/kaggle-voice.mjs <ep> [flags]
//
// It uploads your voice samples + episodes/<ep>/shots.json as a private Kaggle dataset, runs the notebook
// kaggle/indextts25/indextts25_episode_kaggle.ipynb on a free T4 GPU, waits, and writes
// public/<ep>/voice.wav + episodes/<ep>/timing.json in the same format as elevenlabs-voice.mjs
// (the previous files are backed up to tmp/kaggle-voice/backup/ first).
//
// Flags:
//   --target=48        pick the tempo so the whole voice lasts ~48 s (0.9–1.25), like elevenlabs-voice.mjs
//   --tempo=1.1        extra speed-up after generation (ignored with --target)
//   --takes=3          takes per shot; the one Whisper understands best is kept
//   --only=3,7         re-take only these shots; the rest is reused from the last run (tmp/kaggle-voice/takes/<ep>)
//   --reuse            re-assemble from the last run without generating anything (e.g. a new --target or --choice)
//   --choice=5:2,7:3   force take 2 for shot 5, take 3 for shot 7
//   --emo=0.65         global emotion strength 0–1 (raise if flat, lower if over-acted)
//                      --emo=0 → no emotion control at all (most similar to your voice; use it to check the clone)
//   --emo-mode=library emotion from the Cartesia emotion library (voice-refs/emo/, written by cartesia-voice.mjs) — default
//   --emo-mode=audio   emotion from the mood samples (nebu_picaro…) while the identity always comes from nebu_ref
//                      (default "vector": the 8 sliders; "off": only nebu_ref)
//   --duration=0.88    native speaking pace (<1 = faster)
//   --out=<dir>        write voice.wav + timing.json to <dir> instead of public/<ep> + episodes/<ep>
//   --refs=voice-refs  folder with nebu_ref.wav (+ optional nebu_calmado / nebu_dramatico / nebu_picaro / nebu_emocionado;
//                      record them with kaggle/guion_grabacion_nebu.md — only their first 15 s are used)
//   --dry-run          prepare everything and print the plan, upload nothing
//   --fetch            the notebook already finished (script interrupted): just download + install its output
//
// One-time setup (see kaggle/README.md): python -m pip install kaggle · Kaggle → Settings → API → Create New Token ·
// verify your phone on Kaggle · put your voice samples in voice-refs/.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const argv = process.argv.slice(2);
const flags = Object.fromEntries(argv.filter((a) => a.startsWith("--")).map((a) => {
  const [k, ...v] = a.slice(2).split("=");
  return [k, v.length ? v.join("=") : true];
}));
const [ep] = argv.filter((a) => !a.startsWith("--"));
if (!ep) { console.error("usage: node scripts/kaggle-voice.mjs <ep> [--target=48] [--only=3,7] ..."); process.exit(1); }

// How to call the Kaggle CLI. On Windows, Smart App Control can block pip/kaggle .exe launchers, so fall back to
// "python -m kaggle" / "py -m kaggle" (python.exe itself is signed). Override with KAGGLE_CLI="python -m kaggle".
const CANDIDATES = process.env.KAGGLE_CLI ? [process.env.KAGGLE_CLI.split(" ")]
  : [["kaggle"], ["python", "-m", "kaggle"], ["py", "-m", "kaggle"], ["python3", "-m", "kaggle"]];
let KAGGLE = null;
const ROOT = "tmp/kaggle-voice";
const REFS = String(flags.refs || "voice-refs");
const NOTEBOOK = "kaggle/indextts25/indextts25_episode_kaggle.ipynb";
const DRY = !!flags["dry-run"];
const ONLY = flags.only ? String(flags.only).split(",").map((s) => Number(s.trim())).filter(Boolean) : [];
const REUSE = !!flags.reuse || ONLY.length > 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const die = (msg) => { console.error(`\n✖ ${msg}`); process.exit(1); };

function findKaggle() {
  for (const c of CANDIDATES) {
    const r = spawnSync(c[0], [...c.slice(1), "--version"], { encoding: "utf8" });
    if (r.status === 0 && /kaggle/i.test(`${r.stdout}${r.stderr}`)) return c;
  }
  die("No puedo ejecutar Kaggle. Instálalo con:  python -m pip install kaggle\n" +
      "  (si Windows bloquea pip.exe, usa siempre «python -m pip» en vez de «pip»)");
}

function kaggle(args, { quiet = false, allowFail = false } = {}) {
  KAGGLE ||= findKaggle();
  const r = spawnSync(KAGGLE[0], [...KAGGLE.slice(1), ...args], { encoding: "utf8" });
  const out = `${r.stdout || ""}${r.stderr || ""}`;
  if (r.status !== 0 && !allowFail) die(`kaggle ${args.join(" ")} falló:\n${out}`);
  if (!quiet) process.stdout.write(out);
  return { ok: r.status === 0, out };
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
}

// ---------- 0. checks ----------
const shotsPath = path.join("episodes", ep, "shots.json");
if (!fs.existsSync(shotsPath)) die(`No existe ${shotsPath}`);
if (!fs.existsSync(NOTEBOOK)) die(`No existe ${NOTEBOOK} (¿estás en .claude/skills?)`);
const refFiles = fs.existsSync(REFS) ? fs.readdirSync(REFS).filter((f) => /^nebu_(ref|calmado|dramatico|picaro|emocionado)\.(wav|mp3|m4a|flac|ogg)$/i.test(f)) : [];
if (!refFiles.some((f) => /^nebu_ref\./i.test(f))) die(`Falta ${REFS}/nebu_ref.wav (tu muestra de voz de narrador, 8–15 s)`);

let user = process.env.KAGGLE_USERNAME || flags.user;
if (!user && !DRY) {
  const m = kaggle(["config", "view"], { quiet: true }).out.match(/username:\s*(\S+)/);
  user = m && m[1] !== "None" ? m[1] : null;
  if (!user) die("No sé tu usuario de Kaggle. Crea el token (Kaggle → Settings → API → Create New Token) o usa --user=<usuario>");
}
user = user || "tu-usuario";
const DATASET = `${user}/${flags.dataset || "nebu-voz-auto"}`;
const KERNEL_SLUG = flags.kernel || "nebu-voz-tts";
const KERNEL = `${user}/${KERNEL_SLUG}`;

// ---------- 1. dataset: voice samples + script (+ previous takes for --only/--reuse) ----------
const dsDir = path.join(ROOT, "dataset");
fs.rmSync(dsDir, { recursive: true, force: true });
fs.mkdirSync(dsDir, { recursive: true });
for (const f of refFiles) fs.copyFileSync(path.join(REFS, f), path.join(dsDir, f.toLowerCase()));
// Emotion library from cartesia-voice.mjs (voice-refs/emo/<emotion>.wav) → emo_<emotion>.wav
const emoDir = path.join(REFS, "emo");
const emoFiles = fs.existsSync(emoDir) ? fs.readdirSync(emoDir).filter((f) => /^[a-z]+\.wav$/.test(f)) : [];
for (const f of emoFiles) fs.copyFileSync(path.join(emoDir, f), path.join(dsDir, `emo_${f}`));
fs.copyFileSync(shotsPath, path.join(dsDir, `shots_${ep}.json`));
const takesCache = path.join(ROOT, "takes", ep);
let prev = 0;
if (REUSE) {
  if (!fs.existsSync(takesCache)) die(`--only/--reuse necesita una ejecución anterior de ${ep} (no hay ${takesCache})`);
  for (const f of fs.readdirSync(takesCache)) {
    if (ONLY.some((id) => f.startsWith(`shot_${String(id).padStart(2, "0")}_`))) continue; // these get re-generated
    fs.copyFileSync(path.join(takesCache, f), path.join(dsDir, `prev_${ep}__${f}`));
    prev++;
  }
}
fs.writeFileSync(path.join(dsDir, "dataset-metadata.json"), JSON.stringify({
  title: DATASET.split("/")[1], id: DATASET, licenses: [{ name: "CC0-1.0" }],
}, null, 1));

// ---------- 2. notebook with this episode's settings ----------
const py = (v) => (v === null ? "None" : typeof v === "string" ? JSON.stringify(v) : Array.isArray(v) ? `[${v.join(", ")}]` : String(v));
const settings = { EPISODE: ep, ONLY };
if (flags.takes) settings.TAKES = Number(flags.takes);
if (flags.tempo) settings.TEMPO = Number(flags.tempo);
settings.TARGET_SECONDS = flags.target ? Number(flags.target) : null;
if (flags.emo) settings.EMO_ALPHA = Number(flags.emo);
if (flags["emo-mode"]) settings.EMO_MODE = String(flags["emo-mode"]);
if (flags.duration) settings.DURATION_FACTOR = Number(flags.duration);
const choice = flags.choice ? Object.fromEntries(String(flags.choice).split(",").map((p) => p.split(":").map(Number))) : {};

const nb = JSON.parse(fs.readFileSync(NOTEBOOK, "utf8"));
const setVar = (src, name, value) => {
  const re = new RegExp(`^(${name}\\s*=\\s*)([^#\\n]*?)(\\s*#.*)?$`, "m");
  if (!re.test(src)) die(`El notebook no tiene la variable ${name}`);
  return src.replace(re, (_, a, _v, c = "") => `${a}${py(value)}${c ? "  " + c.trim() : ""}`);
};
for (const cell of nb.cells.filter((c) => c.cell_type === "code")) {
  let src = Array.isArray(cell.source) ? cell.source.join("") : cell.source;
  if (/^EPISODE\s*=/m.test(src)) for (const [k, v] of Object.entries(settings)) src = setVar(src, k, v);
  if (/^CHOICE\s*=/m.test(src)) src = src.replace(/^CHOICE\s*=.*$/m, `CHOICE = {${Object.entries(choice).map(([k, v]) => `${k}: ${v}`).join(", ")}}`);
  cell.source = src;
}
const kDir = path.join(ROOT, "kernel");
fs.rmSync(kDir, { recursive: true, force: true });
fs.mkdirSync(kDir, { recursive: true });
fs.writeFileSync(path.join(kDir, "voice.ipynb"), JSON.stringify(nb, null, 1));
fs.writeFileSync(path.join(kDir, "kernel-metadata.json"), JSON.stringify({
  id: KERNEL, title: KERNEL_SLUG, code_file: "voice.ipynb", language: "python", kernel_type: "notebook",
  is_private: true, enable_gpu: true, enable_internet: true, machine_shape: "NvidiaTeslaT4",
  dataset_sources: [DATASET], competition_sources: [], kernel_sources: [], model_sources: [],
}, null, 1));

const shots = JSON.parse(fs.readFileSync(shotsPath, "utf8"));
console.log(`${ep}: ${(shots.shots || shots).length} planos · muestras: ${refFiles.join(", ")}${emoFiles.length ? ` · emociones de Cartesia: ${emoFiles.map((f) => f.replace(".wav", "")).join(", ")}` : ""}`);
console.log(`dataset ${DATASET}${prev ? ` (+${prev} archivos de la ejecución anterior)` : ""} · notebook ${KERNEL} · GPU T4`);
console.log(`ajustes: ${JSON.stringify(settings)}${Object.keys(choice).length ? ` · tomas forzadas ${JSON.stringify(choice)}` : ""}`);
if (DRY) { console.log(`\n--dry-run: preparado en ${ROOT}/ (no se ha subido nada)`); process.exit(0); }

// --fetch: the notebook already finished (e.g. this script was interrupted while waiting) → only download + install
const FETCH = !!flags.fetch;
let status = FETCH ? "COMPLETE" : "";
if (FETCH) console.log(`
↓ --fetch: descargo la salida de la última ejecución de ${KERNEL} (no se genera nada)`);
if (!FETCH) {

// ---------- 3. upload the dataset and wait until Kaggle has processed it ----------
const dsStatus = () => {
  const r = kaggle(["datasets", "status", DATASET, "--format", "json"], { quiet: true, allowFail: true });
  try { const j = JSON.parse(r.out.slice(r.out.indexOf("{"))); return { ok: r.ok, status: String(j.status || "").toLowerCase(), version: Number(j.current_version_number ?? j.currentVersionNumber ?? 0) }; }
  catch { return { ok: r.ok, status: r.out.trim().toLowerCase(), version: 0 }; }
};
const before = dsStatus();
console.log(before.ok ? "\n↑ subiendo nueva versión del dataset..." : "\n↑ creando el dataset privado...");
if (before.ok) kaggle(["datasets", "version", "-p", dsDir, "-m", `${ep}_${new Date().toISOString().replace(/[:.]/g, "-")}`, "-q"]);
else kaggle(["datasets", "create", "-p", dsDir, "-q"]);
for (let i = 0; ; i++) {
  await sleep(10000);
  const now = dsStatus();
  const st = now.status;
  if (st.includes("ready") && (!before.ok || !before.version || now.version > before.version)) break;
  if (st.includes("error")) die(`Kaggle no pudo procesar el dataset: ${st}`);
  if (i > 60) die("El dataset tarda demasiado en procesarse; vuelve a intentarlo en unos minutos");
}

// ---------- 4. run the notebook on a T4 and wait ----------
console.log("▶ lanzando el notebook en Kaggle (T4)... la primera parte instala el modelo (~10 min)");
kaggle(["kernels", "push", "-p", kDir, "--accelerator", "NvidiaTeslaT4"]);
const t0 = Date.now();
for (;;) {
  await sleep(30000);
  const out = kaggle(["kernels", "status", KERNEL], { quiet: true, allowFail: true }).out;
  status = (out.match(/(QUEUED|RUNNING|COMPLETE|ERROR|CANCEL_\w+|CANCEL\w*)/i) || ["", "?"])[1].toUpperCase();
  process.stdout.write(`\r  ${status.padEnd(10)} ${Math.round((Date.now() - t0) / 60000)} min   `);
  if (["COMPLETE", "ERROR"].includes(status) || status.startsWith("CANCEL")) break;
  if (Date.now() - t0 > 3 * 3600 * 1000) die("Más de 3 h: algo va mal. Míralo en kaggle.com/code/" + KERNEL);
}
console.log();

}

// ---------- 5. download and install the result ----------
const outDir = path.join(ROOT, "out", ep);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
kaggle(["kernels", "output", KERNEL, "-p", outDir, "-o", "-q"], { allowFail: status !== "COMPLETE" });
if (status !== "COMPLETE") {
  const log = walk(outDir).find((f) => f.endsWith(".log"));
  die(`El notebook terminó con estado ${status}. Mira el error en https://www.kaggle.com/code/${KERNEL}` + (log ? ` o en ${log}` : ""));
}
const files = walk(outDir);
const voice = files.find((f) => f.replace(/\\/g, "/").endsWith(`public/${ep}/voice.wav`));
const timing = files.find((f) => f.replace(/\\/g, "/").endsWith(`episodes/${ep}/timing.json`));
if (!voice || !timing) die(`No encuentro voice.wav / timing.json en la salida (${outDir})`);

// keep the takes for a later --only / --reuse
fs.rmSync(takesCache, { recursive: true, force: true });
fs.mkdirSync(takesCache, { recursive: true });
for (const f of files.filter((f) => f.replace(/\\/g, "/").includes(`takes/${ep}/`))) fs.copyFileSync(f, path.join(takesCache, path.basename(f)));

const outAudioDir = flags.out ? String(flags.out) : path.join("public", ep);
const outTimingDir = flags.out ? String(flags.out) : path.join("episodes", ep);
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
for (const f of [path.join(outAudioDir, "voice.wav"), path.join(outTimingDir, "timing.json")]) {
  if (!fs.existsSync(f)) continue;
  const b = path.join(ROOT, "backup", `${ep}-${stamp}`);
  fs.mkdirSync(b, { recursive: true });
  fs.copyFileSync(f, path.join(b, path.basename(f)));
}
fs.mkdirSync(outAudioDir, { recursive: true });
fs.mkdirSync(outTimingDir, { recursive: true });
fs.copyFileSync(voice, path.join(outAudioDir, "voice.wav"));
fs.copyFileSync(timing, path.join(outTimingDir, "timing.json"));

// ---------- 6. QA report ----------
const tj = JSON.parse(fs.readFileSync(timing, "utf8"));
const words = tj.shots.reduce((a, s) => a + s.words.length, 0);
console.log(`total ${tj.total.toFixed(1)} s · ${(words / tj.total).toFixed(2)} palabras/s · tempo ${tj.tempo} → ${outAudioDir}/voice.wav`);
const alignFile = path.join(takesCache, "align.json");
if (fs.existsSync(alignFile)) {
  const align = JSON.parse(fs.readFileSync(alignFile, "utf8"));
  const best = {};
  for (const [k, v] of Object.entries(align)) {
    const id = Number(k.split("_")[0]);
    if (!best[id] || v.match > best[id].match) best[id] = v;
  }
  const bad = Object.entries(best).filter(([, v]) => v.match < 0.85);
  for (const [id, v] of bad) console.log(`  ⚠ #${id} ${(v.match * 100).toFixed(0)} % → oído: «${v.heard}»`);
  if (bad.length) console.log(`posibles fallos de pronunciación: corrige el texto (números con letras, comas) y repite con --only=${bad.map(([id]) => id).join(",")}`);
}
console.log(`copia de seguridad de la voz anterior: ${path.join(ROOT, "backup")}/`);
