// Blender-style procedural surfaces (Eevee "stylized PBR" maquette look) for every 3D world material.
// A shader patch adds object-space 3D noise (like Blender's Noise / Wave textures) to MeshStandard/Physical materials:
// colour variation + grime, a roughness map and a bump (normal perturbation). Because the noise lives in object space
// (scaled to metres), it never stretches on big boxes, needs no UVs and does not swim on moving parts.
// When the material has a colour map (bricks, planks, cobbles…), the map's luminance also drives the bump, so painted
// joints become real relief.
//
// Usage: nothing. `Stage` runs `autoSurface(scene)` every frame and patches every world mesh (layer 0) once.
// To choose the finish of a piece, set `material.userData.surf` (kit `Box`/`Cyl` take `surf="wood"` etc.);
// otherwise it is inferred: map → "mapped", metalness ≥ 0.5 → "metal", roughness < 0.3 → "gloss", else "paint".
// `surf: "none"` opts a material out (screens, glows, glass).
import * as THREE from "three";

export type SurfKind =
  | "paint" | "plaster" | "concrete" | "wood" | "metal" | "gloss" | "stone" | "rubber" | "fabric" | "ground" | "cast" | "panel" | "asphalt" | "mapped" | "none";

// per kind: scale (features per metre), colour variation, grime, roughness swing, bump strength, pattern id
const K: Record<Exclude<SurfKind, "none">, [number, number, number, number, number, number]> = {
  paint:    [3.0, 0.07, 0.10, 0.16, 0.35, 0],
  plaster:  [2.2, 0.10, 0.16, 0.18, 0.80, 0],
  concrete: [1.8, 0.09, 0.13, 0.18, 0.90, 1],
  wood:     [1.0, 0.22, 0.10, 0.20, 0.70, 2],
  metal:    [1.2, 0.025, 0.06, 0.07, 0.07, 3],
  gloss:    [2.0, 0.03, 0.04, 0.06, 0.12, 0],
  stone:    [1.3, 0.16, 0.16, 0.24, 1.20, 6],
  rubber:   [6.0, 0.05, 0.06, 0.08, 0.40, 1],
  fabric:   [9.0, 0.08, 0.06, 0.10, 0.50, 4],
  ground:   [1.1, 0.12, 0.16, 0.20, 1.00, 1],
  asphalt:  [26.0, 0.16, 0.10, 0.18, 0.6, 5],   // road: fine aggregate grain, tar patches
  panel:    [1.0, 0.05, 0.05, 0.12, 0.7, 7],    // riveted sheet-metal panels (aircraft skins)
  cast:     [16.0, 0.045, 0.05, 0.14, 0.5, 5],   // sand-cast iron / aluminium: fine pitted grain
  mapped:   [2.5, 0.05, 0.12, 0.16, 0.30, 0],
};

const NOISE = /* glsl */ `
varying vec3 vSurfP;
float sHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sHash(i + vec3(0,0,0)), sHash(i + vec3(1,0,0)), f.x), mix(sHash(i + vec3(0,1,0)), sHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(sHash(i + vec3(0,0,1)), sHash(i + vec3(1,0,1)), f.x), mix(sHash(i + vec3(0,1,1)), sHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float sFbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * sNoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
// returns x = albedo factor, y = roughness offset, z = height
vec3 surfSample(vec3 p) {
  vec3 q = p * SURF_SCALE;
  float big = sFbm(p * 0.35 + 3.7);                 // large grime blotches (metres)
  float n = sFbm(q);
  float fine = sNoise(q * 6.1 + 9.0);
  float h = n * 0.7 + fine * 0.3;
#if SURF_PATTERN == 1
  float pits = smoothstep(0.62, 0.74, sNoise(q * 3.3 + 1.0));
  h = n * 0.6 + fine * 0.4 - pits * 0.55;
#elif SURF_PATTERN == 2
  float warp = sFbm(q * vec3(0.6, 2.6, 2.6)) * 5.0;
  float rings = sin((q.y * 7.0 + q.z * 2.3) + warp * 2.2) * 0.5 + 0.5;
  float streak = sNoise(q * vec3(0.4, 22.0, 22.0));
  h = rings * 0.6 + streak * 0.4;
#elif SURF_PATTERN == 3
  float brush = sNoise(q * vec3(0.7, 14.0, 14.0));
  h = brush * 0.35 + n * 0.45 + fine * 0.2;
#elif SURF_PATTERN == 4
  float wv = sin(q.x * 6.2832) * sin(q.y * 6.2832);
  h = wv * 0.35 + 0.5 + (fine - 0.5) * 0.5;
#elif SURF_PATTERN == 5
  // sand-cast grain: dense fine speckle + rare tiny pits, no large blobs
  float grain = sNoise(q * 2.7 + 4.0);
  float pit = smoothstep(0.80, 0.9, sNoise(q * 1.9 + 7.0));
  h = grain * 0.55 + fine * 0.35 + n * 0.1 - pit * 0.25;
#elif SURF_PATTERN == 7
  // riveted aluminium skin: panel seams (rings every ~0.6 m, longitudinal every ~0.36 m), a row of domed rivets beside
  // each seam, and a slightly different tint/roughness per panel
  vec3 gp = p * vec3(1.6, 2.8, 2.8);
  vec3 f3 = abs(fract(gp) - 0.5) * 2.0;
  float seam = max(smoothstep(0.955, 0.99, f3.x), smoothstep(0.965, 0.995, max(f3.y, f3.z)));
  float bx = smoothstep(0.86, 0.885, f3.x) * (1.0 - smoothstep(0.905, 0.93, f3.x));
  float byz = smoothstep(0.88, 0.9, max(f3.y, f3.z)) * (1.0 - smoothstep(0.92, 0.94, max(f3.y, f3.z)));
  float rvx = 1.0 - smoothstep(0.14, 0.3, length(fract(p.yz * 18.0) - 0.5));
  float rvy = 1.0 - smoothstep(0.14, 0.3, length(fract(p.xz * 18.0) - 0.5));
  float pid = sHash(floor(gp) + 3.1);
  h = 0.55 - seam * 0.55 + (rvx * bx + rvy * byz) * 0.45 + (pid - 0.5) * 0.12 + (fine - 0.5) * 0.05;
#elif SURF_PATTERN == 6
  // weathered rock: sediment streaks (warped bands), crack ridges, mineral grain
  float wv = sFbm(q * vec3(0.5, 0.15, 0.5) + 2.0) * 3.0;
  float bands = sin(q.y * 9.0 + wv * 4.0) * 0.5 + 0.5;
  float cr = 1.0 - abs(sNoise(q * 0.9 + 5.0) * 2.0 - 1.0);
  float crack = pow(cr, 10.0);
  h = n * 0.45 + bands * 0.25 + fine * 0.3 - crack * 0.6;
#endif
  float albedo = 1.0 + (h - 0.5) * SURF_VAR * 2.0 - smoothstep(0.45, 0.85, big) * SURF_GRIME;
  float rough = (h - 0.5) * SURF_ROUGH * 2.0 + smoothstep(0.45, 0.85, big) * SURF_ROUGH * 0.6;
  return vec3(albedo, rough, h);
}
vec3 surfPerturb(vec3 surfPos, vec3 surfNorm, float hgt, float faceDir) {
  vec2 dHdxy = vec2(dFdx(hgt), dFdy(hgt));
  vec3 vSigmaX = dFdx(surfPos); vec3 vSigmaY = dFdy(surfPos);
  vec3 R1 = cross(vSigmaY, surfNorm); vec3 R2 = cross(surfNorm, vSigmaX);
  float fDet = dot(vSigmaX, R1) * faceDir;
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(fDet) * surfNorm - vGrad);
}
`;

