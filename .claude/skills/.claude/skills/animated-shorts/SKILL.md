---
name: animated-shorts
description: Make viral animated Shorts (2D cartoon characters in a 3D world) entirely in code with three.js + Remotion, a free Kokoro voice and code-made music. Clone the style of ANY animated channel by measuring it, write the story, voice it, build it, check stills, render a 9:16 Short and a 16:9 version, generate high-CTR thumbnails via thumbnails-hooks, and package it. ALWAYS run the performance-review skill (Step 0) first for any new video. Use when the user says "new video", "nuevo vídeo", "download their shorts", "measure the style", "turn this into a skill", "give me ideas", "write the script", "make the voice", "build the video", "make it yours", "make the long version", "make thumbnails", "package it", or "something looks off in shot N".
---

# Animated Shorts (free skill)

Everything is made on this computer: no AI video generator, no paid voice, no stock music.
- **Pictures:** three.js worlds + drawn 2D characters, rendered by Remotion (`src/engine/`, including `src/engine/kit.tsx` and `src/engine/CommentCard.tsx`).
- **Voice:** Kokoro (`scripts/voice.mjs`), free, runs locally, Apache-2.0 licence (fine on a monetized channel) — with optional final-pass upgrade to ElevenLabs when credits are available after full validation.
- **Music + sound:** made in code (`scripts/sound.mjs`).
- **Captions:** one or two words at a time, timed to the voice by `voice.mjs` (each word is also spoken alone and matched to the line, so no paid transcription is needed).
- **Measuring:** `scripts/measure.py` uses ffmpeg if you have it, otherwise the copy that comes with Remotion.
- **Thumbnails:** Delegated at Step 10 to `.claude/skills/thumbnails-hooks/SKILL.md` (`scripts/thumbnails.mjs` + `src/thumbnails/ThumbnailSheet.tsx`).

Always work inside this project folder. One episode = `episodes/epN/` + `src/epN/` (or `episodes/epN_en/` + `episodes/epN_es/` sharing `src/epN/` when producing bilingual versions). Start a **new chat for every new video** (one video fills a lot of memory).

## The commands

### 0. "Performance check" — MANDATORY before every new episode
Before ideas (Step 4) or script (Step 5) of any new video, **read and execute `.claude/skills/performance-review/SKILL.md`**: it pulls the real stats of the previous videos from Instagram, TikTok and YouTube (Windsor.ai connector), updates `insights/playbook.md` and writes a `## Performance brief` at the top of `episodes/epN/story.md`.
- The brief **overrides** the generic numbers in this skill when they conflict (duration, hook, CTA, topic choice). Example: if the playbook says "45–55 s, max 60 s", cut script steps until `timing.json` lands there; never speed up the voice to fit.
- Each episode tests **one** experiment from `Hipótesis en prueba`; write it in the brief.
- If the connector is unavailable, read the existing `insights/playbook.md`, apply it, and tell the user the stats could not be refreshed.

### 1. "Download their 20 most popular Shorts from <channel link>"
`yt-dlp --flat-playlist -I 1:60 --print "%(view_count)s %(id)s" "<link>/shorts"`, sort by views, take the top 20, then
`yt-dlp -f "bv*[height<=1280][ext=mp4]" --write-auto-subs --sub-format json3 --sub-langs en -o "ref/<channel>/%(id)s.%(ext)s" <ids>` (picture only is enough to measure; the subtitles give the words per second).
These are **only for studying**. Never post them, never use their frames in a video.

