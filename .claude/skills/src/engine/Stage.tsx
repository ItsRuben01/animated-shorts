import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { autoSurface } from "./surface";

export type V3 = [number, number, number];
export type CamKeys = {
  from: V3;
  to: V3;
  lookFrom: V3;
  lookTo?: V3;
  fov?: number;
  roll?: number;
  ease?: string;
  /** impact moves layered on top of the dolly: `punch` = quick zoom-in that overshoots and settles (fov × (1 − k));
   *  `whip` = the camera arrives with a fast pan that springs back onto the subject. Both are damped over `frames`
   *  (default 12) from `at` seconds. */
  fx?: CamFx[];
};
export type CamFx =
  | { kind: "punch"; at: number; k?: number; frames?: number; shake?: number }
  | { kind: "whip"; at: number; dir?: 1 | -1; amount?: number; frames?: number };
// damped spring 0 -> 1 over u in [0, 1]: fast attack, one small overshoot, settled by u = 1
const spring = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-5.2 * u) * Math.cos(7.6 * u) * (1 - u * 0.15));
export const camFxAt = (fx: CamFx[] | undefined, frame: number, fps: number) => {
  let fovK = 1, yaw = 0, sx = 0, sy = 0;
  for (const f of fx ?? []) {
    const n = f.frames ?? 12, u = (frame - f.at * fps) / n;
    if (u < 0) continue;
    if (f.kind === "punch") {
      fovK *= 1 - (f.k ?? 0.16) * spring(u);
      const sh = (f.shake ?? 0.6) * Math.exp(-4 * u) * (u < 1.6 ? 1 : 0);
      sx += Math.sin(frame * 2.7) * 0.012 * sh; sy += Math.cos(frame * 3.1) * 0.012 * sh;
    } else {
      // the pan starts `amount` rad off to one side and springs onto the framing; before `at` it waits off-frame
      // ease-out with a small overshoot past the framing (a whip reads as motion, not as a cut)
      const w = u >= 1 ? 1 : 1 - Math.pow(1 - u, 3) + 0.06 * Math.sin(Math.PI * u) * u;
      yaw += (f.dir ?? 1) * (f.amount ?? 0.55) * (1 - w);
    }
  }
  for (const f of fx ?? []) if (f.kind === "whip" && frame < f.at * fps) yaw += (f.dir ?? 1) * (f.amount ?? 0.55);
  return { fovK, yaw, sx, sy };
};
export type Look = {
  sky?: THREE.Texture;
  fog?: string;
  fogNear?: number;
  fogFar?: number;
  sun: { pos: V3; color: string; intensity: number; shadow?: number };
  hemi: { sky: string; ground: string; intensity: number };
  ambient?: number;
  exposure?: number;
  aperture?: number;
  ink?: number;
  warm?: string;
  cool?: string;
  vignette?: number;
  saturation?: number;
  bloom?: number;
  contrast?: number;
  grain?: number;
  grade?: number;
  // Opt-in (ep19+, illustrated look): depth-edge outlines on the 3D world, 0..1. Default 0 = no world ink (every older episode).
  worldInk?: number;
  worldInkWidth?: number;
  // Blender/Eevee maquette lighting (all optional, engine defaults are tuned):
  envKind?: "room" | "sky"; // IBL source: indoor studio room (default) or a procedural outdoor sky (exteriors)
  env?: number;            // procedural studio HDRI (reflections + soft fill) intensity, default 0.42 (0 = off)
  rim?: { pos?: V3; color?: string; intensity?: number }; // cool back/fill light, no shadow (default: opposite the sun)
  particles?: "dust" | "smoke" | "sparks" | "none";        // ambient floating particles around the subject (default "dust")
  particleCount?: number;  // default 140
  softShadow?: number;     // PCF shadow radius (default 6) — shadows are always soft and tinted, never pure black
};

export const LAYER_CHAR = 1;
export const LAYER_FX = 2;
export const LAYER_INK = 3;
const SS = 1.5;

// Soft shadows: three r170's PCFSoftShadowMap ignores `shadow.radius`. Patch its branch once with a 16-tap rotated
// golden-angle disc scaled by the radius, so `PCFSoftShadowMap` + `shadow-radius` give Eevee-like soft penumbras.
(() => {
  const chunk = THREE.ShaderChunk as unknown as Record<string, string>;
  const k = "shadowmap_pars_fragment";
  if (chunk[k].includes("SOFT_DISC_PATCH")) return;
  chunk[k] = chunk[k].replace(
    "#elif defined( SHADOWMAP_TYPE_PCF_SOFT )",
    `#elif defined( SHADOWMAP_TYPE_PCF_SOFT ) // SOFT_DISC_PATCH
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float rr = max( 1.0, shadowRadius );
			float rot = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) * 6.2831853;
			float acc = 0.0;
			for ( int i = 0; i < 16; i ++ ) {
				float a = float( i ) * 2.3999632 + rot;
				float d = sqrt( ( float( i ) + 0.5 ) / 16.0 );
				acc += texture2DCompare( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * d * rr * texelSize, shadowCoord.z );
			}
			shadow = acc / 16.0;
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT_UNUSED )`
  );
})();

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

