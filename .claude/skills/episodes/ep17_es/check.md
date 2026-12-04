# ep17_es — Revisión antes de publicar

Fecha: 2026-12-04 · **Nota: 95/100** · **LISTO PARA PUBLICAR**
36 ✅ · 4 ⚠️ · 0 ❌ · vídeo: `episodes/ep17_es/out/episode_17_es.mp4`

## Comprobaciones automáticas

| | Área | Regla | Resultado |
|---|---|---|---|
| ✅ | Archivos | Existe timing.json | ok |
| ✅ | Archivos | Existe shots.json | ok |
| ✅ | Archivos | Existe sound.json | ok |
| ✅ | Archivos | Existe story.md | ok |
| ✅ | Archivos | Existe upload.md | ok |
| ✅ | Guion | Duración ≤ 60 s | 57.3 s |
| ⚠️ | Guion | Duración en la zona del playbook (45–55 s) | 57.3 s |
| ✅ | Guion | Ritmo 3–3.6 palabras/s | 3.02 palabras/s (173 palabras) |
| ✅ | Guion | Planos 10–16 | 16 planos |
| ✅ | Guion | Plano medio 3.5–5 s | 3.6 s |
| ⚠️ | Guion | Ningún plano > 6.5 s | más largo: plano 4, 7.5 s |
| ✅ | Gancho | La voz arranca en ≤ 0.35 s | primera palabra a 0.22 s |
| ⚠️ | Gancho | La 2.ª frase empieza antes de 2.5 s | a 2.51 s |
| ⚠️ | Voz | Voz sin acelerar más de ×1,15 (regla del paso 5) | tempo ×1.18 |
| ✅ | Gancho | Frase 1 ≤ 9 palabras | 7 palabras: «Empújalo con el dedo… y se resiste.» |
| ✅ | Gancho | Sin saludo ni «hoy os cuento» al principio | ok |
| ✅ | Retención | Al menos 2 bucles abiertos («pero eso no es lo más loco»…) | 3 frases de bucle detectadas |
| ✅ | CTA | Plano de «Comenta PALABRA» (obligatorio) | plano 16, palabra «SERVO» |
| ✅ | CTA | La palabra del CTA está en upload.md (respuesta automática) | SERVO |
| ✅ | Datos | Cada número del guion aparece en la tabla de verificación | 2 números, todos con fila |
| ✅ | Datos | Tabla de verificación con fuentes | 10 afirmaciones, 12 enlaces |
| ✅ | Datos | Dos fuentes por afirmación (o una primaria) | ok |
| ✅ | Brief | Performance brief del Paso 0 en story.md | ok |
| ✅ | Brief | El episodio declara su experimento (o «control») | Experimento (1 variable): réplica de un formato de la competencia con nuestro estilo** (mi |
| ✅ | Publicación | Título ≤ 60 caracteres | 40: «Empuja este motor… y te empuja de vuelta» |
| ✅ | Publicación | 3–5 hashtags | 5 hashtags |
| ✅ | Publicación | Etiqueta de serie «¿Cómo se hace? #N» / «How Is It Made? #N» | ok |
| ✅ | Publicación | Fuentes en la descripción | ok |
| ✅ | Publicación | Miniatura elegida y exportada | thumbnail_short_1.png |
| ✅ | Sonido | Música sincronizada con los cortes ("sync": "cuts") | 15/15 cortes en el pulso, 104–123 bpm |
| ✅ | Sonido | Al menos un silencio antes de un giro ("breaks") | antes de los planos 7, 11 |
| ✅ | Sonido | Efectos de sonido en el gancho (plano 1) | 3 efectos en el plano 1 |
| ✅ | Vídeo | 1080×1920 (9:16) | 1080×1920, 30/1 fps |
| ✅ | Vídeo | Tiene audio | ok |
| ✅ | Vídeo | Duración del render = timing.json (+ cola) | 58 s vs 57.3 s |
| ✅ | Vídeo | Volumen -16 a -12 LUFS (las apps normalizan a ≈ -14) | -14.1 LUFS |
| ✅ | Vídeo | Pico real ≤ -1 dBTP | -1.8 dBTP |
| ✅ | Gancho | Fotograma 0 con imagen (sin negro ni fundido) | luminancia media 159/255 |
| ✅ | Retención | La imagen cambia al menos cada 2 s | ok |
| ✅ | Vídeo | Hoja de control generada | episodes/ep17_es/out/check_sheet.png |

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

- **57,3 s (zona 45–55 s):** dentro del bloqueo de 60 s. Para bajar de 55 s había que acelerar la voz ×1,25 (suena atropellada) o quitar una de las 3 piezas del mecanismo; se prefirió la explicación completa.
- **Plano 4 de 7,5 s:** son las líneas 4 y 5 fusionadas para no pasar de 16 planos. Dentro del plano la imagen cambia sin parar: rayos X (0–0,9 s), motor girando, golpe de zoom a 2,8 s y los engranajes separándose hasta el final.
- **2.ª frase a 2,51 s:** 0,01 s por encima del límite (en `timing.json` empieza a 2,44 s; la diferencia es la medición sobre el vídeo).
- **Voz ×1,18:** por debajo del límite técnico de ×1,2 del script de ElevenLabs y sin aviso de «rushed»; ya se quitaron pausas y se acortaron las líneas 1, 13, 14 y 17.