### 2. "Measure the style"
Run `python scripts/measure.py ref/<channel>`. Then **look at every contact sheet** in `ref/<channel>/measure/` (30 fps, 60 frames per sheet) and read `numbers.json`. Don't describe the video, measure it:
- **Pacing:** average shot length, cuts per minute, how many seconds before the first cut.
- **Camera:** does it glide (how many frames does a move take), push in, orbit, go low? Count it on the 30 fps sheets.
- **Light + colour:** shadow colour (hue + RGB from numbers.json, never "dark"), highlight colour, saturation, how much pure black (usually almost none).
- **Ink:** are there black outlines on the 3D world, or only on the characters? How thick, relative to the frame width?
- **Characters:** head height as a share of the whole body, limb thickness relative to the head, hats, faces, how they move.
- **Depth:** is the background soft? How soft?
- **Captions:** words at a time, font weight, outline, position (% from the top).
- **Voice + script:** words per second, first line (a paradox, no intro), where the pivot comes ("You see…"), the twist on the last line, tense (present or past).
Write it all into `styles/<channel>.md` with the numbers. Every rule must be a number or a yes/no a picture can be checked against.

### 3. "Turn this into a skill"
Create `.claude/skills/<channel>-style/SKILL.md` that says: use the animated-shorts workflow, with the look in `styles/<channel>.md`, and lists the exact engine settings that produce it (the `Look` values: sun, hemi, fog, exposure, aperture, ink, warm/cool, saturation; caption size and position; voice speed; shot length). Test it by building one still of a sample shot and comparing it with a frame from the channel side by side. Fix the numbers until they match.

### 4. "Give me 10 ideas" (or use the master prompt in claude.ai)
Ten true, strange, visual stories that fit the channel, **ranked against the active rules in `insights/playbook.md`** (say for each idea which rule it satisfies and which topic family it belongs to). For each one, **search YouTube** for the topic and write down the biggest Short and long video on it. If a Short already has millions of views on the same story, drop it (someone told it already). Pick one with a clear twist.
- **Creative Angle Lock — Mischievous Double-Entendre Hook + Real Process ("Humor Travieso Filtrado"):**
  - Every Short MUST start with a cheeky, absurd, naughty-sounding, or dark-humor double-entendre hook about an everyday object, food, or industrial/mechanical process (e.g., cucumbers/pickles, sausages, nuts & bolts, lubrication, pressure valves, bananas, cream filling, bananas/melons) that grabs 100% attention in the first **1.5 seconds** (the object/action must already be on screen at frame 0), **strictly filtered with clean, literal, platform-safe vocabulary** so it NEVER triggers TikTok/Reels/YouTube demonetization or community strikes.
  - Immediately pivot with deadpan documentary seriousness into the **100% real, accurate industrial, mechanical, or scientific manufacturing process** behind that object, sneaking in subtle, family-friendly winks (e.g., *"aquí el tamaño no importa"*, *"entra a presión"*) and ending with a viral **"tag/send this to your friend who..."** CTA.
- **YouTube Validation & 4X Feasibility:**
  1. Check search demand, existing views, and Tier-1 (US/UK/CA) high-RPM potential vs. Spanish-market competition. Explicitly confirm whether the topic works for **4X Production** (a specific Short + a broader generic 6–10 min Long video covering the underlying industrial/food/mechanical engineering process) or **Shorts only**. Record the top reference video URL/ID and its title in `episodes/epN/story.md` so Step 10 can audit its thumbnail.
  2. When pitching ideas, always provide: (a) the cheeky filtered double-entendre opening line, (b) the real industrial/technical steps, (c) the viral "tag your friend" angle, and (d) the broader 6–10 min Long video topic.

### 5. "Write the script"
Write `episodes/epN/story.md` in the measured style:
- **Retention rules (measured, see `insights/playbook.md`):** 1 of 4 viewers leaves in the first second and half of the rest leave between second 3 and 10. So:
  - **Hook in ≤1.5 s of voice** (6–9 words max), and the object or the action the line talks about is already on screen at frame 0: no fade-in, no title card, no establishing shot.
  - **No bridge line without information.** The old *"No te preocupes, hoy te traigo la solución..."* / *"Don't worry, today I have the solution..."* is forbidden. The 2nd line already gives the first visual fact (a number, an extreme condition, something you can see).
  - **Hard length: 45–55 s, max 60 s** (≈150–185 words at 3.5–3.7 words per second). Cut steps to fit; never speed up the voice to fit. `timing.json` `total` > 60 blocks the render (Step 7).
  - **Re-hook the open loop** around second 15 and second 30 with one short line (*"…y el cuarto paso es el raro"* / *"…and step four is the weird one"*). The "4th step nobody sees" loop kept twice the viewers at second 30.
