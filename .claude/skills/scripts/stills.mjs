// Visual QA stills (skill step 7.2 — the self-check loop). Bundles once, opens ONE browser, renders the stills in parallel.
//
//   node scripts/stills.mjs 1 2 3 [--frame=20] [--comp=Ep8Shot] [--prefix=ep8_]          (as before)
//   node scripts/stills.mjs --ep=ep16_es --all --comp=Ep16VShot-ES --at=0.15,0.85 --sheet  (every shot, 2 frames each + contact sheet)
//   node scripts/stills.mjs --ep=ep16_es 1 2 3 --at=0.5 --sheet
//
// --ep=<episodes folder>  reads episodes/<ep>/timing.json (shot ids + durations, needed by --all and --at)
// --all                   every shot id of the episode
// --at=a,b,…              frames as fractions of each shot's duration (0 = first frame, 1 = last) instead of --frame
// --sheet                 also writes out/stills/<prefix>sheet.jpg (labelled thumbnails of everything rendered)
// --scale=0.5             render scale (faster drafts; final check at 1)
// --concurrency=2         stills rendered at the same time
// --safe-overlay         also writes <prefix>sNN_safe.png with the 9:16 platform-UI zones and every flagged box drawn on
// Safe zone (9:16 comps): every visible text block of the overlay (pills, cards, CTA) is measured in the page and
// checked against the platform UI: top bar (y < 8 %), caption/username strip (y > 80 %), right action rail
// (x > 86 %, 40–85 % height). Hits are printed and written to out/stills/<prefix>safe.json.
// Output: out/stills/<prefix>sNN.png (one frame) or <prefix>sNN_fK.png (several). LOOK AT EVERY ONE before you render.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const flag = (k) => args.includes(`--${k}`);
const frameArg = Number(opt("frame", "20"));
const comp = opt("comp", "Shot");
const prefix = opt("prefix", "");
const ext = opt("ext", "png").replace(/^\./, "");
const ep = opt("ep", "");
const at = opt("at", "") ? opt("at", "").split(",").map(Number) : null;
const scale = Number(opt("scale", "1"));
const conc = Number(opt("concurrency", "2"));
const browserArg = opt("browser-executable", "");
const glArg = opt("gl", "angle");

const timing = ep ? JSON.parse(fs.readFileSync(`episodes/${ep}/timing.json`, "utf8")) : null;
let ids = args.filter((a) => !a.startsWith("--")).map(Number);
if (flag("all")) {
  if (!timing) throw new Error("--all needs --ep=<episode folder>");
  ids = timing.shots.map((s) => s.id);
}
if (!ids.length) throw new Error("no shot ids (pass ids or --ep=… --all)");
const durOf = (id) => {
  const i = timing?.shots.findIndex((s) => s.id === id) ?? -1;
  if (i < 0) return 300;
  const s = timing.shots[i];
  const next = timing.shots[i + 1];
  return Math.max(2, Math.round(((next ? next.start : s.end + 0.7) - s.start) * 30));
};

fs.mkdirSync("out/stills", { recursive: true });
execSync("npx remotion bundle src/index.ts --out-dir=out/bundle --log=error", { stdio: "inherit" });
const serveUrl = path.resolve("out/bundle");
const CLOUD_SHELL = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browserExecutable = browserArg || process.env.REMOTION_BROWSER || (fs.existsSync(CLOUD_SHELL) ? CLOUD_SHELL : null);
const chromiumOptions = { gl: glArg };
const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions });

