// Pre-publish check: scores a finished episode BEFORE it is posted (Step 11 of the skill, the "Check" gate).
// Usage: node scripts/check.mjs <ep> [--video=path.mp4] [--no-video]
//   e.g. node scripts/check.mjs ep15_es
// Writes episodes/<ep>/check.md (score, every rule with PASS / WARN / FAIL, the manual checklist) and
// episodes/<ep>/out/check_sheet.png (one frame every 2 s with the Instagram/TikTok UI zones drawn in red).
// Exit code 1 if any FAIL: fix it, re-render, run it again. WARNs are allowed but must be justified in check.md.
// Thresholds come from insights/playbook.md rule 1 and SKILL.md step 5 (hard limits); change them there and here together.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const LIMITS = {
  maxDur: 60, targetDur: [45, 55], // playbook rule 1
  pace: [3.0, 3.6],                 // words per second
  shots: [10, 16], avgShot: [3.5, 5], maxShot: 6.5,
  firstWord: 0.35,                  // s until the first spoken word (frame 0 must already talk)
  hookWords: 9,                     // shot 1 line (29 Nov review: hook ≤ 1.5 s of voice, 6–9 words) — FAIL since 6 Dec (lata: 13 words → 38 % at 3 s)
  hookEnd: [2.5, 3.0],              // s: hook voice line ends by 2.5 (WARN above) / 3.0 (FAIL above). 6 Dec: servo 2.4 s; aviones 3.4 s → 53 % at 3 s; lata 4.2 s → 38 %
  captionCta: 125,                  // chars: the comment keyword must be inside the visible part of the caption (IG cuts at ~125). OrganicSales guide #7
  secondLine: 2.5,                  // s: the 2nd voice line starts before this
  titleMax: 60, tags: [3, 5],
  lufs: [-16, -12], truePeak: -1,   // what IG / TikTok / YouTube normalise to (≈ -14 LUFS)
  staticMax: 2.0,                   // s without a visible picture change
  frame0Min: 18,                    // mean luma 0–255 of frame 0: below = black / fade-in
};

const ep = process.argv[2];
if (!ep) throw new Error("Usage: node scripts/check.mjs <ep> [--video=path.mp4] [--no-video]");
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=").slice(1).join("=");
const dir = path.join("episodes", ep);
const read = (f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), "utf8") : null);
const json = (f) => { const t = read(f); return t ? JSON.parse(t) : null; };
const rows = []; // { area, rule, status, detail }
const add = (area, rule, ok, detail, warnOnly = false) => rows.push({ area, rule, status: ok === null ? "SKIP" : ok ? "PASS" : warnOnly ? "WARN" : "FAIL", detail });
const inR = (v, [a, b]) => v >= a && v <= b;
const f1 = (x) => (Math.round(x * 10) / 10).toString();

const timing = json("timing.json"), shots = json("shots.json"), sound = json("sound.json");
const story = read("story.md"), upload = read("upload.md");
const lang = /_en\b|_en_/.test(ep) ? "en" : "es";

// ---------- 1. Files ----------
for (const [f, v] of [["timing.json", timing], ["shots.json", shots], ["sound.json", sound], ["story.md", story], ["upload.md", upload]])
  add("Archivos", `Existe ${f}`, !!v, v ? "ok" : "falta");