- **First line (Cheeky Double-Entendre Hook):** an absurd, mischievous, or double-meaning question/statement using 100% innocent literal words (no explicit profanity, no banned words, completely safe for monetization), delivered in ≤1.5 s.
- **Deadpan Escalation:** straight after the hook, with serious documentary authority, go into the **real step-by-step industrial, chemical, or mechanical process** with concrete measurements, keeping subtle wordplay.
- **Viral Friend-Tag & Series Close:** connect the finished product to **"your friend who is obsessed with [object]"** to trigger shares, then close with the series promise (see Beat 6).
- **Respect the Performance brief** at the top of `story.md` (Step 0): target duration, hook pattern, CTA and the episode experiment. The brief overrides any number in this skill.
- **Fact check every claim** about the industrial/technical process and put the sources in a table at the bottom of `story.md`.
- **Series identity:** every Short belongs to the series **"¿Cómo se hace? #N"** / **"How Is It Made? #N"** (N = episode number). Put it in the first caption line of `upload.md` and as a small in-world sign in the last shot, so viewers have a reason to follow.
- **Bilingual 4X Scripting & 6-Beat Retention Blueprint (45–55 s):** when producing bilingual versions, write **native adaptations** (never literal translations, adapting local idioms and double-entendres naturally) for both **English (`epN_en`)** and **Spanish (`epN_es`)**. Use this structure (target seconds in brackets; one voice line per shot, 12–16 shots in total):
  1. **Beat 1 — Hook + 3+1 Open Loop [0–5 s]:** the double-entendre line (≤1.5 s) over a shot that already shows the object/action, then one line with 3 fast process facts teasing a **4th step** (*"Agua a presión, un 6 % de sal, semanas en un tanque… y un cuarto paso que lo cambia todo."*). No definition, no "how is it really made?" question.
  2. **Beat 2 — Industrial step 1, extreme condition [5–14 s]:** show the raw object under high pressure, extreme heat or mechanical sorting with numbers on set (`bar`, `°C`, `rpm`).
  3. **Beat 3 — Transformation + wink + proof [14–28 s]:** the core transformation with a clean wink (*"aquí el tamaño no importa"* / *"size doesn't matter here"*) and the 3D X-ray/cutaway showing it happen. Re-hook line near 15 s.
  4. **Beat 4 — Twist or viewer comment [28–36 s]:** pick ONE: what ruins the batch if uncontrolled, OR a physical in-world viewer comment card (never a bare `?` sign). For the card add a `comment` object to that shot in `shots.json` (`{"username": "orgalus_", "avatarStyle": "mecha", "seed": 2, "question": "¿Seguro que con ese tamaño basta?"}`, `avatarStyle`: `"person" | "mecha" | "pet" | "tech"`); `<CommentCard />` renders it inside the 3D scene in Step 7. Do not generate a standalone image. Re-hook line near 30 s.
  5. **Beat 5 — 4th step reveal + before/after [36–48 s]:** reveal the hidden final step (cutting, sealing, sterilising…), then contrast the raw object with the finished product labelled for **"that friend who is obsessed with [object]"** (*"etiqueta a tu amigo que está obsesionado con…"* / *"tag your friend who is obsessed with…"*). Everyday comparisons go inside Beats 2–3 as half a line, not as their own step.
  6. **Beat 6 — Series close [48–55 s, max 3 s of voice]:** pick the ending based on whether a `Long` video exists:
    - **Case A — Short WITH a companion Long video (`4X` episode):** *ES:* *"El proceso completo está en el vídeo largo de mi canal. Mañana, cómo se hace [siguiente objeto]: síguenos."* / *EN:* *"The full process is in the long video on my channel. Tomorrow: how [next object] is made. Follow."*
    - **Case B — Standalone Short (NO companion Long video):** *ES:* *"Mañana, cómo se hace [siguiente objeto]. Síguenos para no perdértelo."* / *EN:* *"Tomorrow: how [next object] is made. Follow so you don't miss it."* The next object must be real (the next planned episode in `insights/playbook.md` or a topic viewers asked for in the comments).