const fsVert = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const inkFrag = `
uniform sampler2D tMain;
uniform sampler2D tChar;
uniform sampler2D tMainDepth;
uniform sampler2D tCharDepth;
uniform float px;
uniform float strength;
uniform float worldInk;   // 0 = off (default, every episode before ep19); >0 = depth-edge outlines on the 3D world
uniform float cNear;
uniform float cFar;
varying vec2 vUv;

float linZ(float z) { return pow(2.0, z * log2(cFar + 1.0)) - 1.0; }   // three.js logarithmicDepthBuffer (same decode as the DOF pass)
float worldEdge(vec2 uv) {
  float d = linZ(texture2D(tMainDepth, uv).x);
  float m = 0.0;
  vec2 o[8];
  o[0] = vec2(px, 0.0); o[1] = vec2(-px, 0.0); o[2] = vec2(0.0, px); o[3] = vec2(0.0, -px);
  o[4] = vec2(px, px) * 0.72; o[5] = vec2(-px, px) * 0.72; o[6] = vec2(px, -px) * 0.72; o[7] = vec2(-px, -px) * 0.72;
  for (int i = 0; i < 8; i++) {
    // two radii (1x and 2x) give a ~2-3 px line at 1080 p; only the NEARER side draws it (no double lines)
    float dn = linZ(texture2D(tMainDepth, uv + o[i]).x);
    float dn2 = linZ(texture2D(tMainDepth, uv + o[i] * 2.0).x);
    m = max(m, max(dn - d, (dn2 - d) * 0.85) / max(d, 0.001));
  }
  return smoothstep(0.025, 0.07, m);
}

float silhouette(vec2 uv) {
  float a = texture2D(tChar, uv).a;
  // occluded by the world? (main depth nearer than the character's own depth)
  float dm = texture2D(tMainDepth, uv).x, dc = texture2D(tCharDepth, uv).x;
  return a * (1.0 - step(dm + 0.00004, dc) * step(dc, 0.99999));
}

void main() {
  vec4 base = texture2D(tMain, vUv);
  float a = silhouette(vUv);
  float edge = 0.0;
  vec2 x = vec2(px, 0.0);
  vec2 y = vec2(0.0, px);
  edge = max(edge, abs(silhouette(vUv + x) - a));
  edge = max(edge, abs(silhouette(vUv - x) - a));
  edge = max(edge, abs(silhouette(vUv + y) - a));
  edge = max(edge, abs(silhouette(vUv - y) - a));
  edge = max(edge, abs(silhouette(vUv + (x + y) * 0.72) - a));
  edge = max(edge, abs(silhouette(vUv + (-x + y) * 0.72) - a));
  edge = max(edge, abs(silhouette(vUv + (x - y) * 0.72) - a));
  edge = max(edge, abs(silhouette(vUv - (x + y) * 0.72) - a));
  float ink = smoothstep(0.15, 0.48, edge) * strength;
  if (worldInk > 0.0) ink = max(ink, worldEdge(vUv) * worldInk * (1.0 - a));
  vec3 inkc = vec3(0.06, 0.04, 0.07);
  gl_FragColor = vec4(mix(base.rgb, inkc, ink), base.a);
}
`;

const blurFrag = `
uniform sampler2D tDiffuse;
uniform vec2 dir;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb * 0.227027;
  c += texture2D(tDiffuse, vUv + dir * 1.384615).rgb * 0.316216;
  c += texture2D(tDiffuse, vUv - dir * 1.384615).rgb * 0.316216;
  c += texture2D(tDiffuse, vUv + dir * 3.230769).rgb * 0.070270;
  c += texture2D(tDiffuse, vUv - dir * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(c, 1.0);
}
`;