// ---------- 2. Script and timing ----------
if (timing) {
  const total = timing.total, words = timing.shots.flatMap((s) => s.words || []);
  const lens = timing.shots.map((s, i) => (i + 1 < timing.shots.length ? timing.shots[i + 1].start : total) - (i === 0 ? 0 : s.start));
  add("Guion", `Duración ≤ ${LIMITS.maxDur} s`, total <= LIMITS.maxDur, `${f1(total)} s`);
  add("Guion", `Duración en la zona del playbook (${LIMITS.targetDur.join("–")} s)`, inR(total, LIMITS.targetDur), `${f1(total)} s`, true);
  const pace = words.length / total;
  add("Guion", `Ritmo ${LIMITS.pace.join("–")} palabras/s`, inR(pace, LIMITS.pace), `${pace.toFixed(2)} palabras/s (${words.length} palabras)`, true);
  add("Guion", `Planos ${LIMITS.shots.join("–")}`, inR(lens.length, LIMITS.shots), `${lens.length} planos`);
  const avg = total / lens.length;
  add("Guion", `Plano medio ${LIMITS.avgShot.join("–")} s`, inR(avg, LIMITS.avgShot), `${f1(avg)} s`, true);
  const longest = lens.reduce((m, l, i) => (l > m.l ? { l, id: timing.shots[i].id } : m), { l: 0 });
  add("Guion", `Ningún plano > ${LIMITS.maxShot} s`, longest.l <= LIMITS.maxShot, `más largo: plano ${longest.id}, ${f1(longest.l)} s`, true);
  const w0 = words[0]?.start ?? 99;
  add("Gancho", `La voz arranca en ≤ ${LIMITS.firstWord} s`, w0 <= LIMITS.firstWord, `primera palabra a ${w0.toFixed(2)} s`);
  const l2 = timing.shots[1]?.words?.[0]?.start ?? timing.shots[1]?.start;
  if (l2 != null) add("Gancho", `La 2.ª frase empieza antes de ${LIMITS.secondLine} s`, l2 <= LIMITS.secondLine, `a ${l2.toFixed(2)} s`, true);
  const h1 = timing.shots[0]?.words?.at(-1)?.end ?? timing.shots[0]?.end;
  if (h1 != null) {
    add("Gancho", `La frase del gancho termina en ≤ ${LIMITS.hookEnd[1]} s (bloqueo)`, h1 <= LIMITS.hookEnd[1], `termina a ${h1.toFixed(2)} s`);
    add("Gancho", `La frase del gancho termina en ≤ ${LIMITS.hookEnd[0]} s (objetivo)`, h1 <= LIMITS.hookEnd[0], `termina a ${h1.toFixed(2)} s`, true);
  }
  if (timing.tempo) add("Voz", "Voz sin acelerar más de ×1,15 (regla del paso 5)", timing.tempo <= 1.15, `tempo ×${timing.tempo}`, true);
}
if (shots) {
  const s1 = shots[0]?.text || "";
  const n1 = s1.split(/\s+/).filter(Boolean).length;
  add("Gancho", `Frase 1 ≤ ${LIMITS.hookWords} palabras`, n1 <= LIMITS.hookWords, `${n1} palabras: «${s1}»`);
  // bridge lines without information (playbook rule 3): lata «Tranquilo: hoy te enseño cómo la hacen» → 16 % left at 10 s
  const bridge = /(tranquil[oa]|no te preocupes|hoy te (enseño|traigo|cuento|explico)|te voy a (enseñar|contar|explicar)|don'?t worry|today i'?ll|i'?m going to show|let me show you)/i;
  const early = shots.slice(0, 3).find((s) => bridge.test(s.text || ""));
  add("Gancho", "Sin frase puente sin datos en los planos 1–3", !early, early ? `plano ${early.id}: «${early.text}»` : "ok");
  // HookTitle (src/engine/HookTitle.tsx): 2–5 word headline on frame 0 for viewers on mute (6 Dec review, guide #8)
  const ht = shots[0]?.hookTitle;
  const htWords = ht ? `${ht.top || ""} ${ht.accent || ""}`.split(/\s+/).filter(Boolean).length : 0;
  add("Gancho", "Titular del gancho en el fotograma 0 (hookTitle en el plano 1, 2–5 palabras)", !!ht && htWords >= 2 && htWords <= 5, ht ? `«${ht.top} / ${ht.accent}» (${htWords} palabras)` : "falta \"hookTitle\" en el plano 1 de shots.json");
  const greet = /^(hola|hoy (os|te) (voy|cuento)|bienvenid|hi\b|hey\b|today i|welcome|in this video|en este v[ií]deo)/i;
  add("Gancho", "Sin saludo ni «hoy os cuento» al principio", !greet.test(s1.trim()), greet.test(s1.trim()) ? "empieza saludando" : "ok");
  const loops = lang === "es" ? /(pero eso no es|lo m[aá]s loco|aqu[ií] viene|y ahora|lo mejor|el truco|espera|alguien me pregunt|pero hay|el secreto)/i : /(but that'?s not|crazy part|here'?s the|wait|the trick|it gets)/i;
  // a loop = a loop phrase, or a question left open in the middle of the Short (not the hook, not the outro)
  const nLoops = shots.filter((s, i) => loops.test(s.text || "") || (i > 0 && i < shots.length - 2 && /\?/.test(s.text || ""))).length;
  add("Retención", "Al menos 2 bucles abiertos («pero eso no es lo más loco»…)", nLoops >= 2, `${nLoops} frases de bucle detectadas`, true);
  const cta = shots.find((s) => s.cta);
  add("CTA", "Plano de «Comenta PALABRA» (obligatorio)", !!cta, cta ? `plano ${cta.id}, palabra «${cta.cta.keyword}»` : "no hay ningún plano con cta");
  if (cta && upload) add("CTA", "La palabra del CTA está en upload.md (respuesta automática)", upload.toUpperCase().includes(String(cta.cta.keyword).toUpperCase()), cta.cta.keyword);
  // every number said on screen must appear in the fact-check table of story.md
  if (story) {
    const table = story.slice(story.search(/## (Verificaci|Fact)/i) >= 0 ? story.search(/## (Verificaci|Fact)/i) : story.length);
    const norm = (x) => x.replace(/[.\s ]/g, "").replace(",", ".");
    const nums = [...new Set(shots.flatMap((s) => (s.text || "").match(/\d[\d.,]*/g) || []).map((x) => x.replace(/[.,]$/, "")))];
    const tableN = norm(table);
    const missing = nums.filter((n) => !tableN.includes(norm(n)));
    add("Datos", "Cada número del guion aparece en la tabla de verificación", missing.length === 0, missing.length ? `sin fuente: ${missing.join(", ")}` : `${nums.length} números, todos con fila`, true);
  }
}
if (story) {
  const sec = story.search(/## (Verificaci|Fact)/i);
  const tbl = sec >= 0 ? story.slice(sec) : "";
  const tRows = tbl.split("\n").filter((l) => /^\|/.test(l) && !/^\|[-\s|]+\|$/.test(l)).slice(1);
  const urls = (tbl.match(/https?:\/\/[^\s)|]+/g) || []).length;
  add("Datos", "Tabla de verificación con fuentes", tRows.length >= 3, `${tRows.length} afirmaciones, ${urls} enlaces`);
  const weak = tRows.filter((r) => !/https?:\/\/|patente|US \d|ISO|norma|paper|doi/i.test(r)).length;
  add("Datos", "Dos fuentes por afirmación (o una primaria)", weak === 0, weak ? `${weak} filas sin enlace ni fuente primaria` : "ok", true);
  add("Brief", "Performance brief del Paso 0 en story.md", /## Performance brief/i.test(story), /## Performance brief/i.test(story) ? "ok" : "falta: ejecutar performance-review");
  const exp = story.match(/Experimento[^\n]*|Experiment[^\n]*/i)?.[0];
  add("Brief", "El episodio declara su experimento (o «control»)", !!exp || /control/i.test(upload || ""), exp ? exp.slice(0, 90) : "no encontrado", true);
}

// ---------- 3. Upload package ----------
if (upload) {
  const title = upload.match(/T[ií]tulo[^:]*:\s*(.+)/i)?.[1]?.trim() || upload.match(/Title[^:]*:\s*(.+)/i)?.[1]?.trim();
  add("Publicación", `Título ≤ ${LIMITS.titleMax} caracteres`, !!title && [...title].length <= LIMITS.titleMax, title ? `${[...title].length}: «${title}»` : "sin título", true);
  const tags = (upload.match(/#\p{L}[\p{L}\d_]*/gu) || []).length;
  add("Publicación", `${LIMITS.tags.join("–")} hashtags`, inR(tags, LIMITS.tags), `${tags} hashtags`, true);
  add("Publicación", "Etiqueta de serie «¿Cómo se hace? #N» / «How Is It Made? #N»", /c[oó]mo se hace\?\s*#\d+|how is it made\?\s*#\d+/i.test(upload), /c[oó]mo se hace\?\s*#\d+|how is it made\?\s*#\d+/i.test(upload) ? "ok" : "falta en upload.md", true);
  // OrganicSales guide #7: the CTA goes in the first lines of the caption, not at the end (most people never tap «más»)
  const kw = shots?.find((x) => x.cta)?.cta?.keyword;
  const desc = upload.match(/(?:Descripci[oó]n|Description)[^:\n]*:\s*\n?([^\n]+)/i)?.[1] || "";
  if (kw) {
    const visible = `${title || ""} ${desc}`.slice(0, (title || "").length + 1 + LIMITS.captionCta);
    const ctaRe = new RegExp(`(comenta|comment)\\W{0,3}${kw.normalize("NFD").replace(/\p{M}/gu, "")}`, "i");
    const hit = ctaRe.test(visible.normalize("NFD").replace(/\p{M}/gu, ""));
    add("CTA", `«Comenta ${kw}» en las primeras ${LIMITS.captionCta} letras del texto (bajo el título)`, hit, hit ? "ok" : `la descripción empieza: «${desc.slice(0, 70)}…»`);
  }
  add("Publicación", "Hora de publicación planificada (≥ 3 h entre posts de la misma cuenta)", /Hora de publicaci[oó]n|Posting time/i.test(upload), /Hora de publicaci[oó]n|Posting time/i.test(upload) ? "ok" : "falta «Hora de publicación:» en upload.md", true);
  add("Publicación", "Fuentes en la descripción", /https?:\/\//.test(upload), /https?:\/\//.test(upload) ? "ok" : "sin enlaces");
  const thumb = upload.match(/thumbnail_(short|long)_\d+\.png/)?.[0];
  const thumbPath = thumb && path.join(dir, "out", thumb);
  add("Publicación", "Miniatura elegida y exportada", !!thumb && fs.existsSync(thumbPath), thumb ? (fs.existsSync(thumbPath) ? thumb : `${thumb} no existe en out/`) : "no se nombra ninguna");
}

// ---------- 4. Sound ----------
const beatsF = path.join("public", ep, "beats.json");
if (sound) {
  const beats = fs.existsSync(beatsF) ? JSON.parse(fs.readFileSync(beatsF, "utf8")) : null;
  add("Sonido", "Música sincronizada con los cortes (\"sync\": \"cuts\")", sound.sync === "cuts" && !!beats?.cuts?.length && beats.cuts.every((c) => c.onBeat),
    beats?.cuts?.length ? `${beats.cuts.filter((c) => c.onBeat).length}/${beats.cuts.length} cortes en el pulso, ${beats.bpmRange?.join("–")} bpm` : "sin sync: añade \"sync\": \"cuts\" a sound.json y vuelve a lanzar sound.mjs", true);
  add("Sonido", "Al menos un silencio antes de un giro (\"breaks\")", (sound.breaks || []).length > 0, (sound.breaks || []).length ? `antes de los planos ${sound.breaks.join(", ")}` : "ninguno", true);
  add("Sonido", "Efectos de sonido en el gancho (plano 1)", (sound.sfx || []).some((s) => s.shot === 1), `${(sound.sfx || []).filter((s) => s.shot === 1).length} efectos en el plano 1`, true);
}

// ---------- 5. The rendered video ----------
const ff = (args) => spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...args], { encoding: "buffer", maxBuffer: 1 << 28 });
const outDir = path.join(dir, "out");
const video = arg("video") || (fs.existsSync(outDir) ? fs.readdirSync(outDir).filter((f) => /^episode.*\.mp4$/.test(f) && !/long/i.test(f)).map((f) => path.join(outDir, f))[0] : null);
if (process.argv.includes("--no-video")) add("Vídeo", "Render", null, "omitido (--no-video)");
else if (!video || !fs.existsSync(video)) add("Vídeo", "Existe el render del Short", false, "no hay out/episode*.mp4: renderiza antes de revisar");
else {
  const pr = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate:format=duration", "-of", "json", video], { encoding: "utf8" });
  const info = JSON.parse(pr.stdout || "{}");
  const v = info.streams?.find((s) => s.codec_type === "video"), a = info.streams?.find((s) => s.codec_type === "audio");
  const dur = +info.format?.duration;
  add("Vídeo", "1080×1920 (9:16)", v?.width === 1080 && v?.height === 1920, v ? `${v.width}×${v.height}, ${v.r_frame_rate} fps` : "sin vídeo");
  add("Vídeo", "Tiene audio", !!a, a ? "ok" : "sin pista de audio");
  if (timing) add("Vídeo", "Duración del render = timing.json (+ cola)", Math.abs(dur - timing.total) < 1.5, `${f1(dur)} s vs ${f1(timing.total)} s`);
  if (a) {
    const r = ff(["-i", video, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr.toString();
    const I = +(r.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)[0];
    const tp = +(r.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop()?.match(/-?[\d.]+/)[0];
    add("Vídeo", `Volumen ${LIMITS.lufs.join(" a ")} LUFS (las apps normalizan a ≈ -14)`, inR(I, LIMITS.lufs), `${I} LUFS`, true);
    add("Vídeo", `Pico real ≤ ${LIMITS.truePeak} dBTP`, tp <= LIMITS.truePeak, `${tp} dBTP`, true);
  }
  // frame 0: not black, not a fade-in
  const f0 = ff(["-i", video, "-vf", "select=eq(n\\,0),scale=54:96,format=gray", "-frames:v", "1", "-f", "rawvideo", "-"]).stdout;
  const luma0 = f0.length ? f0.reduce((s, x) => s + x, 0) / f0.length : 0;
  add("Gancho", "Fotograma 0 con imagen (sin negro ni fundido)", luma0 >= LIMITS.frame0Min, `luminancia media ${luma0.toFixed(0)}/255`);
  // static stretches: picture must change at least every 2 s
  const FPS = 6, W = 36, H = 64;
  const raw = ff(["-i", video, "-vf", `fps=${FPS},scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"]).stdout;
  const n = Math.floor(raw.length / (W * H)), diffs = [];
  for (let i = 1; i < n; i++) { let s = 0; for (let j = 0; j < W * H; j++) s += Math.abs(raw[i * W * H + j] - raw[(i - 1) * W * H + j]); diffs.push(s / (W * H)); }
  // a window "moves" if the picture drifted enough within it (slow camera glides count)
  const still = []; let runStart = null;
  const win = FPS; // 1 s windows
  for (let i = 0; i + win <= n - 1; i++) {
    let s = 0; for (let j = 0; j < W * H; j++) s += Math.abs(raw[(i + win) * W * H + j] - raw[i * W * H + j]);
    const moved = s / (W * H) > 2.0;
    const t = i / FPS;
    if (!moved && runStart === null) runStart = t;
    if (moved && runStart !== null) { if (t + 1 - runStart > LIMITS.staticMax) still.push([runStart, t + 1]); runStart = null; }
  }
  if (runStart !== null && n / FPS - runStart > LIMITS.staticMax) still.push([runStart, n / FPS]);
  add("Retención", `La imagen cambia al menos cada ${LIMITS.staticMax} s`, still.length === 0, still.length ? `tramos quietos: ${still.map(([a, b]) => `${f1(a)}–${f1(b)} s`).join(", ")}` : "ok", true);
  // contact sheet, one frame every 2 s, with the app UI zones in red (bottom 20 %: caption + buttons; right 12 %: like/share column)
  const sheet = path.join(outDir, "check_sheet.png");
  const cols = 8, rowsN = Math.ceil(dur / 2 / cols);
  ff(["-y", "-i", video, "-vf",
    `fps=1/2,scale=270:480,drawbox=x=0:y=ih*0.8:w=iw:h=ih*0.2:color=red@0.9:t=3,drawbox=x=iw*0.88:y=ih*0.35:w=iw*0.12:h=ih*0.45:color=red@0.9:t=3,drawbox=x=0:y=0:w=iw:h=ih*0.08:color=red@0.9:t=3,drawtext=text='%{pts\\:gmtime\\:0\\:%M\\\\\\:%S}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6,tile=${cols}x${rowsN}`,
    "-frames:v", "1", sheet]);
  add("Vídeo", "Hoja de control generada", fs.existsSync(sheet), fs.existsSync(sheet) ? path.relative(".", sheet) : "ffmpeg no pudo generarla", true);
}

// ---------- score + report ----------
const scored = rows.filter((r) => r.status !== "SKIP");
const pts = scored.reduce((s, r) => s + (r.status === "PASS" ? 1 : r.status === "WARN" ? 0.5 : 0), 0);
const score = Math.round((100 * pts) / Math.max(1, scored.length));
const fails = rows.filter((r) => r.status === "FAIL"), warns = rows.filter((r) => r.status === "WARN");
const verdict = fails.length ? "NO PUBLICAR: hay fallos" : warns.length > 4 ? "PUBLICABLE CON DUDAS: justifica los avisos" : "LISTO PARA PUBLICAR";
const icon = { PASS: "✅", WARN: "⚠️", FAIL: "❌", SKIP: "➖" };
const manual = [
  "Fotograma 0: el objeto es grande y ya está haciendo la acción del gancho (mira la primera casilla de check_sheet.png).",
  "Subtítulos y texto clave fuera de las zonas rojas de check_sheet.png (las tapa la interfaz de Instagram/TikTok).",
  "En silencio se entiende: con los subtítulos solos se sigue la historia (mucha gente lo ve sin sonido).",
  "Cada número dicho aparece en pantalla como contador (<Counter>).",
  "El gancho se cumple: lo que promete la frase 1 se paga antes del final.",
  "El último plano muestra la metáfora completa y el CTA se lee en menos de 2 s.",
  "La miniatura se entiende a 1/4 de tamaño (como se ve en la cuadrícula del perfil).",
  "La música no tapa la voz en ningún momento (escúchalo con el móvil, no con cascos).",
  "Primera frase del texto de la publicación = título (para que el Paso 0 encuentre el vídeo).",
  "Se publica desde la app de cada red (no desde un programador), con la miniatura elegida como portada.",
];
const md = [
  `# ${ep} — Revisión antes de publicar`, "",
  `Fecha: ${new Date().toISOString().slice(0, 10)} · **Nota: ${score}/100** · **${verdict}**`,
  `${rows.filter((r) => r.status === "PASS").length} ✅ · ${warns.length} ⚠️ · ${fails.length} ❌${video ? ` · vídeo: \`${path.relative(".", video)}\`` : ""}`, "",
  "## Comprobaciones automáticas", "", "| | Área | Regla | Resultado |", "|---|---|---|---|",
  ...rows.map((r) => `| ${icon[r.status]} | ${r.area} | ${r.rule} | ${r.detail.replace(/\|/g, "/")} |`), "",
  "## Revisión manual (mira `out/check_sheet.png` y el vídeo en el móvil; marca cada casilla)", "",
  ...manual.map((m) => `- [ ] ${m}`), "",
  "## Avisos justificados", "", warns.length ? "_Escribe aquí por qué se publica igualmente con cada ⚠️ (o corrígelo)._" : "_Ninguno._", "",
];
fs.writeFileSync(path.join(dir, "check.md"), md.join("\n"));
console.log(`${ep}: ${score}/100 — ${verdict}`);
for (const r of rows.filter((r) => r.status === "FAIL" || r.status === "WARN")) console.log(`  ${icon[r.status]} ${r.area}: ${r.rule} → ${r.detail}`);
console.log(`→ ${path.join(dir, "check.md")}`);
process.exit(fails.length ? 1 : 0);