- **Character Voice Casting & Emotion Direction:** Include a casting header in `story.md` defining characters, Kokoro draft IDs, ElevenLabs master IDs, and per-shot emotional tags. Use a **serious documentary narrator** (`em_alex` / `David Martin` in ES; `am_michael` / `Brian` in EN) to maximize contrast with the absurd double-entendre humor:
  - Arc: `[intriguing]` (cheeky hook) → `[curious]` / `[serious]` (industrial steps) → `[chuckles]` / `[amazed]` (wink & transformation) → `[enthusiastic]` / `[warm]` (friend-tag & series close).

Split it into `episodes/epN/shots.json` (and `episodes/epN_en/shots.json` + `episodes/epN_es/shots.json` for bilingual runs): one line of voice per shot (`{"id", "text", "say"?, "speaker"?, "emotion"?, "comment"?: {"username", "avatarStyle"?, "seed"?, "question"}}`; `say` = how numbers are spoken, e.g. "eighteen_seventy-five" for "1875").

### 6. "Make the voice"

**A. Voice bible + emotional arc (before generating audio)**
- Add a casting header in `story.md`: character, age/attitude, pacing, allowed emotions, pronunciation notes, forbidden flat reads.
- Mark every shot in `shots.json`: `{"id","text","say?","sayTts?","voice?","emotion?","model?","speed?","stability?","style?","gap?"}`. `text` stays clean for captions; `say` is phonetic display-safe; `sayTts` is TTS-only expressive text.
- Require an arc, not a flat read: hook=`intrigued/curious`, setup=`analytical`, risk/process=`serious`, wink/reveal=`chuckles/amazed/enthusiastic`, close=`warm/proud`. If >3 consecutive shots share emotion+speed, rewrite direction.

**B. Zero-cost Kokoro draft first**
- `node scripts/voice.mjs epN <voice> <speed>` (EN `am_michael 1.05`, ES `em_alex 1.05-1.06`). Writes `public/epN/voice.wav` + `episodes/epN/timing.json`.
- Kokoro has limited acting control: simulate intent with per-shot `speed` (0.98-1.08), short sentences, punctuation/`?`/`!`, and `say` phonetics. Treat as prosodic draft, not final acting.

**C. ElevenLabs master after visual validation**
1. Generate Kokoro for `epN_en`/`epN_es` before visual iteration (zero credits).
2. Only after step 7.2 `stills.mjs` passes 100%, check ElevenLabs credits/subscription.
3. If credits are sufficient, render master with `node scripts/elevenlabs-voice.mjs <ep> <voiceId> <voiceLabel> <baseSpeed> [modelId]`.
  - `eleven_v3`: use audio tags in `sayTts`/emotion (`[whispers]`, `[chuckles]`, `[excited]`, `[serious]` as supported) for high acting range.
  - `eleven_multilingual_v2`: no bracket tags; express emotion via punctuation, sentence shape, and per-shot settings.
4. The script auto-applies emotion presets and sends `previous_text`/`next_text` for continuity; per-shot fields override presets.

| Emotion | stability | similarity_boost | style | speed x |
|---|---:|---:|---:|---:|
| intrigued/curious | 0.30-0.35 | 0.78 | 0.50-0.55 | 1.00-1.02 |
| analytical | 0.55 | 0.82 | 0.25 | 0.98 |
| serious | 0.50 | 0.85 | 0.30 | 0.96 |
| amazed/enthusiastic | 0.25-0.28 | 0.75-0.76 | 0.60-0.65 | 1.03-1.04 |
| warm/proud | 0.42-0.45 | 0.80-0.82 | 0.35-0.40 | 0.98-0.99 |

5. After ElevenLabs pass: overwrite `public/<ep>/voice.wav`, **re-run/keep new `timing.json`**, re-check shot durations/captions, then render. Never touch previous episode audio.

