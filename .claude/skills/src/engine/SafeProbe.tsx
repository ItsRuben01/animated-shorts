// Invisible QA probe for the 9:16 safe zone: after each frame is laid out it measures every visible text block of the
// DOM overlay (HUD pills, cards, labels, CTA) and logs their boxes, normalised to the frame, as one "SAFE {...}" console
// line. scripts/stills.mjs reads it and flags anything that falls under the platform UI (top bar, caption/username
// strip, right action rail). It draws nothing and changes nothing on screen.
import React, { useLayoutEffect } from "react";
import { continueRender, delayRender, useCurrentFrame } from "remotion";

export const SafeProbe: React.FC = () => {
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    const h = delayRender("safe-zone probe");
    requestAnimationFrame(() => {
      try {
        // the composition frame = the largest element holding the WebGL canvas (the page itself may be scrolled/scaled)
        const cv = document.querySelector("canvas");
        let fr: Element | null = cv;
        for (let e: Element | null = cv; e && e !== document.body; e = e.parentElement) { const r = e.getBoundingClientRect(); if (r.width >= (fr?.getBoundingClientRect().width ?? 0)) fr = e; }
        const F = (fr ?? document.body).getBoundingClientRect();
        const W = F.width || 1, H = F.height || 1;
        const items: { t: string; x: number; y: number; w: number; h: number }[] = [];
        document.querySelectorAll("body *").forEach((el) => {
          if (el.childElementCount > 0 || el.closest("canvas, svg")) return;
          const txt = (el.textContent || "").trim();
          if (!txt) return;
          let o = 1, e: Element | null = el;
          while (e && e !== document.body) { const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") { o = 0; break; } o *= Number(cs.opacity || 1); e = e.parentElement; }
          if (o < 0.15) return;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) return;
          items.push({ t: txt.slice(0, 40), x: (r.left - F.left) / W, y: (r.top - F.top) / H, w: r.width / W, h: r.height / H });
        });
        console.debug("SAFE " + JSON.stringify({ frame, items }));
      } finally {
        continueRender(h);
      }
    });
  }, [frame]);
  return null;
};
