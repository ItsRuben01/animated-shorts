import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { Captions } from "../engine/Captions";
import { HookTitle, type HookTitleSpec } from "../engine/HookTitle";
import esShots from "../../episodes/ep17_es/shots.json";
import enShots from "../../episodes/ep17_en/shots.json";
import esTiming from "../../episodes/ep17_es/timing.json";
import enTiming from "../../episodes/ep17_en/timing.json";
import { makeShots, type Lang } from "./shots";

export const TAIL = 0.7;
const EP: Record<Lang, string> = { en: "ep17_en", es: "ep17_es" };
const SHOTS = { es: makeShots("es"), en: makeShots("en") };

const timingFor = (lang: Lang) => (lang === "es" ? esTiming : enTiming);
const hookTitleFor = (lang: Lang) => ((lang === "es" ? esShots : enShots)[0] as { hookTitle?: HookTitleSpec }).hookTitle ?? null;
const hookEndFor = (lang: Lang) => { const w = timingFor(lang).shots[0].words; return w.length ? w[w.length - 1].end : timingFor(lang).shots[0].end; };

export const totalFrames = (fps: number, lang: Lang = "es") => Math.ceil((timingFor(lang).total + TAIL) * fps);

export const shotSpans = (fps: number, lang: Lang = "es") =>
  timingFor(lang).shots.map((s, i) => {
    const a = i === 0 ? 0 : Math.round(s.start * fps);
    const b = i + 1 < timingFor(lang).shots.length ? Math.round(timingFor(lang).shots[i + 1].start * fps) : totalFrames(fps, lang);
    return { id: s.id, from: a, dur: b - a };
  });

const ShotView: React.FC<{ id: number; dur: number; lang: Lang }> = ({ id, dur, lang }) => {
  const Shot = SHOTS[lang][id];
  return Shot ? <Shot dur={dur} /> : null;
};

type EpisodeProps = { captions?: boolean; music?: boolean; audio?: boolean };

const makeEpisode = (lang: Lang): React.FC<EpisodeProps> => {
  const EpisodeForLang: React.FC<EpisodeProps> = ({ captions = true, music = true, audio = true }) => {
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
        {captions ? <Captions words={words} mode="karaoke" /> : null}
        {audio ? <Audio src={staticFile(music ? `${EP[lang]}/mix.wav` : `${EP[lang]}/voice.wav`)} /> : null}
      </AbsoluteFill>
    );
  };
  return EpisodeForLang;
};

export const Ep17ES = makeEpisode("es");
export const Ep17EN = makeEpisode("en");

const makeShotStill = (lang: Lang): React.FC<{ id: number }> => {
  const Still: React.FC<{ id: number }> = ({ id }) => {
    const { fps } = useVideoConfig();
    const s = shotSpans(fps, lang).find((x) => x.id === id);
    return s ? <ShotView id={id} dur={s.dur} lang={lang} /> : null;
  };
  return Still;
};

export const Ep17ShotES = makeShotStill("es");
export const Ep17ShotEN = makeShotStill("en");