**D. Voice QA gate**
- Listen hook, reveal, outro; confirm audible energy/rhythm change.
- Check no clipping, no mispronounced numbers/names, captions aligned to new timing.
- If one shot is flat, regenerate only that shot with adjusted `emotion/sayTts/speed/stability`, then rebuild timing/audio.

### 7. "Build the video"
1. Write `src/epN/sets.tsx` (the places), `src/epN/cast.ts` (the characters) and `src/epN/shots.tsx` (one entry per shot: look, camera from/to, focus distance, who stands where). Copy `src/ep1/` as the example. Use the kit in `src/engine/kit.tsx` (Box, Cyl, Roof, House, Window, Lamp, Cab, Cart, Fire, Sign, Snow…) and add new pieces there when a story needs them.
  - **3D Physical Viewer Comment Card (`src/engine/CommentCard.tsx`):** Whenever a shot in `shots.json` contains a `comment` object, render `<CommentCard username={shot.comment.username} question={shot.comment.question} avatarStyle={shot.comment.avatarStyle} seed={shot.comment.seed} />` as a physical off-white paper card (`#F4EFEA`) inside the 3D scene (held by a character or angled naturally in front of the camera so it receives scene lighting, soft shadow tinting, and `InkPass` edges — never flat 2D screen text). If `src/engine/CommentCard.tsx` does not exist yet, create it with procedural circular canvas avatars (`person`, `mecha`, `pet`, `tech`), lowercase username, and dark left-aligned sans-serif question text.
  - **Bilingual 3D Reusability:** Keep all other in-world 3D labels strictly numerical/universal (`25 cm`, `4 bar`, `5 mm`, `-40 %`, `1,000 °C`) so the exact same `sets.tsx`, `cast.ts`, and `shots.tsx` render both the English (`epN_en`) and Spanish (`epN_es`) videos without duplicating 3D geometry (only passing `shots.json`'s localized `comment` text when a comment card shot is active).
2. **Check stills before rendering:** `node scripts/stills.mjs <ids>` and look at every still. Check: is the subject in frame, is a face covered, is the camera inside a wall, is anyone hidden behind someone else, does the shot show what the line says, is it too dark or too yellow. Fix and check again. *(Complete this check before triggering the ElevenLabs audio upgrade in step 6).*
  - **Retention checks (block the render if one fails):** (a) the still at frame 0 and at 1 s already shows the object/action the hook line talks about, readable at phone size, with no fade-in, title card or empty establishing shot; (b) `timing.json` `total` is ≤ 60 s (target 45–55 s): if not, go back to Step 5 and cut beats, never speed up the voice; (c) the 2nd voice line starts before 2.5 s.
3. Make the sound: write `episodes/epN/sound.json` (ambience per shot + sound effects at the moments things happen), then `node scripts/sound.mjs epN`.
4. Render (only after the retention checks in 7.2 pass): `npx remotion render src/index.ts Short episodes/epN/out/episode_N.mp4 --codec=h264 --crf=18` (add `--concurrency=2` if system RAM/CPU needs smooth throttling; render both `Short-EN` and `Short-ES` when doing bilingual 4X).

### 8. "Make it yours"
Copying a channel exactly makes you the 50th copy. Add your own main character to `cast.ts` (describe hat, coat, colours, hair, moustache…). Characters are drawn in code, so they look exactly the same in every shot and every video. Change the palette or the light a little in your style file.

### Character style: Meme-Fusion (channel default, `ref/personajes_meme.jpg`)
Every new episode uses the meme-fusion characters (`style` defaults to `"meme"` in `src/engine/draw.ts`). Episodes 1–7 are pinned to `style: "classic"` so they re-render unchanged; never remove that pin from an old cast.
- **Anatomy (measured on the reference):** round white head ≈ 42% of the height with a grey cel crescent on the left edge, pill torso ≈ 29% (width ≈ 0.66 × head Ø), filled trouser legs ≈ 27% with black oval shoes, thick black stick arms with a slight elbow bend, black mitten hands with a thumb. Outline `11 px` at full height (≈ 0.033 × head Ø), interior lines ≈ 40% of it, `lineCap/lineJoin = "round"`. Shading = flat colour + a darker band on the left edge of head, hats, clothes and props. `headScale` adjusts the head if a story needs it (1 = reference).
- **`face` (spec default) / `pose.face` (per shot):** `neutral`, `smirk`, `troll`, `lol`, `laugh` (lol + tears), `rage` (FFFUUU: V brows, clenched teeth, flush, vein), `scream`, `poker`, `derp`, `high`, `skeptical`, `suspicious`, `happy`, `proud`. All are drawn inside the head with the same ink — never paste meme images. `talk: true` animates the mouth of every face. Priority: `pose.face` > `pose.eyes/mouth` > `spec.face`; the old `eyes`/`mouth` values still work.
- **`outfit`:** `shirt`, `plaid`, `polo` (badge), `labcoat` (white coat, light-blue shirt `shirt`, tie `tie`, dark trousers), `overalls` (denim `denim`, undershirt = `coat`), `hivis` (orange `vest` + reflective stripes over the `coat` shirt). `plaid: "<line colour>"` makes any shirt or undershirt checked. Also `pants`, `tie`, `badge`, `toolbelt`, `gloves`.
- **Head gear:** `hat: "hardhat" | "cap" | "visor"` (plus the classic hats), `hatColor`, `goggles: true` (clear light-blue safety goggles), `headphones: true` (technician ear defenders), `hair` + `hairline: "mop" | "side" | "brush" | "curly" | "tufts"`, `moustache`, `beard`, `glasses`, `freckles`.
- **Hand props:** `prop: "wrench" | "blueprint" | "gear" | "walkie" | "clipboard"` (plus the classic props). Use `armR: "show"` (forearm raised beside the body, like the reference) or `"hold"` for the clipboard; `propHand: "L"` for the left hand.
- **Arms:** `down`, `hips`, `wave`, `point`, `hold`, `up`, `cross`, `shrug`, `drink`, `warm`, `show`. Also `walk`, `sit`, `look`, `shiver`.
- **Ready-made cast:** `MEME_CAST` in `src/engine/CastSheet.tsx` (inspector, scientist, mechanic, foreman, safety, welder, tech, surveyor…). Copy one into `src/epN/cast.ts`, e.g.
  `export const guide: ToonSpec = { hat: "hardhat", goggles: true, outfit: "labcoat", coat: "#f4f4f2", tie: "#2f4e8a", face: "smirk" };`
- **Check the model sheet** after changing a character or `draw.ts`: `npx remotion still src/index.ts CastSheet out/stills/cast.png --props='{"sheet":"cast"}'` (also `"faces"` and `"poses"`), and compare it with `ref/personajes_meme.jpg` before checking the shot stills.

### 9. "Make the long version"
Same characters and sets, 16:9 (`Long` composition). A long video needs a longer story: write a 6–10 minute script with the same formula (several mini-stories or one deeper story), more shots, then render `Long`. Shorts bring people in, long videos earn more per view.
- **Generic Broad-Topic Expansion & Long-Video Dual Outro (Bilingual `Long_EN` + `Long_ES`):** While the Short focuses on one cheeky hook and specific process, the `Long` version must cover the underlying industrial, food, or mechanical engineering technology **broadly and generically** across 5 structured chapters (1. Cheeky 3+1 Hook & Global Industrial Scale, 2. Core Physics & Chemistry from First Principles with everyday analogies, 3. Historical Failures & Evolution, 4. Step-by-Step Factory Mechanics + 4th Master Fact reveal, 5. Real-World Applications & Future) to maximize Watch Time and mid-roll ad revenue in both English and Spanish.
- **Long-Video Closing CTA:** End every `Long` episode with an explicit, warm sign-off asking viewers to **hit like**, **subscribe/follow** for more breakdowns, and watch the next recommended video on the channel (*ES:* *"Si este vídeo te ha ayudado a entender cómo funciona esta industria por dentro, dale a me gusta, suscríbete para no perderte los próximos episodios y mira este otro vídeo del canal. ¡Hasta luego!"* / *EN:* *"If this breakdown helped you see how this industry works from the inside, hit like, subscribe for more episodes like this, and check out this next video on the channel. See you in the next one!"*).

### 10. "Generate high-CTR thumbnails" (Execute `.claude/skills/thumbnails-hooks/SKILL.md`)
Right after the script, voice, and video (`Short` and/or `Long`) are rendered, **read and execute the dedicated sub-skill located at `.claude/skills/thumbnails-hooks/SKILL.md`** for the current episode (`epN` / `epN_en` / `epN_es`):
- Pass the **episode ID**, the **target format** (`short` 9:16, `long` 16:9, or `both`), and the **reference video URL/ID** recorded in `episodes/epN/story.md`.
- Follow every step inside `.claude/skills/thumbnails-hooks/SKILL.md` to audit the reference video's thumbnail & title (what to keep vs. improve), combine it with 10 current niche trends and your dual visual style (`cream` Editorial + `dark` CAD), generate `shot_short.png` / `shot_long.png`, and export the winning cover (`thumbnail_<mode>_<N>.png`) before moving to Step 11.

### 11. "Package it"
In `upload.md`, write the exact title/first caption line used on every platform (the Step 0 review matches published videos to episodes by it), the series tag **"¿Cómo se hace? #N"** / **"How Is It Made? #N"**, and the Performance-brief experiment being tested.
- **Publish on all 3 platforms, every episode:** YouTube Shorts (the best platform so far: 92 % of its views come from the Shorts feed), Instagram Reels and TikTok, from the same ≤60 s vertical file. Add a checklist at the end of `upload.md`:
  `- [ ] YouTube Short (ID: …)  - [ ] Instagram Reel (ID: …)  - [ ] TikTok (ID: …)`. A file over 60 s or not 9:16 is published as a normal YouTube video, not a Short: check before uploading. The Step 0 review flags any episode missing on a platform.
- **After publishing:** reply to the first real comments within the first hours (Claude drafts the replies; they are posted only with the user's OK) and pin one own comment that asks which process to explain next. Those answers feed the next idea list (Step 4).
Write `episodes/epN/upload.md`: a curiosity title under 60 characters (no clickbait the video doesn't pay off), a two-line description with the sources, 5 tags, and the winning exported thumbnail (`thumbnail_short_<N>.png` and/or `thumbnail_long_<N>.png`) generated by `.claude/skills/thumbnails-hooks/SKILL.md` in Step 10.
- **Bilingual Channel Separation Rule:** When packaging `epN_en` and `epN_es` (4X deliverables: `Short_EN`, `Short_ES`, `Long_EN`, `Long_ES`), generate separate metadata blocks for **two dedicated language channels** (`EN` and `ES`). Never upload the exact same visual video in two different languages on the same channel on the same day (it tanks CTR/retention and triggers duplicate-content suppression); if using a single YouTube channel, upload only one video file and attach the second language via YouTube's native Multi-Language Audio track.

## Six things that make it look premium (check every shot)
1. **Signs, labels, and viewer comments live in the world** (signs, posters, maps, stamps, and physical `<CommentCard />` boards in the 3D scene — using universal numbers/units like `25 cm` or `4 bar` on set props so 3D sets work in both languages), never flat on top. Ink outlines only where the channel has them: the world is always NOINK; `Look.ink` controls the character/prop silhouette pass (Ricks Clips: characters only, world `ink: 0`).
2. **Shadows are never black.** Tinted to the measured colour (Ricks Clips: blue-violet), from the hemisphere light's ground colour and the grade (`cool`).
3. **The camera never jumps.** Every shot glides from one pose to another (`cam.from` → `cam.to`), with a little sway.
4. **Big round heads, meme-fusion faces:** the head is ≈ 42% of the height, arms are thick black lines, legs are filled trousers, hands are black mittens (see "Character style: Meme-Fusion"). Classic episodes keep their small-head look.
5. **A soft background**, so you only look at the character (`focus` = distance to the subject, `aperture` 0.35–0.6).
6. **Check stills before you render** (step 7.2). It catches a camera stuck in a wall before you waste a render on it, and gates the ElevenLabs credit pass so no paid audio is generated until the visuals are verified.

## Engine baseline: premium 2.5D (apply to every episode)
These are engine defaults, not per-episode hacks. Do not flatten the 3D set, do not put ink on the world, and do not disable the character pass to hide a framing mistake.

1. **Ink separation.** `Stage.tsx` renders the 3D world on layer `0` with NOINK. Drawn characters use `LAYER_CHAR = 1`; only explicitly marked interactive props use `LAYER_INK = 3` (`Box`, `Cyl`, `Sign`, `<CommentCard />` already support `ink`). Sky, snow, glows and particles stay on `LAYER_FX = 2` and never receive ink. The ink pass derives a clean silhouette from a dedicated character/prop alpha render, so 3D geometry never gets black world edges. Defaults: `Look.ink = 1`, colour `vec3(0.07, 0.05, 0.07)`, radius `2.2 * SS / width`. For measured Ricks Clips world ink, use `ink: 0` on the world look and keep character ink at `1`.
2. **Characters read as drawn cels.** `Toon.tsx` uses a 4-step `meshToonMaterial` ramp (`72/148/222/255`), `castShadow receiveShadow`, `customDepthMaterial` with the same alpha cutoff (`0.5`), and `emissiveIntensity = 0.12` (horse `0.12`). Keep big round heads, thin limbs, small mitten hands, and the drawn ink details in `draw.ts`. Characters must stay camera-facing but still sit in the set and cast/receive real shadows.
3. **Lighting + film response.** Keep a warm key and cool hemisphere/ground (never black shadows). `Stage` boosts the directional key by `1.25`, the hemisphere by `1.12`, pushes the ground tint toward indigo `#33348c`, and cuts ambient to `0.65`; `autoClear = true` and `NoToneMapping` prevent double tone mapping. ACES + gamma, split-toning (`warm #ffb070`, `cool #5a4fd0`), contrast, saturation, vignette, fine grain and threshold bloom run once in the final shader. Defaults: `bloom = 0.22`, `threshold = 0.78`, `contrast = 1.16`, `grade = 1`, `grain = 0.012`, `saturation = 1.08`, `exposure = 1.1`, `vignette = 0.35`. Tint shadows, never crush them; keep measured skin neutral with only a light warm lift.
4. **Premium kit + native GLB.** `kit.tsx` uses beveled boxes, `meshPhysicalMaterial` with `clearcoat = 0.08`, painted/brushed/fabric/worn textures from `tex.ts`, physical `Sign` frames with bolts, and `ContactShadow` under heavy props. Generic in-world labels use universal numbers/units. If a story needs a native model, use `<GLBModel src="/path/model.glb" pos rot scale ink />`; it keeps `colormap.png` nearest-filtered, enables real shadows, and clamps roughness/metalness so imports do not look plastic. No downloaded textures, images or HDRIs in the default pipeline.
5. **Camera + autofocus.** Every shot glides with smootherstep (`t*t*t*(t*(t*6-15)+10)`) plus tiny sway; never cut the camera inside a shot. `Stage` autofocuses each frame from the camera to the interpolated `cam.lookFrom → cam.lookTo` point (or `focusTarget` when supplied), smoothing focus by `0.22`; explicit `focus` overrides it. Defaults: `aperture = 0.35–0.6` (never above `0.72` for close-ups). Depth of field must use the downsampled gaussian blur buffer (`tSmall`) with NO radial UV offsets, and the blur mix never exceeds `0.78`; repeated radial taps cause diagonal ghost copies and are forbidden. If a face looks blurred, fix focus/framing, not brightness.

## If something breaks
- Out of usage: wait for the reset, then type "continue".
- The skill isn't found: you opened Claude Code in the wrong folder.
- A shot looks wrong: say exactly what's wrong ("the tree covers his face in shot 7") and fix only that shot, check its still, render again.
- Red text in the terminal: read it, fix the cause, don't just retry.