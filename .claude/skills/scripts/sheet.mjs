#!/usr/bin/env node
// Dual sheet (Short 9:16 + Long 16:9) for one episode, built from what the episode already has:
//   episodes/<ep>/shots.json (text, chapter) + timing.json (voice spans) + src/<epN>/shorts.ts (derived Shorts)
//   + src/<epN>/shots.tsx (set, 3D objects, 2D refs, camera literals) + episodes/<ep>/guion.md (chapter titles).
// Writes episodes/<ep>/sheet.json and prints a retention audit (gaps > 90 s without a 3D beat).
// usage: node scripts/sheet.mjs ep16_es [--fps=30] [--last-long=121]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const ep = args.find((a) => !a.startsWith("--"));
if (!ep) { console.error("usage: node scripts/sheet.mjs <epN_lang>"); process.exit(1); }
const opt = (k, d) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.split("=")[1] : d; };
const fps = +opt("fps", 30);
const epN = ep.replace(/_(es|en)$/, "");
const root = process.cwd();
const E = (f) => path.join(root, "episodes", ep, f);
const S = (f) => path.join(root, "src", epN, f);

const shots = JSON.parse(fs.readFileSync(E("shots.json"), "utf8"));
const timing = JSON.parse(fs.readFileSync(E("timing.json"), "utf8"));
const src = fs.existsSync(S("shots.tsx")) ? fs.readFileSync(S("shots.tsx"), "utf8") : "";
const shortsSrc = fs.existsSync(S("shorts.ts")) ? fs.readFileSync(S("shorts.ts"), "utf8") : "";
const guion = fs.existsSync(E("guion.md")) ? fs.readFileSync(E("guion.md"), "utf8") : "";
const epiSrc = fs.existsSync(S("Episode.tsx")) ? fs.readFileSync(S("Episode.tsx"), "utf8") : "";
const lastLong = +opt("last-long", (epiSrc.match(/LAST_LONG\s*=\s*(\d+)/) || [])[1] || Math.max(...shots.map((s) => s.id)));

