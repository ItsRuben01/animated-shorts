// ep16: the turbo documentary. Same picture for ES (Nebu) and EN (Brian); only the voice, captions,
// HUD number format and CTA text change. Audio: public/ep16_{lang}/mix.wav (voice + music) or voice.wav.
// - Long (16:9): blocks 1–121.
// - Shorts (9:16, ≤ 60 s): blocks of the Long re-cut (src/ep16/shorts.ts) + the Short-only hooks/CTA (122–125),
//   the voice taken from the same voice track, captions re-timed.
import { SafeProbe } from "../engine/SafeProbe";
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { Captions } from "../engine/Captions";
import type { Lang } from "../engine/Hud";
import timingES from "../../episodes/ep16_es/timing.json";
import timingEN from "../../episodes/ep16_en/timing.json";
import { SHOTS, VerticalCtx, LangCtx } from "./shots";
import { SHORTS, SHORT_CARDS } from "./shorts";
import { ProgressCards } from "../engine/Hud";
import { CoverageCtx } from "../engine/Stage";
// a new framing every ~2.4 s inside each shot (engine coverage cuts)
export const COVER_EVERY = 2.4;
const COVER = { every: COVER_EVERY };
import { VIEW } from "./world";
const V_FOV = 1.45;

type Word = { w: string; start: number; end: number };
type TShot = { id: number; start: number; end: number; words: Word[] };
type Timing = { total: number; shots: TShot[] };
const TIMING: Record<Lang, Timing> = { es: timingES as Timing, en: timingEN as Timing };
export const LAST_LONG = 121;

export const TAIL = 1.0;
const longShots = (lang: Lang) => TIMING[lang].shots.filter((s) => s.id <= LAST_LONG);
const longEnd = (lang: Lang) => { const sh = longShots(lang); return sh[sh.length - 1].end; };
export const totalFrames = (fps: number, lang: Lang) => Math.ceil((longEnd(lang) + TAIL) * fps);

export const shotSpans = (fps: number, lang: Lang) => {
  const sh = longShots(lang);
  return sh.map((s, i) => {
    const a = i === 0 ? 0 : Math.round(s.start * fps);
    const b = i + 1 < sh.length ? Math.round(sh[i + 1].start * fps) : totalFrames(fps, lang);
    return { id: s.id, from: a, dur: b - a };
  });
};

const ShotView: React.FC<{ id: number; dur: number; lang: Lang }> = ({ id, dur, lang }) => {
  const Shot = SHOTS[id];
  return Shot ? <Shot dur={dur} lang={lang} /> : null;
};

type Props = { captions?: boolean; music?: boolean; audio?: boolean };

const Long: React.FC<Props & { lang: Lang }> = ({ lang, captions = true, music = true, audio = true }) => {
  const { fps } = useVideoConfig();
  VIEW.fovK = 1;
  const words = longShots(lang).flatMap((s) => s.words);
  return (
    <LangCtx.Provider value={lang}><CoverageCtx.Provider value={COVER}>
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {shotSpans(fps, lang).map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={"block " + s.id}>
          <ShotView id={s.id} dur={s.dur} lang={lang} />
        </Sequence>
      ))}
      {captions ? <Captions words={words} mode="karaoke" /> : null}
      {audio ? <Audio src={staticFile(`ep16_${lang}/${music ? "mix" : "voice"}.wav`)} /> : null}
    </AbsoluteFill>
    </CoverageCtx.Provider></LangCtx.Provider>
  );
};
export const Ep16LongES: React.FC<Props> = (p) => <Long {...p} lang="es" />;
export const Ep16LongEN: React.FC<Props> = (p) => <Long {...p} lang="en" />;

// ---------- Shorts ----------
// each block keeps its own voice span: from its start to the start of the block that follows it in the voice track
const blockSpan = (lang: Lang, id: number) => {
  const sh = TIMING[lang].shots;
  const i = sh.findIndex((s) => s.id === id);
  const s = sh[i];
  const next = sh[i + 1];
  const end = next && next.id !== LAST_LONG + 1 ? next.start : s.end + 0.35;
  return { s, a: s.start, b: Math.min(end, s.end + 0.45) };
};
export const shortSegments = (fps: number, lang: Lang, n: number) => {
  let at = 0;
  return SHORTS[n].map((id) => {
    const { s, a, b } = blockSpan(lang, id);
    const dur = Math.max(1, Math.round((b - a) * fps));
    const seg = { id, from: at, dur, a, words: s.words.map((w) => ({ w: w.w, start: w.start - a + at / fps, end: w.end - a + at / fps })) };
    at += dur;
    return seg;
  });
};
export const shortFrames = (fps: number, lang: Lang, n: number) => shortSegments(fps, lang, n).reduce((t, s) => t + s.dur, 0) + Math.round(0.3 * fps);