const bloomFrag = `
uniform sampler2D tDiffuse;
uniform vec2 texel;
uniform float amount;
uniform float threshold;
varying vec2 vUv;

vec3 bright(vec2 uv) {
  vec3 c = texture2D(tDiffuse, uv).rgb;
  float l = max(c.r, max(c.g, c.b));
  // soft knee: quadratic ramp from threshold-knee to threshold, linear above (no hard ring around hot metal / sparks)
  float knee = threshold * 0.35;
  float soft = clamp(l - threshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  float w = max(soft, l - threshold) / max(l, 1e-4);
  return c * w;
}

void main() {
  vec3 c = bright(vUv) * 0.22;
  c += bright(vUv + vec2(texel.x * 2.2, 0.0)) * 0.11;
  c += bright(vUv - vec2(texel.x * 2.2, 0.0)) * 0.11;
  c += bright(vUv + vec2(0.0, texel.y * 2.2)) * 0.11;
  c += bright(vUv - vec2(0.0, texel.y * 2.2)) * 0.11;
  c += bright(vUv + texel * 1.8) * 0.085;
  c += bright(vUv - texel * 1.8) * 0.085;
  c += bright(vUv + vec2(texel.x * 1.8, -texel.y * 1.8)) * 0.085;
  c += bright(vUv + vec2(-texel.x * 1.8, texel.y * 1.8)) * 0.085;
  gl_FragColor = vec4(c * amount, 1.0);
}
`;

