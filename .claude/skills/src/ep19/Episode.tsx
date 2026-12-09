import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { BuildCaptions } from "../engine/ExplainerHud";
import esShots from "../../episodes/ep19_es/shots.json";
import esTiming from "../../episodes/ep19_es/timing.json";
import { makeShots, type Lang } from "./shots";
import { AssetGate } from "./assets";

// ep19 — el coche que se carga mientras frena (Short ES; EN can be added by copying ep17's bilingual pattern)
export const TAIL = 0.7;
const EP: Record<Lang, string> = { en: "ep19_en", es: "ep19_es" };
const SHOTS = { es: makeShots("es") };
const timingFor = (_lang: Lang) => esTiming;
// key words shown in red in the build-up captions (shots.json "red", per shot)
const RED = (esShots as Array<{ red?: string[] }>).flatMap((s) => s.red ?? []);

export const totalFrames = (fps: number, lang: Lang = "es") => Math.ceil((timingFor(lang).total + TAIL) * fps);

export const shotSpans = (fps: number, lang: Lang = "es") =>
  timingFor(lang).shots.map((s, i) => {
    const a = i === 0 ? 0 : Math.round(s.start * fps);
    const b = i + 1 < timingFor(lang).shots.length ? Math.round(timingFor(lang).shots[i + 1].start * fps) : totalFrames(fps, lang);
    return { id: s.id, from: a, dur: b - a };
  });

const ShotView: React.FC<{ id: number; dur: number }> = ({ id, dur }) => {
  const Shot = SHOTS.es[id];
  return Shot ? <AssetGate><Shot dur={dur} /></AssetGate> : null;
};

type EpisodeProps = { captions?: boolean; music?: boolean; audio?: boolean };

export const Ep19ES: React.FC<EpisodeProps> = ({ captions = true, music = true, audio = true }) => {
  const { fps } = useVideoConfig();
  const words = timingFor("es").shots.flatMap((s) => s.words);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {shotSpans(fps, "es").map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={"shot " + s.id}>
          <ShotView id={s.id} dur={s.dur} />
        </Sequence>
      ))}
      {captions ? <BuildCaptions words={words} red={RED} /> : null}
      {audio ? <Audio src={staticFile(music ? `${EP.es}/mix.wav` : `${EP.es}/voice.wav`)} /> : null}
    </AbsoluteFill>
  );
};

export const Ep19ShotES: React.FC<{ id: number }> = ({ id }) => {
  const { fps } = useVideoConfig();
  const s = shotSpans(fps, "es").find((x) => x.id === id);
  return s ? <ShotView id={id} dur={s.dur} /> : null;
};
