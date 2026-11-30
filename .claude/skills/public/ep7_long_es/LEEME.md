# ep7_long_es — audio del vídeo largo del pepinillo

Sube aquí tu grabación con el nombre **`voice_raw.mp3`** (o `voice_raw.m4a` / `voice_raw.wav`).

- Guion: `episodes/ep7_long_es/guion_locucion.md` (62 bloques, ~1 s de silencio entre bloques).
- En la web de GitHub cada archivo puede pesar **como máximo 25 MB**: un MP3 de 7 min a 128–192 kbps ocupa unos 7–10 MB. Un WAV de 7 min pesaría 40–80 MB y no se podría subir desde la web.
- Para subirlo: en GitHub entra en esta carpeta → **Add file → Upload files** → arrastra el archivo → **Commit changes** (directamente a `main`).
- `bed.wav` y `mix.wav` no están en git (pesan ~85 MB): antes de renderizar, ejecútalo desde .claude/skills: `node scripts/sound.mjs ep7_long_es`.