// ---- chapter titles from the script ----
const titles = {};
for (const m of guion.matchAll(/^##\s*Cap[ií]tulo\s*(\d+)\s*[—-]\s*(.+)$/gim)) titles[+m[1]] = m[2].trim();

// ---- per-shot body in shots.tsx: "  12: (...) => ..." up to the next shot key ----
const bodies = {};
{
  const re = /^ {2}(\d+): \(/gm; const hits = [...src.matchAll(re)];
  hits.forEach((h, i) => { bodies[+h[1]] = src.slice(h.index, i + 1 < hits.length ? hits[i + 1].index : undefined); });
}
const SETS = ["Hero", "Bench", "MountainScene", "SkyScene", "Garage", "Road", "Studio", "Hangar", "SeaScene", "PitScene", "Workshop", "CtaShot", "Paper", "Seventies"];
const OBJ = ["Turbo", "TurboWheel", "Engine", "OldCar", "Car", "Truck", "Biplane", "Plane", "Ship", "Bomber", "F1Car", "Plaque", "FlowLines", "Stream", "BenchDetails", "Cards", "Pinwheel"];
const ref2D = (b) => [
  ...(/<Guy\b|guy=|guide=|<Toon\b|people(?!=\{false\})/.test(b) ? ["toon"] : []),
  ...(/<(Num|Rpm)\b/.test(b) ? ["hud_number"] : []),
  ...(/CommentCTA|CtaShot/.test(b) ? ["comment_cta"] : []),
];
const V = (s) => s.split(",").map((x) => +x.trim());
const camOf = (b) => {
  const m = b.match(/(push|orbit)\(\[([^\]]+)\],\s*\[([^\]]+)\](?:,\s*([-\d.]+))?(?:,\s*([-\d.]+))?\)/);
  if (!m) return { source: "set default (code)" };
  return m[1] === "push"
    ? { move: "push", from: V(m[2]), lookAt: V(m[3]), dolly: m[4] ? +m[4] : undefined, fov: m[5] ? +m[5] : undefined }
    : { move: "orbit", from: V(m[2]), lookAt: V(m[3]), turns: m[4] ? +m[4] : undefined };
};
const beatOf = (b) =>
  /explode=/.test(b) ? "exploded_view_3d" : /cut=|cutOn|open=/.test(b) ? "cutaway_3d" : /FlowLines|Stream/.test(b) ? "flow_viz_3d"
  : /<Num\b|<Rpm\b/.test(b) ? "number_reveal" : /orbit\(/.test(b) ? "orbit_reveal" : null;

// ---- spans (Long timeline = voice timing, as Episode.tsx shotSpans) ----
const T = timing.shots;
const longT = T.filter((s) => s.id <= lastLong);
const totalLong = Math.round((longT[longT.length - 1].end + 0.6) * fps);
const span = {};
longT.forEach((s, i) => {
  const a = i === 0 ? 0 : Math.round(s.start * fps);
  const b = i + 1 < longT.length ? Math.round(longT[i + 1].start * fps) : totalLong;
  span[s.id] = [a, b];
});

// ---- derived Shorts (block lists) ----
const derived = [];
for (const m of shortsSrc.matchAll(/^\s*(\d+):\s*\[([\d,\s]+)\],?\s*(?:\/\/\s*(.*))?$/gm)) {
  const ids = m[2].split(",").map((x) => +x.trim()).filter(Boolean);
  let at = 0;
  const blocks = ids.map((id) => {
    const i = T.findIndex((s) => s.id === id); const s = T[i]; const nx = T[i + 1];
    const end = nx && nx.id !== lastLong + 1 ? nx.start : s.end + 0.35;
    const dur = Math.max(1, Math.round((Math.min(end, s.end + 0.45) - s.start) * fps));
    const b = { id, from: at, dur, longFrame: span[id] ? span[id][0] : null }; at += dur; return b;
  });
  const chs = [...new Set(ids.map((id) => shots.find((s) => s.id === id)?.chapter).filter((c) => c && c <= 5))];
  derived.push({
    id: `short_${String(m[1]).padStart(2, "0")}`, title: (m[3] || "").trim(), sourceChapter: chs.length ? `ch${chs[chs.length - 1]}` : null,
    startFrame: 0, endFrame: at + Math.round(0.3 * fps), seconds: +((at + 0.3 * fps) / fps).toFixed(1),
    cropMode: "cam9x16", composition: `${epN[0].toUpperCase()}${epN.slice(1)}Short${m[1]}-ES`.replace(/^E/, "E"), blocks,
  });
}

// ---- chapters (Long only; chapter > 5 = Shorts-only material) ----
const chapterIds = [...new Set(shots.filter((s) => s.id <= lastLong).map((s) => s.chapter))].sort((a, b) => a - b);
const chapters = chapterIds.map((c) => {
  const ids = shots.filter((s) => s.chapter === c && span[s.id]).map((s) => s.id);
  const sets = {}; ids.forEach((id) => { const st = SETS.find((n) => new RegExp(`<${n}\\b`).test(bodies[id] || "")); if (st) sets[st] = (sets[st] || 0) + 1; });
  const startFrame = Math.min(...ids.map((id) => span[id][0])), endFrame = Math.max(...ids.map((id) => span[id][1]));
  return { id: `ch${c}`, title: titles[c] || `Capítulo ${c}`, startFrame, endFrame, minutes: +((endFrame - startFrame) / fps / 60).toFixed(2),
    environmentSet: Object.entries(sets).sort((a, b) => b[1] - a[1])[0]?.[0] || null, sets: Object.keys(sets), bakedClip: null, render: `out/chapters/${ep}_ch${c}.mp4` };
});

// ---- shots ----
const inShort = (id) => derived.filter((d) => d.blocks.some((b) => b.id === id)).map((d) => d.id);
const sheetShots = shots.map((s) => {
  const b = bodies[s.id] || "";
  const sp = span[s.id] || null;
  const shortsOf = inShort(s.id);
  return {
    id: s.id, chapterId: `ch${s.chapter}`, a: sp ? sp[0] : null, b: sp ? sp[1] : null,
    hookType: derived.some((d) => d.blocks[0]?.id === s.id) ? "short_open_hook" : s.id === 1 ? "cold_open_hook" : null,
    beat: beatOf(b), text: s.text,
    fixed2DRefs: ref2D(b),
    environmentSet: SETS.find((n) => new RegExp(`<${n}\\b`).test(b)) || null,
    objects3D: OBJ.filter((n) => new RegExp(`<${n}\\b|\\b${n}\\b=`).test(b)),
    cam16x9: camOf(b),
    cam9x16: { source: "same rig, VerticalCtx (V_FOV, HUD lifted out of the bottom 20 %)", ...(shortsOf.length ? { usedIn: shortsOf } : {}) },
    longOnly: !shortsOf.length && s.id <= lastLong, shortOnly: s.id > lastLong,
  };
});

// ---- retention beats on the Long: 3D events; flag gaps > 90 s ----
const beats = sheetShots.filter((s) => s.a != null && s.beat).map((s) => ({ frame: s.a, t: +(s.a / fps).toFixed(1), type: s.beat, shot: s.id, targetAsset: s.objects3D[0] || s.environmentSet }));
const strong = beats.filter((b) => b.type !== "number_reveal");
const gaps = [];
for (let i = 0, prev = 0; i <= strong.length; i++) {
  const f = i < strong.length ? strong[i].frame : totalLong;
  if (f - prev > 90 * fps) gaps.push({ fromS: +(prev / fps).toFixed(0), toS: +(f / fps).toFixed(0), seconds: +((f - prev) / fps).toFixed(0) });
  prev = f;
}

const sheet = {
  episodeId: ep, format: "long", fps, aspectTargets: ["16:9", "9:16"],
  compositions: { long: `${epN[0].toUpperCase()}${epN.slice(1)}Long-${ep.endsWith("_en") ? "EN" : "ES"}`, shortStill: `${epN[0].toUpperCase()}${epN.slice(1)}VShot-ES` },
  durationFrames: totalLong, durationMinutes: +(totalLong / fps / 60).toFixed(2),
  fixed2DAssets: { toons: ["src/engine/Toon.tsx", "cast.ts"], bubblesAndHud: ["src/engine/CommentCard.tsx", "src/engine/CommentCTA.tsx", "Marks", "Num/Rpm pills"], layer: "LAYER_CHAR", mutable: false },
  assetsCache: { enabled: false, dir: `public/cache/${ep}`, entries: {} },
  chapters, retentionBeats: beats, retentionGaps: gaps, derivedShorts: derived, shots: sheetShots,
};
fs.writeFileSync(E("sheet.json"), JSON.stringify(sheet, null, 2) + "\n");

console.log(`sheet → episodes/${ep}/sheet.json  (${(totalLong / fps / 60).toFixed(1)} min Long, ${chapters.length} chapters, ${sheetShots.length} shots, ${derived.length} Shorts)`);
for (const c of chapters) console.log(`  ${c.id} ${String(c.minutes).padStart(5)} min  ${c.environmentSet ?? "-"}  ${c.title}`);
for (const d of derived) console.log(`  ${d.id} ${d.seconds}s ${d.seconds > 60 ? "⚠ >60 s" : "✓"}  [${d.blocks.map((b) => b.id).join(" ")}]`);
console.log(`  retention beats: ${beats.length} (${strong.length} 3D)  gaps > 90 s: ${gaps.length ? gaps.map((g) => `${g.fromS}-${g.toS}s`).join(", ") : "none"}`);