const finalFrag = `
uniform sampler2D tDiffuse;
uniform sampler2D tSmall;
uniform sampler2D tBloom;
uniform sampler2D tDepth;
uniform float focus;
uniform float aperture;
uniform float near;
uniform float far;
uniform float exposure;
uniform float vignette;
uniform float saturation;
uniform float contrast;
uniform float grade;
uniform float bloom;
uniform float grain;
uniform float time;
uniform vec3 warm;
uniform vec3 cool;
uniform vec2 texel;
varying vec2 vUv;

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

float lum(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

// Decodificación exacta del logarithmicDepthBuffer de Three.js
float linearDepth(vec2 uv) {
  float z = texture2D(tDepth, uv).x;
  return pow(2.0, z * log2(far + 1.0)) - 1.0;
}

float cocAt(float d) {
  float distRatio = abs(d - focus) / max(focus, 0.5);
  return clamp(smoothstep(0.25, 1.25, distRatio) * aperture * 0.85, 0.0, 0.48);
}

void main() {
  vec3 sharp = texture2D(tDiffuse, vUv).rgb;
  vec3 soft = texture2D(tSmall, vUv).rgb;
  float sceneDepth = linearDepth(vUv);
  float coc = cocAt(sceneDepth);
  // neighbourhood (radius of the blur kernel): a nearer, in-focus neighbour means the blurred sample here carries its
  // colour -> keep this pixel sharp instead of drawing a halo around the subject's silhouette
  vec2 r = texel * 6.0;
  float nearIn = 0.0, cs = coc;
  for (int k = 0; k < 8; k++) {
    float a = float(k) * 0.7853982;
    vec2 o = vec2(cos(a), sin(a)) * r;
    float d = linearDepth(vUv + o);
    float cn = cocAt(d);
    cs += cn;
    nearIn = max(nearIn, step(d, sceneDepth * 0.8) * (1.0 - smoothstep(0.05, 0.2, cn)));
  }
  cs /= 9.0;
  coc = mix(min(coc, cs + 0.04), 0.0, nearIn);
  vec3 col = mix(sharp, soft, coc);
  col += texture2D(tBloom, vUv).rgb * bloom;

  col = aces(col * exposure);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  col = mix(vec3(lum(col)), col, saturation);

  float l = lum(col);
  float shadowMask = pow(1.0 - l, 1.75);
  float highlightMask = smoothstep(0.45, 1.0, l);
  vec3 shadowed = mix(col, col * cool * 1.28, shadowMask * 0.85 * grade);
  vec3 lifted = mix(shadowed, shadowed * warm * vec3(1.04, 1.02, 0.96), highlightMask * 0.26 * grade);
  col = clamp((lifted - 0.5) * contrast + 0.5, 0.0, 1.0);

  vec2 centered = vUv - 0.5;
  float radial = 1.0 - dot(centered, centered) * 1.35 * vignette;
  col *= clamp(radial, 0.62, 1.0);

  float n = fract(sin(dot(vUv * vec2(1920.0, 1080.0) + time, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) * grain;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function Rig({ cam, dur }: { cam: CamKeys; dur: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera } = useThree();
  const from = useMemo(() => new THREE.Vector3(), []);
  const to = useMemo(() => new THREE.Vector3(), []);
  const lookA = useMemo(() => new THREE.Vector3(), []);
  const lookB = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  useFrame(() => {
    const t = ease(Math.min(1, frame / Math.max(1, dur - 1)));
    from.fromArray(cam.from);
    to.fromArray(cam.to ?? cam.from);
    camera.position.lerpVectors(from, to, t);
    camera.position.x += Math.sin(frame * 0.021) * 0.04;
    camera.position.y += Math.sin(frame * 0.017 + 1.1) * 0.025;
    lookA.fromArray(cam.lookFrom);
    lookB.fromArray(cam.lookTo ?? cam.lookFrom);
    look.lerpVectors(lookA, lookB, t);
    up.set(Math.sin(frame * 0.013) * 0.01, 1, 0).normalize();
    camera.up.copy(up);
    camera.lookAt(look);
    if (cam.roll) camera.rotateZ(cam.roll);
    const fx = camFxAt(cam.fx, frame, fps);
    if (fx.yaw) camera.rotateY(fx.yaw);
    if (fx.sx || fx.sy) { camera.rotateY(fx.sx); camera.rotateX(fx.sy); }
    const fov = (cam.fov ?? 48) * fx.fovK;
    if ((camera as THREE.PerspectiveCamera).fov !== fov) {
      (camera as THREE.PerspectiveCamera).fov = fov;
      (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    }
  });
  return null;
}

function Post({
  look,
  cam,
  dur,
  focusOverride,
  focusTarget,
}: {
  look: Look;
  cam: CamKeys;
  dur: number;
  focusOverride?: number;
  focusTarget?: V3;
}) {
  const frame = useCurrentFrame();
  const { gl, scene, camera, size } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const targetFrom = useMemo(() => new THREE.Vector3(), []);
  const targetTo = useMemo(() => new THREE.Vector3(), []);
  const oldColor = useMemo(() => new THREE.Color(), []);

  const pass = useMemo(() => {
    const geo = new THREE.PlaneGeometry(2, 2);
    const inkMat = new THREE.ShaderMaterial({
      vertexShader: fsVert,
      fragmentShader: inkFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tMain: { value: null },
        tChar: { value: null },
        tMainDepth: { value: null },
        tCharDepth: { value: null },
        px: { value: 0.002 },
        strength: { value: 1 },
        worldInk: { value: 0 },
        cNear: { value: 0.1 },
        cFar: { value: 1000 },
      },
    });
    const blurMat = new THREE.ShaderMaterial({
      vertexShader: fsVert,
      fragmentShader: blurFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: null },
        dir: { value: new THREE.Vector2(0.002, 0) },
      },
    });
    const bloomMat = new THREE.ShaderMaterial({
      vertexShader: fsVert,
      fragmentShader: bloomFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: null },
        texel: { value: new THREE.Vector2(0.002, 0.002) },
        amount: { value: 0.32 },
        threshold: { value: 1.0 },
      },
    });
    const finalMat = new THREE.ShaderMaterial({
      vertexShader: fsVert,
      fragmentShader: finalFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: null },
        tSmall: { value: null },
        tBloom: { value: null },
        texel: { value: new THREE.Vector2(1 / 1080, 1 / 1920) },
        tDepth: { value: null },
        focus: { value: 6 },
        aperture: { value: 0.48 },
        near: { value: 0.1 },
        far: { value: 400 },
        exposure: { value: 1.12 },
        vignette: { value: 0.35 },
        saturation: { value: 1.14 },
        contrast: { value: 1.14 },
        grade: { value: 1 },
        bloom: { value: 0.32 },
        grain: { value: 0.01 },
        time: { value: 0 },
        warm: { value: new THREE.Color("#ffb870") },
        cool: { value: new THREE.Color("#4e46c8") },
      },
    });
    const quad = new THREE.Mesh(geo, inkMat);
    const postScene = new THREE.Scene();
    const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    postScene.add(quad);

    const hdrOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
    };
    const main = new THREE.WebGLRenderTarget(2, 2, { ...hdrOpts, depthBuffer: true });
    main.depthTexture = new THREE.DepthTexture(2, 2);
    main.depthTexture.type = THREE.UnsignedShortType;
    const char = new THREE.WebGLRenderTarget(2, 2, {
      ...hdrOpts,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
    });
    // the char pass keeps its own depth: the ink shader drops the outline wherever the world (main depth) is in front of the
    // character, so a toon behind a cockpit rim, a counter or a car gets no ink line drawn over the object that hides it
    char.depthTexture = new THREE.DepthTexture(2, 2);
    char.depthTexture.type = THREE.UnsignedShortType;
    const ink = new THREE.WebGLRenderTarget(2, 2, hdrOpts);
    const smallA = new THREE.WebGLRenderTarget(2, 2, hdrOpts);
    const smallB = new THREE.WebGLRenderTarget(2, 2, hdrOpts);
    const glow = new THREE.WebGLRenderTarget(2, 2, hdrOpts);
    return {
      geo,
      quad,
      postScene,
      postCam,
      inkMat,
      blurMat,
      bloomMat,
      finalMat,
      main,
      char,
      ink,
      smallA,
      smallB,
      glow,
    };
  }, []);

  useEffect(
    () => () => {
      pass.geo.dispose();
      pass.inkMat.dispose();
      pass.blurMat.dispose();
      pass.bloomMat.dispose();
      pass.finalMat.dispose();
      pass.main.dispose();
      pass.char.dispose();
      pass.ink.dispose();
      pass.smallA.dispose();
      pass.smallB.dispose();
      pass.glow.dispose();
    },
    [pass]
  );

  useFrame(() => {
    autoSurface(scene);
    const w = Math.max(2, Math.floor(size.width * SS));
    const h = Math.max(2, Math.floor(size.height * SS));
    if (pass.main.width !== w || pass.main.height !== h) {
      pass.main.setSize(w, h);
      pass.char.setSize(w, h);
      pass.ink.setSize(w, h);
      const sw = Math.max(2, Math.floor(w / 3));
      const sh = Math.max(2, Math.floor(h / 3));
      pass.smallA.setSize(sw, sh);
      pass.smallB.setSize(sw, sh);
      pass.glow.setSize(sw, sh);
    }

    const t = ease(Math.min(1, frame / Math.max(1, dur - 1)));
    targetFrom.fromArray(cam.lookFrom);
    targetTo.fromArray(cam.lookTo ?? cam.lookFrom);
    target.lerpVectors(targetFrom, targetTo, t);
    if (focusTarget) target.fromArray(focusTarget);
    const wanted = focusOverride ?? camera.position.distanceTo(target);
    const f = pass.finalMat.uniforms;
    f.focus.value = wanted;
    f.aperture.value = look.aperture ?? 0.48;
    f.exposure.value = look.exposure ?? 1.12;
    f.vignette.value = look.vignette ?? 0.35;
    f.saturation.value = look.saturation ?? 1.14;
    f.contrast.value = look.contrast ?? 1.14;
    f.grade.value = look.grade ?? 1;
    f.bloom.value = look.bloom ?? 0.32;
    f.grain.value = look.grain ?? 0.01;
    f.time.value = frame * 0.013;
    (f.warm.value as THREE.Color).set(look.warm ?? "#ffb870");
    (f.cool.value as THREE.Color).set(look.cool ?? "#4e46c8");
    pass.inkMat.uniforms.strength.value = look.ink ?? 0.85;
    pass.inkMat.uniforms.worldInk.value = look.worldInk ?? 0;
    pass.inkMat.uniforms.cNear.value = (camera as THREE.PerspectiveCamera).near;
    pass.inkMat.uniforms.cFar.value = (camera as THREE.PerspectiveCamera).far;
    pass.inkMat.uniforms.px.value = (2.0 * SS) / w;
    pass.bloomMat.uniforms.amount.value = look.bloom ?? 0.32;
    (pass.bloomMat.uniforms.texel.value as THREE.Vector2).set(1 / pass.glow.width, 1 / pass.glow.height);

    gl.setRenderTarget(pass.main);
    gl.clear(true, true, true);
    gl.render(scene, camera);

    const bg = scene.background;
    const fog = scene.fog;
    gl.getClearColor(oldColor);
    const oldAlpha = gl.getClearAlpha();
    scene.background = null;
    scene.fog = null;
    gl.setClearColor(0x000000, 0);
    // ink silhouettes: drawn 2D characters ONLY. The 3D world (incl. props on LAYER_INK) never gets black lines.
    camera.layers.set(LAYER_CHAR);
    gl.setRenderTarget(pass.char);
    gl.clear(true, true, true);
    gl.render(scene, camera);
    camera.layers.enableAll();
    scene.background = bg;
    scene.fog = fog;
    gl.setClearColor(oldColor, oldAlpha);

    pass.quad.material = pass.inkMat;
    pass.inkMat.uniforms.tMain.value = pass.main.texture;
    pass.inkMat.uniforms.tChar.value = pass.char.texture;
    pass.inkMat.uniforms.tMainDepth.value = pass.main.depthTexture;
    pass.inkMat.uniforms.tCharDepth.value = pass.char.depthTexture;
    gl.setRenderTarget(pass.ink);
    gl.clear(true, false, false);
    gl.render(pass.postScene, pass.postCam);

    pass.quad.material = pass.bloomMat;
    pass.bloomMat.uniforms.tDiffuse.value = pass.ink.texture;
    gl.setRenderTarget(pass.glow);
    gl.clear(true, false, false);
    gl.render(pass.postScene, pass.postCam);

    pass.quad.material = pass.blurMat;
    pass.blurMat.uniforms.tDiffuse.value = pass.ink.texture;
    (pass.blurMat.uniforms.dir.value as THREE.Vector2).set(1.1 / pass.smallA.width, 0);
    gl.setRenderTarget(pass.smallA);
    gl.clear(true, false, false);
    gl.render(pass.postScene, pass.postCam);

    pass.blurMat.uniforms.tDiffuse.value = pass.smallA.texture;
    (pass.blurMat.uniforms.dir.value as THREE.Vector2).set(0, 1.1 / pass.smallB.height);
    gl.setRenderTarget(pass.smallB);
    gl.clear(true, false, false);
    gl.render(pass.postScene, pass.postCam);

    pass.quad.material = pass.finalMat;
    f.tDiffuse.value = pass.ink.texture;
    f.tSmall.value = pass.smallB.texture;
    f.tBloom.value = pass.glow.texture;
    f.tDepth.value = pass.main.depthTexture;
    (f.texel.value as THREE.Vector2).set(1 / pass.main.width, 1 / pass.main.height);
    f.near.value = (camera as THREE.PerspectiveCamera).near;
    f.far.value = (camera as THREE.PerspectiveCamera).far;
    gl.setRenderTarget(null);
    gl.render(pass.postScene, pass.postCam);
  }, 1);

  return null;
}

// ---------- Blender/Eevee maquette lighting ----------
// Warm key sun whose soft 2048² shadow frustum follows the subject (so shadows stay crisp wherever the set is),
// a cool rim/fill from the opposite side, an indigo-tinted hemisphere bounce and a procedural studio HDRI for
// reflections + soft fill. Shadows are always tinted (hemisphere ground + grade), never pure black.
const roundTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.4, "rgba(255,255,255,0.55)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();

function subjectAt(cam: CamKeys, frame: number, dur: number, focusTarget: V3 | undefined, out: THREE.Vector3) {
  if (focusTarget) return out.fromArray(focusTarget);
  const t = ease(Math.min(1, frame / Math.max(1, dur - 1)));
  const a = cam.lookFrom, b = cam.lookTo ?? cam.lookFrom;
  return out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
}

// ---- image-based lighting, baked once per GL context / look and cached (CPU-cheap: one PMREM per set, not per frame) ----
const envCache = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();
const cached = (gl: THREE.WebGLRenderer, key: string, make: () => THREE.Texture) => {
  let m = envCache.get(gl);
  if (!m) envCache.set(gl, (m = new Map()));
  let t = m.get(key);
  if (!t) m.set(key, (t = make()));
  return t;
};
function roomEnv(gl: THREE.WebGLRenderer) {
  return cached(gl, "room", () => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  });
}
// Procedural outdoor HDRI: zenith -> horizon haze -> warm ground bounce, plus an HDR sun disc + glow in the sun direction.
// Car paint, glass and machined metal outdoors then reflect a sky and a horizon line instead of a studio ceiling.
function skyEnv(gl: THREE.WebGLRenderer, look: Look) {
  const key = ["sky", look.hemi.sky, look.hemi.ground, look.fog ?? "", look.sun.pos.join(","), look.sun.color].join("|");
  return cached(gl, key, () => {
    const scene = new THREE.Scene();
    const sunDir = new THREE.Vector3(...look.sun.pos).normalize();
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        zenith: { value: new THREE.Color(look.hemi.sky).lerp(new THREE.Color("#3f78c8"), 0.35) },
        horizon: { value: new THREE.Color(look.fog ?? look.hemi.sky).lerp(new THREE.Color("#ffffff"), 0.2) },
        ground: { value: new THREE.Color(look.hemi.ground).multiplyScalar(0.55) },
        sunCol: { value: new THREE.Color(look.sun.color) },
        sunDir: { value: sunDir },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 zenith, horizon, ground, sunCol, sunDir; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 c = h > 0.0 ? mix(horizon, zenith, pow(smoothstep(0.0, 1.0, h), 0.6)) : mix(horizon * 0.8, ground, smoothstep(0.0, 0.25, -h));
          float s = max(dot(d, sunDir), 0.0);
          c += sunCol * (pow(s, 900.0) * 40.0 + pow(s, 24.0) * 0.6);   // HDR disc + soft glow
          gl_FragColor = vec4(c * 1.15, 1.0);
        }`,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), mat));
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(scene, 0).texture;
    pm.dispose();
    mat.dispose();
    return t;
  });
}

