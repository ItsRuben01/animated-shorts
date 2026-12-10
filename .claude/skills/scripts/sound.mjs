// Music + ambience + sound effects, all made in code (free, no licence worries).
// Usage: node scripts/sound.mjs ep1   -> public/ep1/bed.wav (everything except the voice)
// Reads episodes/<ep>/timing.json (shot start times) and episodes/<ep>/sound.json:
//   { "bpm": 108, "key": "D", "music": 0.16, "amb": { "<shot id>": "wind" | "pub" | "room" | "desk" },
//     "sfx": [ { "shot": 12, "at": 0.9, "type": "coin", "onBeat"?: true }, ... ],
//     "sync"?: "cuts", "breaks"?: [5, 9], "breakBeats"?: 1, "hit"?: 1, "maxBend"?: 0.12 }   (beat sync, see below)
import fs from "node:fs";
import path from "node:path";

const ep = process.argv[2] || "ep1";
const SR = 44100;
const T = JSON.parse(fs.readFileSync(path.join("episodes", ep, "timing.json"), "utf8"));
const S = JSON.parse(fs.readFileSync(path.join("episodes", ep, "sound.json"), "utf8"));
const TAIL = 0.7, total = T.total + TAIL, N = Math.ceil(total * SR);
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const shotStart = (id) => { const i = T.shots.findIndex((s) => s.id === id); return i <= 0 ? 0 : T.shots[i].start; };
const shotEnd = (id) => { const i = T.shots.findIndex((s) => s.id === id); return i + 1 < T.shots.length ? T.shots[i + 1].start : total; };
const add = (buf, t0, gain = 1, pan = 0) => { const o = Math.round(t0 * SR); const gl = gain * Math.min(1, 1 - pan), gr = gain * Math.min(1, 1 + pan);
  for (let i = 0; i < buf.length && o + i < N; i++) if (o + i >= 0) { L[o + i] += buf[i] * gl; R[o + i] += buf[i] * gr; } };

// ---- instruments ----
const pluck = (f, dur = 0.6, bright = 0.5) => { // Karplus-Strong pizzicato
  const n = Math.round(dur * SR), p = Math.max(2, Math.round(SR / f)), d = new Float32Array(p), out = new Float32Array(n);
  for (let i = 0; i < p; i++) d[i] = rnd() * 2 - 1;
  let idx = 0, last = 0;
  for (let i = 0; i < n; i++) { const v = d[idx]; const nv = (v * bright + last * (1 - bright)) * 0.996; last = v; d[idx] = nv; out[i] = v * Math.exp(-i / (SR * dur * 0.35)); idx = (idx + 1) % p; }
  return out;
};
const bell = (f, dur = 1.2) => { const n = Math.round(dur * SR), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; o[i] = (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 6)) * Math.exp(-t * 3.2) * Math.min(1, t * 400); } return o; };
const noise = (dur, shape) => { const n = Math.round(dur * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = (rnd() * 2 - 1) * shape(i / SR, dur); return o; };
const lowpass = (x, fc) => { const a = 1 - Math.exp((-2 * Math.PI * fc) / SR); let y = 0; const o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); o[i] = y; } return o; };
const bandpass = (x, lo, hi) => { const l = lowpass(x, hi), h = lowpass(l, lo); return l.map((v, i) => v - h[i]); };
const tone = (f0, f1, dur, decay = 8) => { const n = Math.round(dur * SR), o = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = f0 + (f1 - f0) * (t / dur); ph += (2 * Math.PI * f) / SR; o[i] = Math.sin(ph) * Math.exp(-t * decay) * Math.min(1, t * 300); } return o; };

