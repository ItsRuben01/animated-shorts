import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { BuildCaptions } from "../engine/ExplainerHud";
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

const ShotView: React.FC<{ id: number; dur: number; lang?: Lang }> = ({ id, dur, lang = "es" }) => {
  const Shot = SHOTS[lang][id];
  return Shot ? <AssetGate><Shot dur={dur} /></AssetGate> : null;
};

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