const Short: React.FC<Props & { lang: Lang; n: number }> = ({ lang, n, captions = true, music = true, audio = true }) => {
  const { fps } = useVideoConfig();
  VIEW.fovK = V_FOV;
  const segs = shortSegments(fps, lang, n);
  const src = staticFile(`ep16_${lang}/${music ? "mix" : "voice"}.wav`);
  return (
    <VerticalCtx.Provider value><LangCtx.Provider value={lang}><CoverageCtx.Provider value={COVER}>
      <AbsoluteFill style={{ backgroundColor: "#000" }}>
        {segs.map((s) => (
          <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={"block " + s.id}>
            <ShotView id={s.id} dur={s.dur} lang={lang} />
            {audio ? <Audio src={src} startFrom={Math.round(s.a * fps)} endAt={Math.round(s.a * fps) + s.dur} /> : null}
          </Sequence>
        ))}
        <ShortCards segs={segs} lang={lang} n={n} />
        {captions ? <Captions words={segs.flatMap((s) => s.words)} mode="karaoke" /> : null}
      </AbsoluteFill>
    </CoverageCtx.Provider></LangCtx.Provider></VerticalCtx.Provider>
  );
};
// the Short's objective cards, on top of every block from `appear` to the CTA (times = Short-timeline seconds)
export const shortCardTimes = (fps: number, lang: Lang, n: number) => {
  const segs = shortSegments(fps, lang, n), spec = SHORT_CARDS[n];
  const at = (id: number, off: number) => { const s = segs.find((x) => x.id === id)!; return (s.from + Math.min(off * fps, s.dur - 6)) / fps; };
  const cta = segs.find((x) => x.id === 125);
  const frac = (id: number, k: number) => Math.round((shotSpans(fps, lang).find((x) => x.id === id)!.dur * k)) / fps; // same frame as the Long tracker (S(dur) * k)
  return { appear: at(spec.appear, 0.15), flips: spec.cards.map((c) => at(c.at[0], c.frac ? frac(c.at[0], c.at[1]) : c.at[1])), hide: cta ? cta.from / fps - 0.1 : undefined };
};
const ShortCards: React.FC<{ segs: ReturnType<typeof shortSegments>; lang: Lang; n: number }> = ({ lang, n }) => {
  const { fps } = useVideoConfig();
  const spec = SHORT_CARDS[n];
  if (!spec) return null;
  const tm = shortCardTimes(fps, lang, n);
  return <ProgressCards total={spec.cards.length} appear={tm.appear} flips={tm.flips} hide={tm.hide} y={0.235} w={0.6}
    labels={spec.cards.map((c) => c[lang])} icons={spec.cards.map((c) => c.icon)} />;
};
export const Ep16ShortES: React.FC<Props & { n: number }> = (p) => <Short {...p} lang="es" />;
export const Ep16ShortEN: React.FC<Props & { n: number }> = (p) => <Short {...p} lang="en" />;

// one shot, for scripts/stills.mjs (--comp=Ep16Shot-ES; Ep16VShot-ES = the same shot framed 9:16)
const OneShot: React.FC<{ id: number; lang: Lang; vertical?: boolean }> = ({ id, lang, vertical = false }) => {
  const { fps } = useVideoConfig();
  VIEW.fovK = vertical ? V_FOV : 1;
  const s = shotSpans(fps, lang).find((x) => x.id === id);
  const dur = s ? s.dur : Math.round((blockSpan(lang, id).b - blockSpan(lang, id).a) * fps);
  return <VerticalCtx.Provider value={vertical}><LangCtx.Provider value={lang}><CoverageCtx.Provider value={COVER}><ShotView id={id} dur={dur} lang={lang} />{vertical ? <SafeProbe /> : null}</CoverageCtx.Provider></LangCtx.Provider></VerticalCtx.Provider>;
};
export const Ep16ShotES: React.FC<{ id: number }> = ({ id }) => <OneShot id={id} lang="es" />;
export const Ep16ShotEN: React.FC<{ id: number }> = ({ id }) => <OneShot id={id} lang="en" />;
export const Ep16VShotES: React.FC<{ id: number }> = ({ id }) => <OneShot id={id} lang="es" vertical />;