// ---- music: light pizzicato, I-V-vi-IV ----
const KEYS = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0, A: 440.0 };
const root = KEYS[S.key || "D"] / 2, semi = (n) => root * 2 ** (n / 12);
const prog = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19];
const beat = 60 / (S.bpm || 108);
const mus = { L: new Float32Array(N), R: new Float32Array(N) };
const addM = (buf, t0, g, pan = 0) => { const o = Math.round(t0 * SR); for (let i = 0; i < buf.length && o + i < N; i++) { mus.L[o + i] += buf[i] * g * (1 - Math.max(0, pan)); mus.R[o + i] += buf[i] * g * (1 + Math.min(0, pan)); } };
let mel = 4;
// ---- beat sync ("sync": "cuts"): every cut lands exactly on a beat ----
// Each stretch between two cuts gets a whole number of beats; its tempo bends a little (max ±maxBend) so the
// next cut falls on a beat. On every cut a soft hit (kick + bass on the chord root); "breaks": [shot ids] mutes the
// music for "breakBeats" beats before that cut (a gap before an open loop / twist), then it comes back on the hit.
// Old episodes (no "sync") keep the fixed-tempo loop below, so they re-render unchanged.
const beatsOut = { bpm: S.bpm || 108, sync: S.sync || null, beats: [], cuts: [] };
if (S.sync === "cuts") {
  const maxBend = S.maxBend ?? 0.12, breaks = new Set(S.breaks || []), breakBeats = S.breakBeats ?? 1, hitGain = S.hit ?? 1;
  const cuts = T.shots.slice(1).map((s) => ({ id: s.id, t: s.start }));
  const anchors = [0, ...cuts.map((c) => c.t)];
  const beats = []; // { t, len, cut: shot id | null }
  for (let k = 0; k < anchors.length; k++) {
    const a = anchors[k], b = k + 1 < anchors.length ? anchors[k + 1] : total;
    const last = k + 1 === anchors.length;
    let n = last ? Math.ceil((b - a) / beat) : Math.max(1, Math.round((b - a) / beat));
    let len = last ? beat : (b - a) / n;
    // too much bend (a very short shot): use half-beats for this stretch instead
    if (!last && Math.abs(len / beat - 1) > maxBend) { const n2 = Math.max(1, Math.round((b - a) / (beat / 2))); n = Math.max(1, Math.round(n2 / 2)); len = (b - a) / n; }
    for (let j = 0; j < n; j++) beats.push({ t: a + j * len, len, cut: j === 0 && k > 0 ? cuts[k - 1].id : null });
  }
  const kick = () => { const o = tone(110, 42, 0.32, 10); const c = lowpass(noise(0.03, (t, d) => 1 - t / d), 2500); return o.map((v, i) => v + (c[i] || 0) * 0.35); };
  const muted = new Set(); // beat indexes silenced by a break
  beats.forEach((bt, i) => { if (bt.cut != null && breaks.has(bt.cut)) for (let j = 1; j <= breakBeats && i - j >= 0; j++) muted.add(i - j); });
  // "style": "drive" — modern electronic bed instead of the pizzicato: 808 kick + sub bass, clap, hats with rolls,
  // minor-key saw arp and a soft pad (i–VI–III–VII). Same beat grid, cut hits and breaks.
  const drive = S.style === "drive";
  const dprog = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]];
  const hp = (x, fc) => { const l = lowpass(x, fc); return x.map((v, i) => v - l[i]); };
  const saw = (f, dur, cut = 2400, dec = 6) => { const n = Math.round(dur * SR), o = new Float32Array(n); let p1 = 0, p2 = 0;
    for (let i = 0; i < n; i++) { p1 = (p1 + f / SR) % 1; p2 = (p2 + (f * 1.006) / SR) % 1; o[i] = ((p1 * 2 - 1) + (p2 * 2 - 1)) * 0.5 * Math.exp(-(i / SR) * dec) * Math.min(1, i / 60); }
    return lowpass(lowpass(o, cut), cut * 1.3); };
  const k808 = (f, dur) => { const n = Math.round(dur * SR), o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, ff = f * (1 + 2.2 * Math.exp(-t * 38)); ph += (2 * Math.PI * ff) / SR; o[i] = Math.tanh(Math.sin(ph) * 1.8) * Math.exp(-t * (2.2 / dur)) * Math.min(1, t * 800); }
    return o; };
  const clap = () => { const d = 0.28, n = Math.round(d * SR), x = noise(d, (t) => [0, 0.011, 0.022].some((o) => t >= o && t < o + 0.012) ? 1 : Math.exp(-(t - 0.022) * 22) * (t > 0.022 ? 0.8 : 0));
    return hp(lowpass(x, 3200), 900).slice(0, n); };
  const hat = (open = false) => hp(noise(open ? 0.16 : 0.035, (t, d) => Math.exp(-t * (open ? 18 : 90))), 7000);
  const pad = (ch, dur) => { const o = new Float32Array(Math.round(dur * SR)); for (const nn of ch) { const s1 = saw(semi(nn), dur, 900, 0.4); for (let i = 0; i < o.length; i++) o[i] += s1[i] * Math.min(1, i / (0.25 * SR), (o.length - i) / (0.3 * SR)); } return o; };
  const riser = (dur) => lowpass(noise(dur, (t, d) => (t / d) ** 2), 5000);
  // "style": "lab" (ep19+) — clean, curious engineering bed: warm pulsed bass in 8ths, marimba arpeggio, light
  // percussion (soft kick 1/3, rim 2/4, shaker 16ths). Major I–V–vi–IV, same beat grid, cut hits and breaks.
  const lab = S.style === "lab";
  const marimba = (f, dur = 0.7) => { const n = Math.round(dur * SR), o = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; o[i] = (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 6.5) + 0.32 * Math.sin(2 * Math.PI * f * 3.93 * t) * Math.exp(-t * 26) + 0.12 * Math.sin(2 * Math.PI * f * 9.2 * t) * Math.exp(-t * 60)) * Math.min(1, t * 900); }
    return o; };
  const wbass = (f, dur) => { const n = Math.round(dur * SR), o = new Float32Array(n); let p = 0;
    for (let i = 0; i < n; i++) { const t = i / SR; p = (p + f / SR) % 1; o[i] = (Math.sin(2 * Math.PI * p) * 0.8 + (p * 2 - 1) * 0.25) * Math.exp(-t * 5) * Math.min(1, t * 400, (n - i) / (0.02 * SR)); }
    return lowpass(lowpass(o, 520), 700); };
  const softKick = () => tone(95, 48, 0.28, 13);
  const rim = () => { const x = noise(0.05, (t) => Math.exp(-t * 120)); const l = lowpass(x, 3600), h = lowpass(l, 1400); return l.map((v, i) => (v - h[i]) * 1.6); };
  const shaker = () => { const x = noise(0.05, (t) => Math.exp(-t * 70) * Math.min(1, t * 2000)); const l = lowpass(x, 6000); return x.map((v, i) => v - l[i] * 0.85); };
  for (let i = 0; i < beats.length; i++) {
    const { t, len, cut } = beats[i], bar = Math.floor(i / 4), pos = i % 4, ch = drive ? dprog[bar % 4] : prog[bar % 4];
    if (lab) {
      if (cut != null) { addM(softKick(), t, 0.95 * hitGain); addM(wbass(semi(ch[0] - 24), Math.min(0.9, len * 1.4)), t, 0.8 * hitGain); addM(marimba(semi(ch[0] + 12), 0.9), t, 0.22 * hitGain); }
      if (muted.has(i)) continue;
      if ((pos === 0 || pos === 2) && cut == null) addM(softKick(), t, pos === 0 ? 0.8 : 0.6);
      if (pos === 1 || pos === 3) addM(rim(), t, 0.32, 0.1);
      for (let e = 0; e < 4; e++) addM(shaker(), t + (e * len) / 4, e % 2 ? 0.05 : 0.09, -0.25);
      for (let e = 0; e < 2; e++) addM(wbass(semi(ch[0] - 24 + (e && pos === 3 ? 7 : 0)), len * 0.45), t + (e * len) / 2, cut != null && e === 0 ? 0 : 0.55);
      const arp = [ch[0], ch[1], ch[2], ch[1]];
      for (let e = 0; e < 2; e++) addM(marimba(semi(arp[(pos * 2 + e) % 4] + 12), 0.6), t + (e * len) / 2, 0.24, e ? 0.28 : -0.28);
      if (bar % 2 === 1 && (pos === 1 || pos === 3)) { mel = Math.max(2, Math.min(scale.length - 1, mel + Math.floor(rnd() * 3) - 1)); addM(marimba(semi(scale[mel] + 24), 0.8), t + len * 0.5, 0.13, 0.15); }
      continue;
    }
    if (drive) {
      if (cut != null) { addM(kick(), t, 1.0 * hitGain); addM(k808(semi(ch[0] - 24), Math.min(1.2, len * 1.6)), t, 0.75 * hitGain); }
      if (cut != null && breaks.has(cut) && i - 1 - breakBeats >= 0) { const b0 = beats[i - 1 - breakBeats].t; addM(riser(t - b0), b0, 0.22); }
      if (muted.has(i)) continue;
      if (pos === 0 && cut == null) { addM(kick(), t, 0.95); addM(k808(semi(ch[0] - 24), Math.min(1.2, len * 1.7)), t, 0.6); }
      if (pos === 2 && bar % 2 === 1 && cut == null) { addM(kick(), t + len * 0.5, 0.75); addM(k808(semi(ch[0] - 24), len * 0.9), t + len * 0.5, 0.45); }
      if (pos === 2) addM(clap(), t, 0.55, 0.05);
      const roll = bar % 4 === 3 && pos === 3;
      const sub = roll ? 4 : 2;
      for (let e = 0; e < sub; e++) addM(hat(!roll && e === 1 && pos === 3), t + (e * len) / sub, (e % 2 ? 0.16 : 0.24) * (roll ? 0.9 : 1), 0.25);
      if (pos === 0) addM(pad(ch.map((x) => x + 12), len * 4), t, 0.07);
      // arp: 8ths up the chord, an octave jump on the last
      for (let e = 0; e < 2; e++) { const nn = [ch[0], ch[1], ch[2], ch[0] + 12][(pos * 2 + e) % 4] + 12; addM(saw(semi(nn), 0.22, 2600, 14), t + (e * len) / 2, 0.11, e ? 0.3 : -0.3); }
      continue;
    }
    if (cut != null) { addM(kick(), t, 1.1 * hitGain); addM(pluck(semi(ch[0] - 24), 1.0, 0.3), t, 0.8 * hitGain); }
    if (muted.has(i)) continue;
    if (pos === 0 || pos === 2) addM(pluck(semi(ch[0] - 12), 0.9, 0.35), t, pos === 0 ? 0.9 : 0.7);
    if (pos === 1 || pos === 3) for (const nn of ch) addM(pluck(semi(nn), 0.25, 0.6), t, 0.28, nn % 2 ? 0.3 : -0.3);
    for (const e of [0, 1]) {
      if (rnd() < 0.3) continue;
      mel = Math.max(2, Math.min(scale.length - 1, mel + Math.floor(rnd() * 3) - 1));
      const nn = (pos * 2 + e) % 2 === 0 ? ch[Math.floor(rnd() * 3)] + 12 : scale[mel] + 12;
      addM(pluck(semi(nn), 0.3, 0.7), t + e * len * 0.5, 0.34, 0.15);
    }
    if (bar % 2 === 1 && pos === 3) addM(bell(semi(ch[2] + 24), 1.4), t + 0.5 * len, 0.12, -0.2);
  }
  const lens = beats.map((b) => 60 / b.len);
  beatsOut.beats = beats.map((b) => +b.t.toFixed(3));
  beatsOut.cuts = cuts.map((c) => ({ shot: c.id, t: +c.t.toFixed(3), onBeat: beats.some((b) => b.cut === c.id) }));
  beatsOut.bpmRange = [Math.round(Math.min(...lens)), Math.round(Math.max(...lens))];
  console.log(`beat sync: ${cuts.length} cuts on the beat, tempo ${beatsOut.bpmRange[0]}–${beatsOut.bpmRange[1]} bpm (base ${beatsOut.bpm}), breaks before shots [${[...breaks].join(", ")}]`);
} else for (let bar = 0, t = 0; t < total; bar++, t = bar * 4 * beat) {
  const ch = prog[bar % 4];
  addM(pluck(semi(ch[0] - 12), 0.9, 0.35), t, 0.9); addM(pluck(semi(ch[0] - 12), 0.9, 0.35), t + 2 * beat, 0.7);
  for (const b of [1, 3]) for (const n of ch) addM(pluck(semi(n), 0.25, 0.6), t + b * beat, 0.28, n % 2 ? 0.3 : -0.3);
  for (let e = 0; e < 8; e++) {
    if (rnd() < 0.3) continue;
    mel = Math.max(2, Math.min(scale.length - 1, mel + Math.floor(rnd() * 3) - 1));
    const n = e % 2 === 0 ? ch[Math.floor(rnd() * 3)] + 12 : scale[mel] + 12;
    addM(pluck(semi(n), 0.3, 0.7), t + e * beat * 0.5, 0.34, 0.15);
  }
  if (bar % 2 === 1) addM(bell(semi(ch[2] + 24), 1.4), t + 3.5 * beat, 0.12, -0.2);
}
// small room reverb on the music
for (const ch of [mus.L, mus.R]) for (const [dt, g] of [[0.031, 0.35], [0.053, 0.28], [0.079, 0.2], [0.113, 0.14]]) { const d = Math.round(dt * SR); for (let i = N - 1; i >= d; i--) ch[i] += ch[i - d] * g; }
const fadeIn = 0.15 * SR, fadeOut = 1.2 * SR;
for (let i = 0; i < N; i++) { const k = Math.min(1, i / fadeIn, (N - i) / fadeOut); L[i] += mus.L[i] * k * (S.music ?? 0.16); R[i] += mus.R[i] * k * (S.music ?? 0.16); }

