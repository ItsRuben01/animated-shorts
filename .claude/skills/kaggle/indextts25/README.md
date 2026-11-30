# Voz de episodios con IndexTTS 2.5 en Kaggle (gratis)

- `indextts25_episode_kaggle.ipynb`: el notebook (Kaggle → *Create → Import Notebook*).
- `gen_indextts.py`: el script de generación. Ya va incluido dentro del notebook; aquí está para poder editarlo.
  Si lo cambias, regenera el notebook o pega el script en la celda `%%writefile`.

Dataset de Kaggle (`nebu-voz`):
```
nebu_ref.wav            obligatorio (8–15 s, voz de narrador limpia)
nebu_dramatico.wav      opcional
nebu_picaro.wav         opcional
nebu_emocionado.wav     opcional
ep13_es/shots.json      un directorio por episodio (copiado de .claude/skills/episodes/)
```

Resultado: `<ep>_indextts.zip` con `public/<ep>/voice.wav` y `episodes/<ep>/timing.json`, en el mismo formato que
`scripts/elevenlabs-voice.mjs`. Se descomprime dentro de `.claude/skills/`.

La tabla emoción → deslizadores está en la celda de configuración (`EMOTIONS`). Un plano puede llevar su propio
`"emo_vector": [alegre, enfadado, triste, miedo, asco, melancólico, sorprendido, calma]` en `shots.json`.
