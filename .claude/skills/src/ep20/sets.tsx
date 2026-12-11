// ep20 — small set pieces. The street itself is ep19's (Street from ../ep19/sets): one world for the channel.
import React, { useMemo } from "react";
import * as THREE from "three";
import { CBox } from "../engine/kit2";
import type { V3 } from "../engine/Stage";

/** the in-world series sign "#20" on the near sidewalk (series identity, skill step 5) */
export const SeriesSign20: React.FC<{ pos?: V3; s?: number; rotY?: number }> = ({ pos = [-1.5, 0.16, 4.6], s = 0.8, rotY = 0 }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#1e293b"; g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#f2c14e"; g.font = "bold 160px sans-serif"; g.textAlign = "center"; g.fillText("#20", 256, 190);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  }, []);
  return (
    <group position={pos} scale={s} rotation={[0, rotY, 0]}>
      <CBox s={[0.06, 1.6, 0.06]} p={[0, 0.8, -0.05]} c="#3a4250" />
      <CBox s={[1.3, 0.7, 0.06]} p={[0, 1.9, 0]} c="#0f172a" />
      <mesh position={[0, 1.9, 0.035]}><planeGeometry args={[1.2, 0.6]} /><meshStandardMaterial map={tex} roughness={0.5} userData={{ surf: "none" }} /></mesh>
    </group>
  );
};