// ---- ambience per shot ----
for (const [id, kind] of Object.entries(S.amb || {})) {
  const a = shotStart(+id), b = shotEnd(+id), d = b - a + 0.15;
  if (kind === "wind") { const w = lowpass(noise(d, (t) => (0.6 + 0.4 * Math.sin(t * 1.3 + +id)) * Math.min(1, t / 0.08, (d - t) / 0.1)), 500); add(w, a, 0.22 * 0.4, -0.1); /* 2026-11-05: softer wind, no hiss layer */ }
  // 2026-11-05 user: the pub sounded noisy. Now a soft, low murmur only (no glass clinks), much quieter.
  if (kind === "pub") { const m = lowpass(noise(d, (t) => (0.75 + 0.25 * Math.sin(t * 2.1)) * Math.min(1, t / 0.15, (d - t) / 0.2)), 420); add(m, a, 0.14); }
  if (kind === "room") { add(lowpass(noise(d, (t) => Math.min(1, t / 0.08, (d - t) / 0.1)), 300), a, 0.12); }
  if (kind === "desk") add(lowpass(noise(d, (t) => Math.min(1, t / 0.08, (d - t) / 0.1)), 200), a, 0.06);
}

// ---- sound effects ----
const FX = {
  whoosh: () => lowpass(noise(0.45, (t, d) => Math.sin((Math.PI * t) / d) ** 2), 1400),
  coin: () => { const o = bell(2637, 0.6); const b = bell(3520, 0.5); return o.map((v, i) => v + (b[i] || 0) * 0.6); },
  pop: () => tone(900 + rnd() * 500, 300, 0.09, 30),
  thump: () => { const o = tone(120, 45, 0.35, 9); const n = lowpass(noise(0.12, (t, d) => 1 - t / d), 900); return o.map((v, i) => v + (n[i] || 0) * 0.8); },
  knock: () => tone(260, 180, 0.12, 35),
  tick: () => tone(1800, 1500, 0.05, 60),
  hoof: () => { const o = tone(380, 220, 0.08, 45); return o.map((v) => v * 0.9); },
  chatter: () => { const o = new Float32Array(Math.round(0.9 * SR)); for (let k = 0; k < 14; k++) { const c = tone(2000 + rnd() * 300, 1600, 0.02, 120); o.set(c.map((v, i) => v + (o[Math.round(k * 0.06 * SR) + i] || 0)), Math.round(k * 0.06 * SR)); } return o; },
  bite: () => lowpass(noise(0.12, (t, d) => (1 - t / d) * (t < 0.01 ? t / 0.01 : 1)), 2500),
  // ep16+: card solved (two rising chimes), turbo spool-up whine, engine rev, impact on punch-ins, soft swish on coverage cuts
  check: () => { const a = bell(1568, 0.35), b = bell(2349, 0.5), o = new Float32Array(Math.round(0.6 * SR)); const d = Math.round(0.07 * SR);
    for (let i = 0; i < o.length; i++) o[i] = (a[i] || 0) + (i >= d ? (b[i - d] || 0) : 0); return o; },
  spool: () => { const d = 1.6, n = Math.round(d * SR), o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, f = 500 + 3200 * (t / d) ** 1.6; ph += (2 * Math.PI * f) / SR; o[i] = (Math.sin(ph) * 0.6 + Math.sin(ph * 2.01) * 0.2) * Math.min(1, t / 0.2) * Math.min(1, (d - t) / 0.35); }
    const air = lowpass(noise(d, (t) => (t / d) * Math.min(1, (d - t) / 0.3)), 3000); return o.map((v, i) => v + air[i] * 0.5); },
  rev: () => { const d = 1.3, n = Math.round(d * SR), o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, f = 55 + 90 * Math.sin(Math.min(1, t / 0.9) * Math.PI / 2); ph += (2 * Math.PI * f) / SR;
      const fir = Math.sin(ph * 2) > 0.2 ? 1 : -0.6; o[i] = Math.tanh((Math.sin(ph) + 0.5 * fir) * 1.6) * Math.min(1, t / 0.05) * Math.min(1, (d - t) / 0.4); }
    return lowpass(o, 900); },
  impact: () => { const o = tone(90, 38, 0.6, 5); const n = lowpass(noise(0.25, (t, d) => (1 - t / d) ** 2), 1800); return o.map((v, i) => v + (n[i] || 0) * 0.6); },
  swish: () => lowpass(noise(0.22, (t, d) => Math.sin((Math.PI * t) / d) ** 3), 2600),
  shimmer: () => { const o = new Float32Array(Math.round(1.6 * SR)); [0, 4, 7, 12, 16].forEach((n, k) => { const b = bell(semi(n + 24), 1.2); for (let i = 0; i < b.length && i + k * 3000 < o.length; i++) o[i + k * 3000] += b[i] * 0.6; }); return o; },
};
// 2026-11-05 user: effects were too loud -> all about 5 dB lower
const SFXK = 0.4;   // 2026-11-05 user (2nd time): effects still too loud → 0.56 → 0.4
const GAIN = { whoosh: 0.35 * SFXK, coin: 0.25 * SFXK, pop: 0.12 * SFXK, thump: 0.6 * SFXK, knock: 0.35 * SFXK, tick: 0.18 * SFXK, hoof: 0.22 * SFXK, chatter: 0.12 * SFXK, bite: 0.25 * SFXK, shimmer: 0.12 * SFXK,
  check: 0.3 * SFXK, spool: 0.2 * SFXK, rev: 0.35 * SFXK, impact: 0.55 * SFXK, swish: 0.22 * SFXK };
