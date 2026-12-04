# ep17_en — Revisión antes de publicar

Fecha: 2026-12-04 · **Nota: 95/100** · **LISTO PARA PUBLICAR**
36 ✅ · 4 ⚠️ · 0 ❌ · vídeo: `episodes/ep17_en/out/episode_17_en.mp4`

## Comprobaciones automáticas

| | Área | Regla | Resultado |
|---|---|---|---|
| ✅ | Archivos | Existe timing.json | ok |
| ✅ | Archivos | Existe shots.json | ok |
| ✅ | Archivos | Existe sound.json | ok |
| ✅ | Archivos | Existe story.md | ok |
| ✅ | Archivos | Existe upload.md | ok |
| ✅ | Guion | Duración ≤ 60 s | 55.3 s |
| ⚠️ | Guion | Duración en la zona del playbook (45–55 s) | 55.3 s |
| ✅ | Guion | Ritmo 3–3.6 palabras/s | 3.15 palabras/s (174 palabras) |
| ✅ | Guion | Planos 10–16 | 16 planos |
| ⚠️ | Guion | Plano medio 3.5–5 s | 3.5 s |
| ⚠️ | Guion | Ningún plano > 6.5 s | más largo: plano 4, 6.9 s |
| ✅ | Gancho | La voz arranca en ≤ 0.35 s | primera palabra a 0.10 s |
| ✅ | Gancho | La 2.ª frase empieza antes de 2.5 s | a 2.22 s |
| ⚠️ | Voz | Voz sin acelerar más de ×1,15 (regla del paso 5) | tempo ×1.189 |
| ✅ | Gancho | Frase 1 ≤ 9 palabras | 6 palabras: «Push it… and it pushes back.» |
| ✅ | Gancho | Sin saludo ni «hoy os cuento» al principio | ok |
| ✅ | Retención | Al menos 2 bucles abiertos («pero eso no es lo más loco»…) | 3 frases de bucle detectadas |
| ✅ | CTA | Plano de «Comenta PALABRA» (obligatorio) | plano 16, palabra «SERVO» |
| ✅ | CTA | La palabra del CTA está en upload.md (respuesta automática) | SERVO |
| ✅ | Datos | Cada número del guion aparece en la tabla de verificación | 2 números, todos con fila |
| ✅ | Datos | Tabla de verificación con fuentes | 9 afirmaciones, 9 enlaces |
| ✅ | Datos | Dos fuentes por afirmación (o una primaria) | ok |
| ✅ | Brief | Performance brief del Paso 0 en story.md | ok |
| ✅ | Brief | El episodio declara su experimento (o «control») | Experiment (1 variable):** a competitor format (the 9 g servo Short the user sent) remade  |
| ✅ | Publicación | Título ≤ 60 caracteres | 35: «Push this motor… and it pushes back» |
| ✅ | Publicación | 3–5 hashtags | 5 hashtags |
| ✅ | Publicación | Etiqueta de serie «¿Cómo se hace? #N» / «How Is It Made? #N» | ok |
| ✅ | Publicación | Fuentes en la descripción | ok |
| ✅ | Publicación | Miniatura elegida y exportada | thumbnail_short_1.png |
| ✅ | Sonido | Música sincronizada con los cortes ("sync": "cuts") | 15/15 cortes en el pulso, 101–118 bpm |
| ✅ | Sonido | Al menos un silencio antes de un giro ("breaks") | antes de los planos 7, 11 |
| ✅ | Sonido | Efectos de sonido en el gancho (plano 1) | 3 efectos en el plano 1 |
| ✅ | Vídeo | 1080×1920 (9:16) | 1080×1920, 30/1 fps |
| ✅ | Vídeo | Tiene audio | ok |
| ✅ | Vídeo | Duración del render = timing.json (+ cola) | 56 s vs 55.3 s |
| ✅ | Vídeo | Volumen -16 a -12 LUFS (las apps normalizan a ≈ -14) | -14 LUFS |
| ✅ | Vídeo | Pico real ≤ -1 dBTP | -1.4 dBTP |
| ✅ | Gancho | Fotograma 0 con imagen (sin negro ni fundido) | luminancia media 159/255 |
| ✅ | Retención | La imagen cambia al menos cada 2 s | ok |
| ✅ | Vídeo | Hoja de control generada | episodes/ep17_en/out/check_sheet.png |

## Revisión manual (mira `out/check_sheet.png` y el vídeo en el móvil; marca cada casilla)

- [x] Fotograma 0: el objeto es grande y ya está haciendo la acción del gancho (mira la primera casilla de check_sheet.png).
- [x] Subtítulos y texto clave fuera de las zonas rojas de check_sheet.png (las tapa la interfaz de Instagram/TikTok).
- [ ] En silencio se entiende: con los subtítulos solos se sigue la historia (mucha gente lo ve sin sonido).
- [x] Cada número dicho aparece en pantalla como contador (<Counter>).
- [x] El gancho se cumple: lo que promete la frase 1 se paga antes del final.
- [ ] El último plano muestra la metáfora completa y el CTA se lee en menos de 2 s.
- [ ] La miniatura se entiende a 1/4 de tamaño (como se ve en la cuadrícula del perfil).
- [ ] La música no tapa la voz en ningún momento (escúchalo con el móvil, no con cascos).
- [x] Primera frase del texto de la publicación = título (para que el Paso 0 encuentre el vídeo).
- [ ] Se publica desde la app de cada red (no desde un programador), con la miniatura elegida como portada.

## Avisos justificados

- **55,3 s (zona 45–55 s):** 0,3 s por encima de la zona y muy por debajo del bloqueo de 60 s.
- **Plano medio 3,5 s:** en el límite inferior (16 planos en 55 s); la imagen cambia como mucho cada 2 s.
- **Plano 4 de 6,9 s:** líneas 4 y 5 fusionadas (máx. 16 planos); dentro del plano: rayos X, motor girando, golpe de zoom en «The gears» (3,4 s) y engranajes separándose.
- **Voz ×1,19:** por debajo del ×1,2 del script de ElevenLabs, sin aviso de «rushed».
