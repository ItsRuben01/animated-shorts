import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { BuildCaptions } from "../engine/ExplainerHud";
import { HookTitle, type HookTitleSpec } from "../engine/HookTitle";
import esShots from "../../episodes/ep19_es/shots.json";
import esTiming from "../../episodes/ep19_es/timing.json";
import enShots from "../../episodes/ep19_en/shots.json";
import enTiming from "../../episodes/ep19_en/timing.json";
import { makeShots, type Lang } from "./shots";
import { AssetGate } from "./assets";

// ep19 — el coche que se carga mientras frena (Short ES; EN can be added by copying ep17's bilingual pattern)
export const TAIL = 0.7;
const EP: Record<Lang, string> = { en: "ep19_en", es: "ep19_es" };
const SHOTS = { es: makeShots("es"), en: makeShots("en") };
const timingFor = (lang: Lang) => (lang === "es" ? esTiming : enTiming);
// key words shown in red in the build-up captions (shots.json "red", per shot)
const RED = { es: (esShots as Array<{ red?: string[] }>).flatMap((s) => s.red ?? []), en: (enShots as Array<{ red?: string[] }>).flatMap((s) => s.red ?? []) };

export const totalFrames = (fps: number, lang: Lang = "es") => Math.ceil((timingFor(lang).total + TAIL) * fps);

export const shotSpans = (fps: number, lang: Lang = "es") =>
  timingFor(lang).shots.map((s, i) => {
    const a = i === 0 ? 0 : Math.round(s.start * fps);
    const b = i + 1 < timingFor(lang).shots.length ? Math.round(timingFor(lang).shots[i + 1].start * fps) : totalFrames(fps, lang);
    return { id: s.id, from: a, dur: b - a };
  });

type Part = { id: number; from: number };
const partsOf = (lang: Lang, id: number): Part[] | undefined => (timingFor(lang).shots.find((x) => x.id === id) as { parts?: Part[] } | undefined)?.parts;
/** one timed shot; a merged shot (timing "parts", max 16 cuts in check.mjs) plays its sub-shots back to back */
const ShotView: React.FC<{ id: number; dur: number; lang?: Lang }> = ({ id, dur, lang = "es" }) => {
  const { fps } = useVideoConfig();
  const parts = partsOf(lang, id);
  if (parts && parts.length > 1) {
    return <AssetGate>{parts.map((p, i) => {
      const a = Math.round(p.from * fps), b = i + 1 < parts.length ? Math.round(parts[i + 1].from * fps) : dur;
      const Sub = SHOTS[lang][p.id];
      return Sub ? <Sequence key={p.id} from={a} durationInFrames={Math.max(1, b - a)}><Sub dur={Math.max(1, b - a)} /></Sequence> : null;
    })}</AssetGate>;
  }
  const Shot = SHOTS[lang][id];
  return Shot ? <AssetGate><Shot dur={dur} /></AssetGate> : null;
};
const hookTitleFor = (lang: Lang) => ((lang === "es" ? esShots : enShots)[0] as { hookTitle?: HookTitleSpec }).hookTitle ?? null;
const hookEndFor = (lang: Lang) => { const w = timingFor(lang).shots[0].words; return w.length ? w[w.length - 1].end : timingFor(lang).shots[0].end; };

type EpisodeProps = { captions?: boolean; music?: boolean; audio?: boolean };

const makeEpisode = (lang: Lang): React.FC<EpisodeProps> => {
  const E: React.FC<EpisodeProps> = ({ captions = true, music = true, audio = true }) => {
    const { fps } = useVideoConfig();
    const words = timingFor(lang).shots.flatMap((s) => s.words);
    return (
      <AbsoluteFill style={{ backgroundColor: "#000" }}>
        {shotSpans(fps, lang).map((s) => (
          <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={"shot " + s.id}>
            <ShotView id={s.id} dur={s.dur} lang={lang} />
          </Sequence>
        ))}
        <HookTitle spec={hookTitleFor(lang)} hookEnd={hookEndFor(lang)} />
        {captions ? <BuildCaptions words={words} red={RED[lang]} /> : null}
        {audio ? <Audio src={staticFile(music ? `${EP[lang]}/mix.wav` : `${EP[lang]}/voice.wav`)} /> : null}
      </AbsoluteFill>
    );
  };
  return E;
};
export const Ep19ES = makeEpisode("es");
export const Ep19EN = makeEpisode("en");
const makeShotStill = (lang: Lang): React.FC<{ id: number }> => {
  const S: React.FC<{ id: number }> = ({ id }) => {
    const { fps } = useVideoConfig();
    const s = shotSpans(fps, lang).find((x) => x.id === id);
    return s ? <ShotView id={id} dur={s.dur} lang={lang} /> : null;
  };
  return S;
};
export const Ep19ShotES = makeShotStill("es");
export const Ep19ShotEN = makeShotStill("en");