// "onBeat": true on an effect snaps it to the nearest beat or half-beat if that is within 0.12 s
// (only for effects whose picture event can move that much: whooshes on camera moves, pops on counters).
const snap = (t) => { if (!beatsOut.beats.length) return t; let best = t, d = 0.12;
  for (let i = 0; i < beatsOut.beats.length; i++) { const b = beatsOut.beats[i], h = i + 1 < beatsOut.beats.length ? (b + beatsOut.beats[i + 1]) / 2 : b;
    for (const c of [b, h]) if (Math.abs(c - t) < d) { d = Math.abs(c - t); best = c; } } return best; };
for (const c of S.sfx || []) {
  const t0 = c.onBeat ? snap(shotStart(c.shot) + (c.at || 0)) : shotStart(c.shot) + (c.at || 0);
  const n = c.repeat || 1;
  for (let k = 0; k < n; k++) add(FX[c.type](), t0 + k * (c.every || 0.25) + (c.jitter ? rnd() * c.jitter : 0), (c.gain ?? 1) * GAIN[c.type], c.pan || 0);
}

// ---- final mix: voice at a loud, clear level, everything else BED_DB under it, soft limiter ----
const readWav = (f) => { const b = fs.readFileSync(f); let o = 12, fmt = null, data = null;
  while (o < b.length - 8) { const id = b.toString("ascii", o, o + 4), sz = b.readUInt32LE(o + 4); if (id === "fmt ") fmt = { ch: b.readUInt16LE(o + 10), sr: b.readUInt32LE(o + 12) }; if (id === "data") data = b.subarray(o + 8, o + 8 + sz); o += 8 + sz + (sz % 2); }
  const n = data.length / 2 / fmt.ch, x = new Float32Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let c = 0; c < fmt.ch; c++) v += data.readInt16LE((i * fmt.ch + c) * 2); x[i] = v / fmt.ch / 32768; } return { x, sr: fmt.sr }; };