function Lights({ look, cam, dur, focusTarget }: { look: Look; cam: CamKeys; dur: number; focusTarget?: V3 }) {
  const frame = useCurrentFrame();
  const { gl, scene } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const p = useMemo(() => new THREE.Vector3(), []);
  const env = useMemo(() => (look.envKind === "sky" ? skyEnv(gl, look) : roomEnv(gl)), [gl, look.envKind, look.hemi.sky, look.hemi.ground, look.fog, look.sun.pos.join(","), look.sun.color]);
  const hemiGround = useMemo(
    () => new THREE.Color(look.hemi.ground).lerp(new THREE.Color("#2e2d82"), 0.42).getStyle(),
    [look.hemi.ground]
  );
  const S = look.sun.shadow ?? 22;
  const rimPos: V3 = look.rim?.pos ?? [-look.sun.pos[0] * 0.8, Math.abs(look.sun.pos[1]) * 0.6 + 4, -Math.abs(look.sun.pos[2]) - 8];
  useFrame(() => {
    subjectAt(cam, frame, dur, focusTarget, p);
    // the sun direction, for world decals that must agree with it (kit ContactShadow leans its soft lobe away from it)
    scene.userData.sunDir = look.sun.pos;
    if (sun.current) {
      sun.current.position.set(p.x + look.sun.pos[0], p.y + look.sun.pos[1], p.z + look.sun.pos[2]);
      sun.current.target.position.copy(p);
      sun.current.target.updateMatrixWorld();
    }
    if (rim.current) {
      rim.current.position.set(p.x + rimPos[0], p.y + rimPos[1], p.z + rimPos[2]);
      rim.current.target.position.copy(p);
      rim.current.target.updateMatrixWorld();
    }
    // the episode may bring its own HDRI (e.g. a studio env); otherwise use the engine one
    if ((look.env ?? 0.42) > 0 && (!scene.environment || scene.environment === env)) {
      scene.environment = env;
      scene.environmentIntensity = look.env ?? 0.42;
    }
  });
  useEffect(() => () => { if (scene.environment === env) scene.environment = null; env.dispose(); }, [env, scene]);
  return (
    <>
      <ambientLight intensity={(look.ambient ?? 0.2) * 0.5} />
      <hemisphereLight args={[look.hemi.sky, hemiGround, look.hemi.intensity * 1.05]} />
      <directionalLight
        ref={sun}
        color={look.sun.color}
        intensity={look.sun.intensity * 1.3}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-S}
        shadow-camera-right={S}
        shadow-camera-top={S}
        shadow-camera-bottom={-S}
        shadow-camera-near={0.5}
        shadow-camera-far={Math.hypot(...look.sun.pos) + S * 2}
        shadow-radius={look.softShadow ?? 6}
        shadow-blurSamples={16}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      <directionalLight
        ref={rim}
        color={look.rim?.color ?? new THREE.Color(look.hemi.sky).lerp(new THREE.Color("#8fa2ff"), 0.45).getStyle()}
        intensity={look.rim?.intensity ?? look.sun.intensity * 0.42}
      />
    </>
  );
}

