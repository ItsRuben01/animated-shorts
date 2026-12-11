# ep20_es — Los cambios de la bici vs. las marchas de la moto

Short vertical (1080×1920, 30 fps), 14 planos, voz **Nebu** (toma de ElevenLabs v4 hecha por el usuario, 59,1 s, 165 palabras, 2,79 palabras/s).
**Origen:** el usuario escribió el guion en el chat de claude.ai (gancho optimizado hasta 9/10 en su analizador), generó la voz en ElevenLabs y pidió el vídeo en planos 3D, con referencias de estilo y **respetando el estilo del canal** (ep19).

## Estilo visual
- **Igual que ep19:** la calle crema de un solo mundo (`Street` de ep19), tinta fina en el mundo, sombras azuladas, los personajes meme del canal (`maker` y `friend`), las vistas interiores sobre el soporte de madera, `BuildCaptions` con las palabras clave en rojo, `HookTitle` en el fotograma 0, la tarjeta crema, el `InfoPill` con un número que se mueve en cada plano de cuerpo y las etiquetas «● nombre».
- **De las referencias de este chat** (Shorts «¿Por qué un pedalazo…?» y «How do bike gears work»): primeros planos macro del casete y de la cadena con la pieza clave resaltada en amarillo (`HI = #ffd23f`, el amarillo del HookTitle), la cámara que sigue a la pieza y el desviador empujando la cadena piñón a piñón.
- **Piezas nuevas en código** (`src/ep20/mech.tsx`, escala real): una bici con plato de 42 dientes, bielas de 172 mm, casete de 9 piñones (11–32), una cadena de eslabones (paso de 1/2") que envuelve el piñón activo, un desviador con jaula y roldanas, una maneta con su cable y el caballete de taller. También una moto *naked* con la tapa del motor que se vuelve transparente (pistón y caja dentro) y la caja de cambios: 4 parejas siempre engranadas, un selector de garras con su horquilla, el embrague de discos y el aceite.

## Cambios tras la primera hoja de fotogramas (usuario: «la moto parece de lego»)
- **Moto rehecha desde cero** (`src/ep20/moto.tsx`, Moto20 v2): naked con depósito, asiento y colín esculpidos (perfiles extruidos con bisel grande), chasis de tubo curvo, horquilla con barras doradas y tijas, basculante + amortiguador con muelle helicoidal, llantas de 6 palos dobles con discos y pinzas, motor CERRADO (cárter, cilindro con aletas unidas al bloque, culata, caja de admisión, radiador, escape con silencioso). La tapa derecha del cárter (`cover`) y el cilindro (`see`) se vuelven transparentes y enseñan, en su sitio, la caja de cambios + el embrague y los pistones. El eje de salida de la caja mueve el piñón y la cadena hasta la rueda trasera.
- Aparcada en ángulo (20° hacia cámara) sobre su pata de cabra. Planos 2B, 10 y 14 reencuadrados: arrancan con la moto entera y empujan hasta el motor; el friend se ha movido fuera del eje de cámara.

## Pendiente antes de publicar (avisos)
- **Paso 0 (revisión de rendimiento) no ejecutado** en este chat: no se actualizó `insights/playbook.md`.
- **Bucle visual (paso 7.2) no ejecutado:** el entorno de creación no tenía acceso a npm, así que el código solo se ha comprobado con esbuild. Hay que hacer `node scripts/stills.mjs --ep=ep20_es --all --comp=Ep20Shot-ES --at=0.15,0.85 --sheet` y corregir. Los puntos más probables de ajuste son las posiciones de las etiquetas (`Tag x/y`), los encuadres macro de los planos 1, 2, 7, 8 y 9, y la posición de los personajes.
- **Sin CTA de palabra clave:** el audio no incluye la frase «Comenta «PALABRA»», así que `check.mjs` lo marcará como ❌. Propuesta: grabar una línea extra («Comenta «PIÑÓN» y te mando cuál usar en cada cuesta.») y añadir un plano 15 con `<CommentCTA>`.
- **Timing de palabras:** viene de `silencedetect` (−32 dB) más un reparto por sílabas dentro de cada pausa, porque no hubo transcripción. Las frases están clavadas a las pausas reales; las palabras sueltas pueden desviarse unos 0,1–0,2 s.
- **Solo ES:** no hay versión EN ni Long.

## Mapa de planos

| Plano | Pieza | En pantalla | Número que se mueve |
|---|---|---|---|
| 1 | 1 Gancho | Macro del casete en marcha; a los 1,1 s la cadena salta de piñón (destello amarillo); la cámara se aleja hasta la bici en el caballete y el maker. HookTitle «TU BICI HACE / LO IMPOSIBLE» | — |
| 2 | 2 Promesa | La cadena salta 2 piñones → barrido a la moto junto al bordillo, con la tapa transparente: los engranajes giran sin moverse de sitio | `0,0 → 0,4 s` |
| 3 | 4 Bucle 1 | «¿Cuál es el secreto?»: zoom de impacto al maker, que se encoge de hombros | — |
| 4 | 3 Cuerpo 1 | El maker se señala las piernas junto a la bici | — |
| 5 | 3 Cuerpo 1 | Primer plano de las bielas | `0 → 90` pedaladas/min |
| 6 | 3 Cuerpo 1 | Tarjeta crema «mismo ritmo, otra marcha»: cuesta (piñón de 32) frente a llano (piñón de 11), ambos a 90 rpm | ruedas a distinta velocidad |
| 7 | 5 Cuerpo 2 | La maneta hace clic → barrido por el cable al desviador, que empuja la cadena 3 piñones | — |
| 8 | 5 Cuerpo 2 | Piñón grande resaltado | `0 → 1,3` vueltas de rueda por pedalada |
| 9 | 5 Cuerpo 2 | Piñón pequeño resaltado | `1,3 → 3,8` |
| 10 | 6 Bucle 2 | La moto con el pistón bombeando tras la tapa transparente | `900 → 6.000` rpm |
| 11 | 7 Cuerpo 3 | Caja sobre el soporte: la carcasa se vuelve transparente, 4 parejas siempre engranadas, sube el aceite | `4 de 4` parejas |
| 12 | 7 Cuerpo 3 | El selector se desliza a la siguiente pareja; los discos del embrague se separan | fuerza `100 → 0 → 100 %` |
| 13 | 8 Cierre | Toda la transmisión de la bici iluminada: «a la vista» | — |
| 14 | 8 Cierre | La tapa de la moto se cierra y la cámara se aleja sobre las dos; cartel «#20» | — |

## Comprobación de datos
| Dato | Valor usado | Fuente |
|---|---|---|
| Cadencia eficiente | 80–90 rpm | Recomendación habitual de entrenamiento en ciclismo (p. ej. guías de cadencia de GCN / TrainingPeaks) |
| Paso de cadena | 12,7 mm (1/2") | Estándar ISO 606 de cadenas de bici |
| Relación 42×32 / 42×11 | 1,31 / 3,82 vueltas de rueda por pedalada | Cálculo dientes plato / dientes piñón |
| Cambio en < 1 s | sí (un cambio de cadena tarda una fracción de vuelta de biela) | Funcionamiento del desviador |
| Caja de moto con engranajes siempre engranados, selector de garras y embrague de discos en aceite | sí | Caja secuencial de engranajes constantemente engranados (*constant-mesh*), estándar en motos |