const V = readWav(path.join("public", ep, "voice.wav"));
const vox = new Float32Array(N); for (let i = 0; i < N; i++) { const p = (i * V.sr) / SR, j = Math.floor(p), f = p - j; vox[i] = j + 1 < V.x.length ? V.x[j] * (1 - f) + V.x[j + 1] * f : 0; }
const med = (a) => { const F = Math.round(SR * 0.05), d = []; for (let i = 0; i + F <= a.length; i += F) { let s = 0; for (let j = 0; j < F; j++) s += a[i + j] ** 2; const db = 10 * Math.log10(s / F + 1e-12); if (db > -50) d.push(db); } d.sort((a, b) => a - b); return d[Math.floor(d.length / 2)] ?? -60; };
const bedMono = new Float32Array(N); for (let i = 0; i < N; i++) bedMono[i] = (L[i] + R[i]) / 2;
const vg = 10 ** ((-17 - med(vox)) / 20), bg = 10 ** ((-17 - (S.bedDb ?? 17) - med(bedMono)) / 20);
const ML = new Float32Array(N), MR = new Float32Array(N);
const lim = (v) => (Math.abs(v) < 0.7 ? v : Math.sign(v) * (0.7 + 0.28 * Math.tanh((Math.abs(v) - 0.7) / 0.28)));
for (let i = 0; i < N; i++) { ML[i] = lim(vox[i] * vg + L[i] * bg); MR[i] = lim(vox[i] * vg + R[i] * bg); }
const wr = (f, A, B) => { const b = Buffer.alloc(44 + N * 4); b.write("RIFF", 0); b.writeUInt32LE(36 + N * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, A[i])) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, B[i])) * 32767), 46 + i * 4); } fs.writeFileSync(f, b); };
wr(path.join("public", ep, "mix.wav"), ML, MR);
console.log("mix.wav: voice at -17 dB, bed", S.bedDb ?? 17, "dB under");

// ---- write the bed on its own (peak-safe) ----
let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
const k = pk > 0.95 ? 0.95 / pk : 1;
const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * k)) * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * k)) * 32767), 46 + i * 4); }
fs.mkdirSync(path.join("public", ep), { recursive: true });
fs.writeFileSync(path.join("public", ep, "bed.wav"), buf);
fs.writeFileSync(path.join("public", ep, "beats.json"), JSON.stringify(beatsOut)); // read by scripts/check.mjs
console.log("bed.wav", total.toFixed(1) + "s", "peak scale", k.toFixed(2));