// ambient particles around the subject: dust motes in the light, slow smoke, or rising sparks (FX layer, no ink)
function Motes({ look, cam, dur, focusTarget }: { look: Look; cam: CamKeys; dur: number; focusTarget?: V3 }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const kind = look.particles ?? "dust";
  const n = look.particleCount ?? (kind === "smoke" ? 40 : kind === "sparks" ? 90 : 140);
  const { geo, seed } = useMemo(() => {
    const seed = new Float32Array(n * 4);
    let a = 1234567;
    const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n * 4; i++) seed[i] = r();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return { geo, seed };
  }, [n]);
  const c = useMemo(() => subjectAt(cam, 0, dur, focusTarget, new THREE.Vector3()), [cam, dur, focusTarget]);
  if (kind === "none") return null;
  const t = frame / fps;
  const box = kind === "smoke" ? [7, 6, 5] : [9, 5, 7];
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const sx = seed[i * 4], sy = seed[i * 4 + 1], sz = seed[i * 4 + 2], sp = 0.5 + seed[i * 4 + 3];
    const rise = kind === "sparks" ? t * 1.6 * sp : kind === "smoke" ? t * 0.35 * sp : t * 0.06 * sp;
    const y = (((sy + rise / box[1]) % 1) + 1) % 1;
    pos.setXYZ(
      i,
      c.x + (sx - 0.5) * box[0] + Math.sin(t * 0.5 * sp + i) * 0.25,
      c.y - box[1] * 0.45 + y * box[1],
      c.z + (sz - 0.5) * box[2] + Math.cos(t * 0.4 * sp + i * 1.7) * 0.25
    );
  }
  pos.needsUpdate = true;
  const color = kind === "sparks" ? "#ffb04a" : kind === "smoke" ? "#cfc8c0" : "#fff1d6";
  const size = kind === "sparks" ? 0.045 : kind === "smoke" ? 1.6 : 0.035;
  const opacity = kind === "smoke" ? 0.12 : kind === "sparks" ? 0.95 : 0.55;
  return (
    <points geometry={geo} layers={LAYER_FX} frustumCulled={false}>
      <pointsMaterial
        map={roundTex()}
        size={size}
        sizeAttenuation
        transparent
        depthWrite={false}
        color={color}
        opacity={opacity}
        blending={kind === "smoke" ? THREE.NormalBlending : THREE.AdditiveBlending}
        toneMapped={kind !== "sparks"}
        fog={kind === "smoke"}
      />
    </points>
  );
}

