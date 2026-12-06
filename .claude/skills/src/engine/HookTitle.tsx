// HookTitle: the hook as a 2–5 word headline, on screen from frame 0 (6 Dec review + OrganicSales guide #8:
// most people scroll on mute, and on Reels the first frame doubles as the cover).
// Two lines, the same idea as the exported cover: `top` in white on a dark slab, `accent` in black on the
// highlight box. It is fully visible on frame 0 (no fade-in: frame 0 must read as a thumbnail), gives one small
// punch on the first frames, holds until `until` seconds and then drops away in 0.25 s.
// Layout stays inside the 9:16 safe zone that scripts/stills.mjs checks: under the top bar and the karaoke
// captions (y ≈ 0.085–0.2), above the caption/username strip (y > 0.8) and left of the action rail (x > 0.86).
//
// shots.json, shot 1:  "hookTitle": { "top": "ESTE MOTOR", "accent": "TE EMPUJA", "until"?: 2.6, "y"?: 0.26 }
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { fontFamily } from "./font";

export type HookTitleSpec = {
  top: string;        // line 1 (1–3 words), white on dark
  accent: string;     // line 2 (1–3 words), black on the highlight box: the twist
  until?: number;     // seconds on screen (default: end of the hook line, at least 2.0 s)
  y?: number;         // vertical centre as a fraction of the height (default 0.26: the empty band between the karaoke captions and the subject; counters and CTAs live lower)
  color?: string;     // highlight box colour (default the cover's yellow)
};

const MIN_HOLD = 2.0;     // s: the playbook asks ≥ 2 s on screen
const OUT = 0.25;         // s: exit

export const hookTitleUntil = (spec: HookTitleSpec, hookEnd?: number) =>
  Math.max(MIN_HOLD, spec.until ?? (hookEnd != null ? hookEnd + 0.3 : MIN_HOLD));

export const HookTitle: React.FC<{ spec?: HookTitleSpec | null; hookEnd?: number }> = ({ spec, hookEnd }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  if (!spec || (!spec.top && !spec.accent)) return null;
  const t = frame / fps;
  const until = hookTitleUntil(spec, hookEnd);
  if (t > until + OUT) return null;

  const s = Math.min(width, height) / 1080;
  // frame 0 is already readable (scale 1.06, full opacity); settles to 1 by frame ~6
  const punch = interpolate(t, [0, 0.1, 0.2], [1.06, 0.98, 1], { extrapolateRight: "clamp" });
  const exit = interpolate(t, [until, until + OUT], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const box = spec.color ?? "#ffd23f";
  const longest = Math.max(spec.top.length, spec.accent.length);
  const size = (longest > 12 ? 84 : longest > 9 ? 96 : 108) * s; // long words shrink so a line never wraps

  const line: React.CSSProperties = {
    display: "inline-block", fontFamily, fontWeight: 900, fontSize: size, lineHeight: 1.02, letterSpacing: -1.5 * s,
    padding: `${10 * s}px ${26 * s}px ${14 * s}px`, borderRadius: 14 * s, whiteSpace: "nowrap",
  };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: width * 0.06, right: width * 0.16, top: height * (spec.y ?? 0.26),
        display: "flex", flexDirection: "column", alignItems: "center", gap: 10 * s,
        transform: `translateY(-50%) translateY(${exit * 40 * s}px) scale(${punch * (1 - 0.08 * exit)})`, opacity: 1 - exit,
      }}>
        {spec.top ? (
          <span style={{ ...line, color: "#ffffff", background: "rgba(17,16,20,0.88)",
            boxShadow: `0 ${8 * s}px ${22 * s}px rgba(0,0,0,0.45)` }}>{spec.top}</span>
        ) : null}
        {spec.accent ? (
          <span style={{ ...line, color: "#111014", background: box, transform: `rotate(-2deg)`,
            boxShadow: `0 ${8 * s}px ${22 * s}px rgba(0,0,0,0.45), inset 0 ${-6 * s}px 0 rgba(0,0,0,0.12)` }}>{spec.accent}</span>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
