# ep19_es — Revisión antes de publicar

Fecha: 2026-12-10 · **Nota: 82/100** · **NO PUBLICAR: hay fallos**
33 ✅ · 9 ⚠️ · 4 ❌ · vídeo: `episodes\ep19_es\out\episode_19_es.mp4`

## Comprobaciones automáticas

| | Área | Regla | Resultado |
|---|---|---|---|
| ✅ | Archivos | Existe timing.json | ok |
| ✅ | Archivos | Existe shots.json | ok |
| ✅ | Archivos | Existe sound.json | ok |
| ✅ | Archivos | Existe story.md | ok |
| ✅ | Archivos | Existe upload.md | ok |
| ✅ | Guion | Duración ≤ 60 s | 59.7 s |
| ⚠️ | Guion | Duración en la zona del playbook (45–55 s) | 59.7 s |
| ✅ | Guion | Ritmo 3–3.6 palabras/s | 3.02 palabras/s (180 palabras) |
| ❌ | Guion | Planos 10–16 | 18 planos |
| ⚠️ | Guion | Plano medio 3.5–5 s | 3.3 s |
| ✅ | Guion | Ningún plano > 6.5 s | más largo: plano 3, 5.1 s |
| ✅ | Gancho | La voz arranca en ≤ 0.35 s | primera palabra a 0.22 s |
| ✅ | Gancho | La 2.ª frase empieza antes de 2.5 s | a 2.46 s |
| ✅ | Gancho | La frase del gancho termina en ≤ 3 s (bloqueo) | termina a 2.35 s |
| ✅ | Gancho | La frase del gancho termina en ≤ 2.5 s (objetivo) | termina a 2.35 s |
| ⚠️ | Voz | Voz sin acelerar más de ×1,15 (regla del paso 5) | tempo ×1.3125 |
| ✅ | Gancho | Frase 1 ≤ 9 palabras | 6 palabras: «Este coche se carga… mientras frena.» |
| ✅ | Gancho | Sin frase puente sin datos en los planos 1–3 | ok |
| ❌ | Gancho | Titular del gancho en el fotograma 0 (hookTitle en el plano 1, 2–5 palabras) | falta "hookTitle" en el plano 1 de shots.json |
| ✅ | Gancho | Sin saludo ni «hoy os cuento» al principio | ok |
| ⚠️ | Retención | Al menos 2 bucles abiertos («pero eso no es lo más loco»…) | 1 frases de bucle detectadas |
| ✅ | CTA | Plano de «Comenta PALABRA» (obligatorio) | plano 17, palabra «FRENO» |
| ✅ | CTA | La palabra del CTA está en upload.md (respuesta automática) | FRENO |
| ⚠️ | Datos | Cada número del guion aparece en la tabla de verificación | sin fuente: 4.416, 478, 100 |
| ❌ | Datos | Tabla de verificación con fuentes | 0 afirmaciones, 0 enlaces |
| ✅ | Datos | Dos fuentes por afirmación (o una primaria) | ok |
| ✅ | Brief | Performance brief del Paso 0 en story.md | ok |
| ✅ | Brief | El episodio declara su experimento (o «control») | Experimento (1 variable): H-cadena.** Guion en cadena problema → solución + bucle. Compara |
| ✅ | Publicación | Título ≤ 60 caracteres | 37: «Este coche se carga… mientras frena 🔋» |
| ✅ | Publicación | 3–5 hashtags | 4 hashtags |
| ✅ | Publicación | Etiqueta de serie «¿Cómo se hace? #N» / «How Is It Made? #N» | ok |
| ✅ | CTA | «Comenta FRENO» en las primeras 125 letras del texto (bajo el título) | ok |
| ⚠️ | Publicación | Hora de publicación planificada (≥ 3 h entre posts de la misma cuenta) | falta «Hora de publicación:» en upload.md |
| ✅ | Publicación | Fuentes en la descripción | ok |
| ❌ | Publicación | Miniatura elegida y exportada | no se nombra ninguna |
| ✅ | Sonido | Música sincronizada con los cortes ("sync": "cuts") | 17/17 cortes en el pulso, 100–122 bpm |
| ✅ | Sonido | Al menos un silencio antes de un giro ("breaks") | antes de los planos 6, 11 |
| ✅ | Sonido | Efectos de sonido en el gancho (plano 1) | 1 efectos en el plano 1 |
| ✅ | Vídeo | 1080×1920 (9:16) | 1080×1920, 30/1 fps |
| ✅ | Vídeo | Tiene audio | ok |
| ✅ | Vídeo | Duración del render = timing.json (+ cola) | 60.4 s vs 59.7 s |
| ⚠️ | Vídeo | Volumen -16 a -12 LUFS (las apps normalizan a ≈ -14) | -11.6 LUFS |
| ⚠️ | Vídeo | Pico real ≤ -1 dBTP | 0 dBTP |
| ✅ | Gancho | Fotograma 0 con imagen (sin negro ni fundido) | luminancia media 160/255 |
| ✅ | Retención | La imagen cambia al menos cada 2 s | ok |
| ⚠️ | Vídeo | Hoja de control generada | ffmpeg no pudo generarla |

## Revisión manual (mira `out/check_sheet.png` y el vídeo en el móvil; marca cada casilla)

- [ ] Fotograma 0: el objeto es grande y ya está haciendo la acción del gancho (mira la primera casilla de check_sheet.png).
- [ ] Subtítulos y texto clave fuera de las zonas rojas de check_sheet.png (las tapa la interfaz de Instagram/TikTok).
- [ ] En silencio se entiende: con los subtítulos solos se sigue la historia (mucha gente lo ve sin sonido).
- [ ] Cada número dicho aparece en pantalla como contador (<Counter>).
- [ ] El gancho se cumple: lo que promete la frase 1 se paga antes del final.
- [ ] El último plano muestra la metáfora completa y el CTA se lee en menos de 2 s.
- [ ] La miniatura se entiende a 1/4 de tamaño (como se ve en la cuadrícula del perfil).
- [ ] La música no tapa la voz en ningún momento (escúchalo con el móvil, no con cascos).
- [ ] Primera frase del texto de la publicación = título (para que el Paso 0 encuentre el vídeo).
- [ ] Se publica desde la app de cada red (no desde un programador), con la miniatura elegida como portada.

## Avisos justificados

_Escribe aquí por qué se publica igualmente con cada ⚠️ (o corrígelo)._