function Sky({ tex }: { tex: THREE.Texture }) {
  return (
    <mesh layers={LAYER_FX} scale={[-1, 1, 1]}>
      <sphereGeometry args={[1, 32, 16]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} />
    </mesh>
  );
}

export type StageProps = {
  look: Look;
  cam: CamKeys;
  dur: number;
  focus?: number;
  focusTarget?: V3;
  children?: React.ReactNode;
};

// ---- coverage cuts: a long shot is split into 2–3 s pieces, each one a hard cut to another framing of the same
// action (push-in, orbit right, low orbit left), like a second and third camera. Off unless an episode provides
// CoverageCtx (`every` = target piece length in s). The first piece is always the designed framing.
export const CoverageCtx = React.createContext<{ every: number } | null>(null);
export const coverageCuts = (durFrames: number, fps: number, every: number) => {
  const sec = durFrames / fps, n = sec < every * 1.35 ? 1 : Math.max(2, Math.round(sec / every));
  return Array.from({ length: n }, (_, k) => Math.round((k * durFrames) / n));
};
const COVER = [
  { a: 0, s: 1, dy: 0, f: 1 },
  { a: 0.0, s: 0.74, dy: 0.04, f: 0.9 },    // closer, a hair higher
  { a: 0.15, s: 0.9, dy: 0.0, f: 0.95 },    // orbit right
  { a: -0.12, s: 0.94, dy: -0.07, f: 0.96 }, // low, a little to the left
];
const coverOne = (p: V3, l: V3, v: (typeof COVER)[number]): V3 => {
  const dx = p[0] - l[0], dy = p[1] - l[1], dz = p[2] - l[2], len = Math.hypot(dx, dy, dz);
  const c = Math.cos(v.a), sn = Math.sin(v.a);
  const rx = (dx * c + dz * sn) * v.s, rz = (-dx * sn + dz * c) * v.s;
  return [l[0] + rx, Math.max(0.35, l[1] + dy * v.s + v.dy * len), l[2] + rz];
};
const coverCam = (cam: CamKeys, idx: number, seed: number): CamKeys => {
  if (idx === 0) return cam;
  const v = COVER[1 + ((idx - 1 + seed) % (COVER.length - 1))];
  const lf = cam.lookFrom, lt = cam.lookTo ?? cam.lookFrom;
  return { ...cam, from: coverOne(cam.from, lf, v), to: coverOne(cam.to ?? cam.from, lt, v), fov: (cam.fov ?? 48) * v.f };
};