const patch = (mat: THREE.MeshStandardMaterial, kind: Exclude<SurfKind, "none">) => {
  const [scale, v, grime, rough, bump, pat] = K[kind];
  const mapped = !!mat.map;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(mat, shader, renderer);
    if (shader.vertexShader.includes("vSurfP")) return; // already patched (belt and braces)
    shader.defines = {
      ...(shader.defines || {}),
      SURF_SCALE: scale.toFixed(3), SURF_VAR: v.toFixed(3), SURF_GRIME: grime.toFixed(3),
      SURF_ROUGH: rough.toFixed(3), SURF_BUMP: (bump * 0.012).toFixed(4), SURF_PATTERN: String(pat),
    };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSurfP;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n  vSurfP = transformed * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));"
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n" + NOISE)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  vec3 surfS = surfSample(vSurfP);
  float surfFade = 1.0 - smoothstep(0.25, 1.1, length(fwidth(vSurfP * SURF_SCALE * 6.0)));
  diffuseColor.rgb *= mix(1.0, surfS.x, 0.55 + 0.45 * surfFade);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
  roughnessFactor = clamp(roughnessFactor + surfS.y, 0.04, 1.0);`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
  float surfH = surfS.z * SURF_BUMP * surfFade;
  ${mapped ? "#ifdef USE_MAP\n  surfH += dot(texture2D(map, vMapUv).rgb, vec3(0.299, 0.587, 0.114)) * 0.02 * surfFade;\n#endif" : ""}
  normal = surfPerturb(-vViewPosition, normal, surfH, faceDirection);`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
#if SURF_PATTERN == 5
  // hot cast iron glows unevenly: the grain modulates the heat glow (no flat "plastic" orange)
  totalEmissiveRadiance *= mix(0.7, 1.22, smoothstep(0.2, 0.8, surfS.z));
#endif`
      );
  };
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : "") + "|surf:" + kind + (mapped ? "m" : "");
  mat.needsUpdate = true;
};

const infer = (m: THREE.MeshStandardMaterial): SurfKind => {
  if (m.map) return "mapped";
  if (m.metalness >= 0.5) return "metal";
  if (m.roughness < 0.3) return "gloss";
  return "paint";
};

// layer bits of LAYER_CHAR (1) and LAYER_FX (2) in Stage.tsx (kept literal: no import cycle)
const charMask = 1 << 1;
const fxMask = 1 << 2;
const DONE = new WeakSet<THREE.Material>();

/** Patch every world material once (idempotent) and make every world mesh cast + receive soft shadows. */
export const autoSurface = (root: THREE.Object3D) => {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mask = mesh.layers.mask;
    if (mask & (charMask | fxMask)) return; // drawn characters and FX keep their own look
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let solid = false;
    for (const mm of mats) {
      const m = mm as THREE.MeshStandardMaterial;
      if (!m || !(m as unknown as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial) continue;
      const see = !(m.transparent && m.opacity < 0.75);
      solid = solid || see;
      // tracked outside userData: R3F replaces userData when a `userData={{...}}` prop re-renders, and a second patch
      // chained onto the first redefined vSurfP/sHash and the program failed to compile (piece vanished)
      if (DONE.has(m)) continue;
      DONE.add(m);
      const kind = (m.userData.surf as SurfKind | undefined) ?? (see ? infer(m) : "none");
      if (kind !== "none") patch(m, kind);
      // imported/kit maps stay crisp
      if (m.map) { m.map.anisotropy = Math.max(m.map.anisotropy, 8); }
    }
    if (solid && !mesh.userData.shadowSet) {
      mesh.userData.shadowSet = true;
      if (!mesh.userData.noCast) mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
};
