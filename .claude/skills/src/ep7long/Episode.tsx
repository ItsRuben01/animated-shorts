// ep7 long (16:9, ES): the user's own recorded voice (public/ep7_long_es/voice_raw.mp3 → voice.wav), timing aligned with Whisper.
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { Captions } from "../engine/Captions";
import timing from "../../episodes/ep7_long_es/timing.json";
import { SHOTS } from "./shots";

export const TAIL = 1.0;
export const totalFrames = (fps: number) => Math.ceil((timing.total + TAIL) * fps);

export const shotSpans = (fps: number) =>
  timing.shots.map((s, i) => {
    const a = i === 0 ? 0 : Math.round(s.start * fps);
    const b = i + 1 < timing.shots.length ? Math.round(timing.shots[i + 1].start * fps) : totalFrames(fps);
    return { id: s.id, from: a, dur: b - a };
  });

const ShotView: React.FC<{ id: number; dur: number }> = ({ id, dur }) => {
  const Shot = SHOTS[id];
  return Shot ? <Shot dur={dur} /> : null;
};

type Props = { captions?: boolean; music?: boolean; audio?: boolean };

export const Ep7LongES: React.FC<Props> = ({ captions = true, music = true, audio = true }) => {
  const { fps } = useVideoConfig();
  const words = timing.shots.flatMap((s) => s.words);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {shotSpans(fps).map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={"block " + s.id}>
          <ShotView id={s.id} dur={s.dur} />
        </Sequence>
      ))}
      {captions ? <Captions words={words} mode="karaoke" /> : null}
      {audio ? <Audio src={staticFile(music ? "ep7_long_es/mix.wav" : "ep7_long_es/voice.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const Ep7LongShotES: React.FC<{ id: number }> = ({ id }) => {
  const { fps } = useVideoConfig();
  const s = shotSpans(fps).find((x) => x.id === id);
  return s ? <ShotView id={id} dur={s.dur} /> : null;
};