export const Stage: React.FC<StageProps> = ({ look, cam: cam0, dur, focus, focusTarget, children }) => {
  const { width, height, fps } = useVideoConfig();
  const cov = React.useContext(CoverageCtx);
  const frame = useCurrentFrame();
  const idx = cov ? coverageCuts(dur, fps, cov.every).filter((c) => frame >= c).length - 1 : 0;
  const seed = Math.abs(Math.round((cam0.from[0] * 7 + cam0.from[2] * 3 + dur) )) % 3;
  const cam = useMemo(() => coverCam(cam0, idx, seed), [cam0, idx, seed]);
  return (
    <ThreeCanvas
      width={width}
      height={height}
      gl={{ antialias: false, alpha: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.LinearSRGBColorSpace;
        gl.autoClear = true;
        gl.shadowMap.enabled = true;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        gl.toneMapping = THREE.NoToneMapping;
        gl.toneMappingExposure = 1;
      }}
      style={{ position: "absolute", inset: 0, width, height }}
      camera={{ fov: cam.fov ?? 48, near: 0.1, far: 400 }}
    >
      <color attach="background" args={[look.fog ?? "#dce8f2"]} />
      {look.fog && <fog attach="fog" args={[look.fog, look.fogNear ?? 18, look.fogFar ?? 66]} />}
      <Lights look={look} cam={cam} dur={dur} focusTarget={focusTarget} />
      <Motes look={look} cam={cam} dur={dur} focusTarget={focusTarget} />
      {look.sky && <Sky tex={look.sky} />}
      {children}
      <Rig cam={cam} dur={dur} />
      <Post look={look} cam={cam} dur={dur} focusOverride={focus} focusTarget={focusTarget} />
    </ThreeCanvas>
  );
};