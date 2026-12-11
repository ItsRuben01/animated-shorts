import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { BuildCaptions } from "../engine/ExplainerHud";
import { HookTitle, type HookTitleSpec } from "../engine/HookTitle";
import esShots from "../../episodes/ep20_es/shots.json";
import esTiming from "../../episodes/ep20_es/timing.json";
import { makeShots } from "./shots";
import { AssetGate } from "../ep19/assets";

// ep20 — los cambios de la bici vs. las marchas de la moto (Short ES, voz Nebu del usuario, 59,1 s)
export const TAIL = 0.7;
const EP = "ep20_es";
const SHOTS = makeShots("es");
const RED = (esShots as Array<{ red?: string[] }>).flatMap((s) => s.red ?? []);

export const totalFrames = (fps: number) => Math.ceil((esTiming.total + TAIL) * fps);

export const shotSpans = (fps: number) =>
  esTiming.shots.map((s, i) => {
    const a = i === 0 ? 0 : Math.round(s.start * fps);
    const b = i + 1 < esTiming.shots.length ? Math.round(esTiming.shots[i + 1].start * fps) : totalFrames(fps);
    return { id: s.id, from: a, dur: b - a };
  });

const ShotView: React.FC<{ id: number; dur: number }> = ({ id, dur }) => {
  const Shot = SHOTS[id];
  return Shot ? <AssetGate><Shot dur={dur} /></AssetGate> : null;
};
const hookTitle = (esShots[0] as { hookTitle?: HookTitleSpec }).hookTitle ?? null;
const hookEnd = (() => { const w = esTiming.shots[0].words; return w.length ? w[w.length - 1].end : esTiming.shots[0].end; })();

type EpisodeProps = { captions?: boolean; music?: boolean; audio?: boolean };
export const Ep20ES: React.FC<EpisodeProps> = ({ captions = true, music = true, audio = true }) => {
  const { fps } = useVideoConfig();
  const words = esTiming.shots.flatMap((s) => s.words);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {shotSpans(fps).map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={"shot " + s.id}>
          <ShotView id={s.id} dur={s.dur} />
        </Sequence>
      ))}
      <HookTitle spec={hookTitle} hookEnd={Math.min(hookEnd, 3.0)} />
      {captions ? <BuildCaptions words={words} red={RED} /> : null}
      {audio ? <Audio src={staticFile(music ? `${EP}/mix.wav` : `${EP}/voice.wav`)} /> : null}
    </AbsoluteFill>
  );
};
export const Ep20ShotES: React.FC<{ id: number }> = ({ id }) => {
  const { fps } = useVideoConfig();
  const s = shotSpans(fps).find((x) => x.id === id);
  return s ? <ShotView id={id} dur={s.dur} /> : null;
};
