# Voz gratis en Kaggle (IndexTTS 2.5 + tu voz clonada)

## Automático (recomendado)

```
node scripts/kaggle-voice.mjs ep16_es --target=48
```
Sube tus muestras + `episodes/<ep>/shots.json` a un dataset privado de Kaggle, lanza el notebook en una GPU T4 gratis,
espera (~15–20 min) y deja `public/<ep>/voice.wav` + `episodes/<ep>/timing.json` igual que `elevenlabs-voice.mjs`
(la voz anterior se guarda en `tmp/kaggle-voice/backup/`). Opciones: `--only=3,7`, `--reuse`, `--choice=5:2`,
`--emo=0.65`, `--takes=3`, `--tempo=1.1`, `--duration=0.88`, `--dry-run` (ver la cabecera del script).

### Preparación (una vez)
1. `python -m pip install kaggle` (en Windows, mejor así que con `pip`: Smart App Control bloquea `pip.exe`/`kaggle.exe`)
2. Kaggle → *Settings → Phone verification* (sin eso no hay GPU ni Internet).
3. Kaggle → *Settings → API → Create New Token* y sigue lo que indique Kaggle para guardarlo (fichero `kaggle.json` en
   `C:\Users\<tú>\.kaggle\` o la variable `KAGGLE_API_TOKEN`). Comprueba con `python -m kaggle config view` que sale tu usuario.
4. Graba tus muestras con `guion_grabacion_nebu.md` y ponlas en `.claude/skills/voice-refs/`
   (`nebu_ref` obligatoria; `nebu_calmado`, `nebu_picaro`, `nebu_dramatico`, `nebu_emocionado` opcionales).

### Emoción a partir de Cartesia (por defecto)
Cada vez que generas un episodio con `scripts/cartesia-voice.mjs`, se guarda una toma por emoción en
`voice-refs/emo/<emoción>.wav`. `kaggle-voice.mjs` las sube y IndexTTS las usa como **referencia de emoción**
(`EMO_MODE = "library"`), mientras tu timbre sale siempre de `nebu_ref`. Las emociones que aún no están en la
biblioteca usan tu muestra por estado de ánimo. De las 3 tomas por plano se elige la que mejor puntúa en:
se entiende (Whisper) + se parece a tu voz (ECAPA) + varía el tono como la toma de Cartesia de esa emoción.

## Manual
- `indextts25/indextts25_episode_kaggle.ipynb`: el mismo notebook para usarlo desde la web (Import Notebook).
- `indextts25/gen_indextts.py`: script de generación (va incluido en el notebook).
- `tts_bakeoff/`: la comparativa a ciegas inicial de motores.
