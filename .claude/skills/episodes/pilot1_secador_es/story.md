# Piloto 1 — «¿Qué pasa dentro de tu secador?»

Primer episodio de la serie nueva (formato tomado de la estructura de @engineeredwithin1, con nuestro dibujo y estilo propio: sin pixel art ni barra «REAL SPEED»). Short vertical 1080×1920, 30 fps, 15 planos, bilingüe (`pilot1_secador_en` es la adaptación nativa). Código: `src/pilot1/` (`Dryer.tsx` = secador 3D con piezas reales, `Pilot.tsx` = fotogramas de prueba). Fotogramas: `episodes/pilot1_secador/`.

## Brief (de la comparación con @engineeredwithin1, 2026-11-29)
- **Duración objetivo: 45–50 s** (ES 154 palabras ≈ 48 s; EN 143 ≈ 45 s a 3,2 palabras/s). Va por debajo del mínimo de 170 palabras del skill **a propósito**: es la variable del experimento (vídeo más corto y más visual).
- **Formato fijo de la serie:** título «¿QUÉ PASA DENTRO DE TU ___?» + un número grande + objeto de mano a pantalla completa + vista en corte (rayos X).
- **Estilo:** nuestros personajes meme + objeto 3D detallado, colores saturados, sin recuadro ni fondo beige. El personaje es secundario; el protagonista es el mecanismo.
- **CTA:** cerrar el bucle + **Comenta «SECADOR»** → DM con la guía de limpieza (hay que redactarla antes de publicar) + seguir.
- **Experimento:** formato serie (título fijo, corte rayos X, ~45 s) frente a los episodios ep11–ep15. Medir: % de saltos en IG, compartidos por 1.000 alcanzados y seguidores ganados por vídeo.

## Puntuación de la idea
- **Proximidad:** `hand` (casi todo el mundo tiene uno y puede mirar su rejilla al acabar el vídeo).
- **Fotograma 0:** el secador echando aire caliente a la cabeza del amigo; la carcasa se vuelve transparente y se ve el hilo encendido (cambio de estado: cerrado → rayos X).
- **Metáfora única:** el propio secador en corte. El hilo se va encendiendo y apagando según la historia, y al final queda la rejilla limpia.
- **Tracker:** 3 tarjetas `? ? ?` (cómo calienta · por qué no arde · el fallo que lo mata).

## Mapa de las 8 piezas

| Plano | Pieza | En pantalla | Número que se mueve |
|---|---|---|---|
| 1 | 1 Gancho | Fotograma 0: el amigo gritando, el secador apuntándole; la carcasa se vuelve rayos X y aparece el hilo naranja | — (cerrado → transparente) |
| 2 | 1 Gancho | Esfera de vatios + un hervidor que aparece al lado | `0 → 2.000 W` |
| 3 | 2 Promesa | Secador entero girando + 3 tarjetas `? ? ?` | tarjetas 1-2-3 |
| 4 | 3 Cuerpo 1 | Corte: el ventilador gira; partículas azules entran por la rejilla | — |
| 5 | 3 Cuerpo 1 | La cámara recorre el hilo enrollado en la cruz de mica | — |
| 6 | 3 Cuerpo 1 | Las partículas pasan de azul a naranja al cruzar el hilo y salen por la boquilla | `20 → 60 °C`; tarjeta 1 ✓ |
| 7 | 4 Bucle 1 | Empuje rápido de cámara hacia el hilo | — |
| 8 | 5 Cuerpo 2 | El ventilador se para, el aire desaparece y el hilo pasa de naranja a rojo vivo | °C subiendo (sin cifra exacta; solo la barra) |
| 9 | 5 Cuerpo 2 | Primer plano de la tira bimetálica: se dobla, el contacto se abre, chispa; el hilo se apaga | tarjeta 2 ✓ |
| 10 | 6 Bucle 2 | El amigo se inclina hacia cámara, cara de troll | — |
| 11 | 7 Cuerpo 3 | Rejilla trasera vista de frente, cubierta de pelusa | — |
| 12 | 7 Cuerpo 3 | Corte: entra poco aire, el hilo se enciende y la tira salta varias veces (parpadeo) | tarjeta 3 ✓ |
| 13 | 8 CTA | El amigo cepilla la rejilla con un cepillo de dientes; la pelusa cae y vuelve el aire azul | 3 ✓ |
| 14 | 8 CTA | Teléfono: «Comenta «SECADOR»» → enviar → llega el DM | — |
| 15 | 8 CTA | El amigo se seca el pelo tan feliz; el secador en rayos X funcionando bien | — |