const jobs = [];
for (const id of ids) {
  const frames = at ? at.map((f) => Math.min(durOf(id) - 1, Math.max(0, Math.round(f * (durOf(id) - 1))))) : [frameArg];
  frames.forEach((frame, k) => {
    const name = `${prefix}s${String(id).padStart(2, "0")}${frames.length > 1 ? `_f${k + 1}` : ""}.${ext}`;
    jobs.push({ id, frame, name });
  });
}
const failed = [];
const SAFE_ZONES = [
  { name: "top bar", x0: 0, y0: 0, x1: 1, y1: 0.08 },
  { name: "caption/username strip", x0: 0, y0: 0.8, x1: 1, y1: 1 },
  { name: "right action rail", x0: 0.86, y0: 0.4, x1: 1, y1: 0.85 },
];
const safe = {};   // job name -> [{ text, zone, overlap }]
const overlapFrac = (b, z) => {
  const w = Math.max(0, Math.min(b.x + b.w, z.x1) - Math.max(b.x, z.x0)), h = Math.max(0, Math.min(b.y + b.h, z.y1) - Math.max(b.y, z.y0));
  return (w * h) / Math.max(1e-6, b.w * b.h);
};
const onLogFor = (j) => ({ text }) => {
  if (!text || !text.startsWith("SAFE ")) return;
  try {
    const { items } = JSON.parse(text.slice(5));
    const hits = [];
    for (const b of items) for (const z of SAFE_ZONES) { const f = overlapFrac(b, z); if (f > 0.2) hits.push({ text: b.t, zone: z.name, overlap: Math.round(f * 100), box: b }); }
    safe[j.name] = hits;
  } catch {}
};
let next = 0;
const worker = async () => {
  while (next < jobs.length) {
    const j = jobs[next++];
    try {
      const composition = await selectComposition({ serveUrl, id: comp, inputProps: { id: j.id }, puppeteerInstance: browser, browserExecutable, chromiumOptions, logLevel: "error", timeoutInMilliseconds: 240000 });
      await renderStill({ composition, serveUrl, output: `out/stills/${j.name}`, frame: Math.min(j.frame, composition.durationInFrames - 1), inputProps: { id: j.id }, puppeteerInstance: browser, browserExecutable, chromiumOptions, scale, timeoutInMilliseconds: 240000, onBrowserLog: onLogFor(j), imageFormat: ext === "jpg" || ext === "jpeg" ? "jpeg" : "png", logLevel: "error", overwrite: true });
      process.stdout.write(".");
    } catch (e) {
      failed.push(`${j.name}: ${String(e?.message ?? e).split("\n")[0]}`);
      process.stdout.write("x");
    }
  }
};
await Promise.all(Array.from({ length: Math.max(1, conc) }, worker));
await browser.close({ silent: true });
console.log(`\nstills in out/stills: ${jobs.length - failed.length}/${jobs.length}`);
if (failed.length) console.log("FAILED (fix these first):\n  " + failed.join("\n  "));

const flagged = Object.entries(safe).filter(([, h]) => h.length);
if (Object.keys(safe).length) {
  fs.writeFileSync(`out/stills/${prefix}safe.json`, JSON.stringify(safe, null, 1));
  if (flagged.length) {
    console.log(`SAFE ZONE: ${flagged.length} still(s) with overlay text under the 9:16 platform UI:`);
    for (const [n, h] of flagged) console.log(`  ${n}: ` + h.map((x) => `"${x.text}" in ${x.zone} (${x.overlap} %)`).join("; "));
  } else console.log(`safe zone: OK (${Object.keys(safe).length} stills checked)`);
  if (flag("safe-overlay")) {
    for (const j of jobs) {
      if (!(j.name in safe)) continue;
      const src = `out/stills/${j.name}`, dst = src.replace(/\.(png|jpe?g)$/, "_safe.png");
      try {
        const [W, H] = execSync(`identify -format "%w %h" ${src}`).toString().split(" ").map(Number);
        const zones = SAFE_ZONES.map((z) => `-fill "rgba(255,40,40,0.18)" -draw "rectangle ${z.x0 * W},${z.y0 * H} ${z.x1 * W},${z.y1 * H}"`).join(" ");
        const boxes = safe[j.name].map((x) => `-fill none -stroke "#ff2a2a" -strokewidth 5 -draw "rectangle ${x.box.x * W},${x.box.y * H} ${(x.box.x + x.box.w) * W},${(x.box.y + x.box.h) * H}"`).join(" ");
        execSync(`convert ${src} ${zones} ${boxes} ${dst}`);
      } catch {}
    }
  }
}

if (flag("sheet")) {
  const ok = jobs.filter((j) => !failed.some((f) => f.startsWith(j.name)));
  const list = ok.map((j) => `-label "${j.id}${j.name.includes("_f") ? " · " + j.name.split("_f")[1].split(".")[0] : ""}" out/stills/${j.name}`).join(" ");
  const sheet = `out/stills/${prefix}sheet.jpg`;
  try {
    // ImageMagick 7 on Windows only answers to `magick montage` (plain `montage` fails there); IM6 / Linux keep `montage`
    const args = `${list} -tile ${at && at.length > 1 ? at.length * 3 : 6}x -geometry 270x480+3+3 -pointsize 22 -background "#222" -fill white ${sheet}`;
    try { execSync(`magick montage ${args}`, { stdio: "inherit" }); } catch { execSync(`montage ${args}`, { stdio: "inherit" }); }
    console.log("contact sheet:", sheet);
  } catch {
    console.log("contact sheet skipped (ImageMagick `montage` not found)");
  }
}
if (failed.length) process.exit(1);
