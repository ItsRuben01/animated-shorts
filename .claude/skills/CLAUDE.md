# Animated Shorts (made with code)

This folder makes animated Shorts entirely on this computer: three.js worlds + drawn characters (Remotion), a free Kokoro voice, music made in code.
The workflow is the skill in `.claude/skills/animated-shorts/SKILL.md`. Read it before doing anything.
**Every new video starts with Step 0:** run `.claude/skills/performance-review/SKILL.md` (real Instagram/TikTok/YouTube stats via the Windsor.ai connector) and follow the rules in `insights/playbook.md`.

- Example episode: `episodes/ep1` + `src/ep1` (London's green taxi huts). Copy it for new episodes.
- Short (9:16): `npx remotion render src/index.ts Short episodes/ep1/out/episode_1.mp4 --codec=h264 --crf=18`
- Long version (16:9): composition `Long`.
- Visual self-check loop before any render or paid audio (skill step 7.2): `node scripts/stills.mjs --ep=<epN_es> --all --comp=<EpNShot-ES> --at=0.15,0.85 --sheet`, fix every defect, re-run until 100% pass, then show the user the stills and ask for OK. 3D world = Blender maquette (no ink, textured PBR); ink only on the 2D characters.
- Impact camera moves: `punchZoom(cam, atSec, k)` and `whipPan(cam, atSec, dir)` (ep16 `world.ts`; engine `CamKeys.fx` in `Stage.tsx`, 12-frame damped springs). Exploded views: `<ExplodedAssembly t>` + `<ExplodedPart dir dist>` in `src/engine/kit.tsx` (staggered, dashed leader lines).
- 9:16 safe zone is checked automatically by `stills.mjs` on vertical comps (an invisible `SafeProbe` measures the overlay text): any hit in the top bar, caption strip or right action rail is printed and saved to `out/stills/<prefix>safe.json`; `--safe-overlay` draws the zones.
- Music lands on every cut: `"sync": "cuts"` (+ `"breaks": [ids]` before the twists) in `sound.json` (skill step 7.3).
- Nothing is posted without the pre-publish check: `node scripts/check.mjs <ep>` → `check.md` + `out/check_sheet.png`; any ❌ blocks (skill step 10b).
- Every Short opens with the hook headline on frame 0: `"hookTitle"` on shot 1 of `shots.json` + `<HookTitle>` (`src/engine/HookTitle.tsx`), required by `check.mjs`.
- Every Short/Long ends with the comment-keyword CTA ("Comenta «PALABRA»" → auto DM): `src/engine/CommentCTA.tsx`, rules in the skill (Step 5).
- New video, new chat. Start from the latest `main`, and at the end of each step remind the user the work is only on the session branch and offer to merge it into `main` (see "One shared project" in the skill).
- **Voice master (default, ES): Cartesia** (Sonic 3.6, the owner's clone, ~1 credit/character): `node scripts/cartesia-voice.mjs clone` once, then `node scripts/cartesia-voice.mjs <ep> --dry-run` and `--target=<s>`. One clone per mood sample in `voice-refs/` (Cartesia emotion tags are English-only). Same `voice.wav` + `timing.json` output. Skill step 6C.
- Fallback voice master (ElevenLabs, expressive; also the EN narrator Brian): `node scripts/elevenlabs-voice.mjs <ep> <voiceId> <label> 1.0 --dry-run` first (free), then `--target=<s>`. Default model `eleven_v4` with audio tags from `emotion`/`sayTts`; re-take flat shots only with `--only=ids` (cache = 0 credits). Never a flat documentary read: see step 6 of the skill.
- Free voice master (no ElevenLabs credits): `node scripts/kaggle-voice.mjs <ep> --target=<s>` runs IndexTTS 2.5 with the owner's cloned voice on a free Kaggle T4 and writes the same `voice.wav` + `timing.json`. Setup in `kaggle/README.md`; voice samples in `voice-refs/` (never committed).
- Spanish narrator (from ep12 on): the owner's cloned voice **Nebu** (Cartesia clones in `voice-refs/cartesia-voices.json`; ElevenLabs fallback `rHTtFjgYAGnQOQw7Alsk`, es-andalusian). English stays Brian (`nPczCjzI2devNBz1zQrb`). Never use David Martin for new ES episodes.
- Before writing any script: run the short-form demand check in step 4 of the skill (Shorts ≤ 70 s + adjacent angle + TikTok/IG reported by the user; flag topics under 100 K).