**Piezas 3D (hechas, `src/pilot1/parts.tsx`):** tira bimetálica con contacto y chispa (plano 9, y dentro del secador en el plano 12), pelusa en la rejilla (planos 11–13), hervidor con vapor (plano 2), cepillo de dientes (plano 13) y baño de azulejos. El hilo pasa a rojo vivo en el plano 8 (`heat` > 1). **Pendiente:** el pelo del amigo no se mueve con el aire (los personajes son dibujos 2D; solo se ven las rayas de aire caliente).

## Montaje (2026-11-29)
- Voz master: ES Nebu 48,3 s (3,19 palabras/s, atempo 1,16) · EN Brian 45,4 s (3,15 palabras/s, atempo 1,17). Plano 1 ES repetido (estaba plano: 8,5 → 12,7 dB).
- Código: `src/pilot1/shots.tsx` + `Episode.tsx`; composiciones `Pilot1Short-ES` / `Pilot1Short-EN`.
- Vídeos: `episodes/pilot1_secador_es/out/secador_es.mp4`, `episodes/pilot1_secador_en/out/secador_en.mp4`.

## Casting de voz
- Narrador ES: borrador Kokoro `em_alex` → master ElevenLabs **Nebu** (`rHTtFjgYAGnQOQw7Alsk`).
- Narrador EN: borrador `am_michael` → master **Brian** (`nPczCjzI2devNBz1zQrb`).
- Arco: `[mischievously]` gancho → `[playfully]` promesa → `[curious]`/`[dramatic]` cuerpos, `[whispers]` en el riesgo → `[amazed]` en cada bucle → `[excited]` CTA → `[warmly]` despedida.

## Verificación de datos

| Afirmación | Estado | Fuente |
|---|---|---|
| El hilo calefactor es de níquel-cromo (nicrom), enrollado sobre aislantes de mica | ✅ | [HowStuffWorks](https://home.howstuffworks.com/hair-dryer.htm), [Ingenia](https://ingenia.org.uk/articles/how-does-a-hairdryer-work/) |
| Un secador gasta ~2.000 W (los profesionales, 1.800–2.400 W), igual que un hervidor | ✅ rango | [EngineerFix](https://engineerfix.com/how-a-hair-dryer-blower-works-from-motor-to-heat/) (rango del secador); hervidor ≈ 2.000–3.000 W (dato habitual de etiqueta) |
| El aire sale a unos 60 °C | ✅ aprox. | [Ingenia](https://ingenia.org.uk/articles/how-does-a-hairdryer-work/) (corte a ~60 °C); modelos comerciales: 45 / 65 / 105 °C según posición |
| Una tira bimetálica se dobla con el calor y corta la corriente | ✅ | [Ingenia](https://ingenia.org.uk/articles/how-does-a-hairdryer-work/), [BCIT, demostración bimetálica](https://commons.bcit.ca/physics-resources/physics-demonstration-manual/thermodynamics-and-fluid-dynamics/dht04-1-bimetallic-thermostat/) |
| Sin aire, el hilo se pone al rojo vivo | ⚠️ razonable, sin cifra | El nicrom brilla a partir de ~500 °C; no he encontrado una medición en secadores. Por eso el vídeo no da ningún número. |
| La rejilla con pelusa provoca recalentamiento y es de los fallos más comunes | ✅ | [iFixit, fallos comunes del secador](https://www.ifixit.com/Guide/3+-+Hair+dryer+-+Common+failures/169685) |
| ~~20.000 RPM / 500 °C~~ (primeros fotogramas) | ❌ retirado | Sin fuente para un secador normal; los de alta velocidad llegan a 110.000 RPM, pero no es el modelo que enseñamos. |

## Antes de publicar
- Redactar la guía de limpieza que envía el DM de «SECADOR» (desenchufar, quitar el filtro trasero si se puede, cepillo de dientes seco, nunca agua).
- Comprobación de demanda corta (paso 4 del skill): pendiente de que me pases vistas de TikTok/IG sobre secadores por dentro.
