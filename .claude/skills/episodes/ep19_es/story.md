# ep19_es — El coche que se carga mientras frena

Short vertical (1080×1920, 30 fps), 16 planos, 8 piezas de retención, subtítulos karaoke, HUD (`<Counter>`, `<ProgressCards>`) y CTA de palabra clave (`<CommentCTA>`).
**Origen:** el usuario pidió replicar el Short de SabiooEsp *Ese COCHE eléctrico no GASTA batería al FRENAR* (`8AhBwInxybA`, 146 s, 311 K en ~1 día). Análisis fotograma a fotograma: `styles/sabiooesp.md`.
**Lo que se copia:** la estructura (cadena «pero <problema> → así que <solución>», el coche que se desmonta en el fotograma 0, el giro «el motor funciona al revés», el consejo de la batería al 100 % y el bucle final).
**Lo que no se copia:** su audio, su texto ni sus analogías (caballo, burro y zanahoria, vaso de agua). El texto, las analogías (piano de cola, tentetieso, la ola del estadio, dinamo de bici) y la voz (Nebu) son nuestros. La duración se recorta de 146 s a ≤ 60 s.

## Estilo visual (decisión del usuario, 2026-12-09)
Se copia el **estilo visual completo de la referencia, sin personajes de dibujos** y lo más realista posible: un solo mundo luminoso (calle con suelo crema), también para los planos de dentro (motor sobre un soporte de madera, chasis abierto en la calle); subtítulos que se construyen palabra a palabra con la palabra clave en rojo (`BuildCaptions`); tarjetas crema con dibujo de línea, paneles negros tipo pizarra, pastilla oscura de batería y etiquetas «● nombre» (`src/engine/ExplainerHud.tsx`). Sin `HookTitle` ni tarjetas `? ? ? ?`. Medidas en `styles/sabiooesp.md`. El texto y la voz siguen siendo propios.

## Performance brief (de insights/playbook.md, 2026-12-09)
- **Duración objetivo:** 50–58 s (máx. 60 s, bloqueo). 179 palabras habladas: medir en `timing.json` y recortar palabras si pasa de 60 s.
- **Gancho:** 6 palabras («Este coche se carga… mientras frena.»), debe acabar antes de 2,5 s. Ángulo: *rompe-patrón* (el número de batería **sube** al frenar). Sin frase puente. La 2.ª frase ya enseña algo: el coche se desmonta en piezas.
- **Tema:** vehículos (familia tangible, regla 7). Proximidad `street`: más débil que la comida, compensada por la demanda probada en la referencia.
- **CTA:** «Comenta «FRENO» y te paso cómo conducir con un solo pedal.» (sin «privado», para que valga también en YouTube: regla de `insights/youtube-shorts_2026-12-07.md`). Nada de «síguenos» al final: el último plano cierra el bucle.
- **Experimento (1 variable): H-cadena.** Guion en cadena problema → solución + bucle. Comparar con Servo (ep17: TikTok 12,2 s de media, YT ES 36 %) y Turbo (ep16: TikTok 4,7–7,8 s). Éxito: TikTok > 12 s de media y YT > 50 % visto.
- **Por qué:** (1) Servo y Turbo siguen en el techo (~1.250 YT / ~700 TikTok); (2) la referencia, con esta fórmula, hizo 311 K; (3) Aviones (el único con bucle) tiene la mejor curva de YT (75 %).

## Validación del tema (2026-12-09)
- **Shorts ≤ 70 s, tema exacto:** «Regenerative Braking | Essentials» 78 K (EBRutduC9vo) · «Brake Energy Regeneration» 42 K (WwiKllsJ-sY) · «Frenado regenerativo | BYD» 9,5 K (1eSlYqnfxpg).
- **Ángulo cercano:** «Do It All With One Pedal | Regenerative Braking» 110 K (LPJGVXcSKhA) · «How long does it take to charge an electric car?» 145 K (ArbjUP9sE-g) · «One Pedal Drive – Volvo XC40» 44 K.
- **Referencia (> 70 s):** SabiooEsp 8AhBwInxybA, 311 K en ES en ~1 día.
- **TikTok / Instagram:** no comprobados (pendiente de que el usuario lo mire en las apps).
- **Veredicto:** el explicador corto no pasa de 100 K; el ángulo «un solo pedal» sí (110 K), por eso es la promesa del CTA. Se sigue porque el usuario pidió replicar esta referencia y la referencia demuestra demanda en ES.
- **Vídeo de referencia para el Paso 10 (portadas):** `8AhBwInxybA` — «Ese COCHE eléctrico no GASTA batería al FRENAR🔋🚗».

## Puntuación de la idea
- **Proximidad:** `street` (no pasa el filtro hand/home; excepción por petición del usuario y demanda de la referencia).
- **Fotograma 0:** un coche rojo frenando ante un semáforo, con las luces de freno encendidas, mientras el HUD de batería **sube** `64 % → 67 %`.
- **Mecanismo visible:** las ruedas hacen girar el imán, las bobinas se iluminan, una flecha de corriente va hacia la batería y el número sube.
- **Metáfora única:** el coche se desmonta y se vuelve a montar pieza a pieza en la misma calle (un solo mundo, sin cortes de escenario). Rastreador: 4 tarjetas `? ? ? ?` → PILAS · SUELO · MOTOR · FRENO.

## Mapa de las 8 piezas

| Plano | Pieza | En pantalla | Número que se mueve |
|---|---|---|---|
| 1 | 1 Gancho | Fotograma 0: coche rojo frena en el semáforo, luces de freno rojas; HookTitle «FRENA / Y SE CARGA» | batería `64 % → 67 %` (sube) |
| 2 | 2 Promesa | El coche **estalla en piezas** y queda una tabla con 4 ruedas; cae una pila | tarjetas `? ? ? ?` |
| 3 | 3 Cuerpo 1 | La pila tiembla bajo una mochila y no la mueve; llueven pilas | `1 → 4.416` pilas |
| 4 | 3 Cuerpo 1 | Bloque verde de pilas en una báscula junto a un piano de cola que sube en el otro platillo | `0 → 478 kg` |
| 5 | 3 Cuerpo 1 | Bloque en el techo → vuelca en la curva; se aplasta por el suelo; un tentetieso se balancea al lado; tarjetas 1 y 2 ✓ | inclinación `35° → 5°` |
| 6 | 4 Bucle 1 | Zoom a la 4.ª tarjeta `?`, que brilla | — |
| 7 | 5 Cuerpo 2 | Motor abierto: imán N/S dentro del anillo de bobinas de cobre | — |
| 8 | 5 Cuerpo 2 | Bobinas que se encienden en círculo (ola) y el imán gira detrás; tarjeta 3 ✓ | `0 → 15.000 rpm` |
| 9 | 6 Bucle 2 | Golpe de cámara al pie que pisa el freno; la música se corta (break) | — |
| 10 | 7 Cuerpo 3 | Pastillas sobre el disco, que se pone al rojo; olas de calor | energía perdida `100 % → 0 %` |
| 11 | 7 Cuerpo 3 | El pie sale del acelerador; flecha azul: la rueda hace girar el imán | — |
| 12 | 7 Cuerpo 3 | Las bobinas brillan y una flecha de corriente va por el cable a la batería | batería `59 % → 63 %` |
| 13 | 7 Cuerpo 3 | Personaje pedaleando una bici con dinamo: al encender la luz, le cuesta más; tarjeta 4 ✓ FRENO | recupera `0 → 22 %` |
| 14 | 8 CTA | HUD batería al 100 % «llena»; el coche frena menos y el personaje se encoge de hombros | `100 %` |
| 15 | 8 CTA | `<CommentCTA>` «FRENO» en el móvil sobre el capó | — |
| 16 | 8 CTA (bucle) | Se vuelve a montar el coche entero: **mismo encuadre que el fotograma 0** | batería `64 %` |

## Casting de voz
- **Narrador:** cómplice y con chispa, nunca documental plano. Borrador Kokoro `em_alex` 1.05 · máster **Nebu** (`rHTtFjgYAGnQOQw7Alsk`, `eleven_v4`).
- Arco: `[mischievously]` gancho → `[playfully]` promesa → `[chuckles]/[amazed]/[dramatic]` cuerpo 1 → `[excited]` bucle 1 → `[curious]/[playfully]` motor → `[amazed]` bucle 2 → `[thoughtful]/[dramatic]/[curious]/[chuckles]` frenada → `[whispers]` consejo → `[excited]` CTA → `[warmly]` cierre en bucle.
- Pronunciación: «4.416» = «cuatro mil cuatrocientas dieciséis» (pilas, femenino); «478» = «cuatrocientos setenta y ocho»; «100 %» = «cien por cien».

## Verificación de datos

| Dato del guion | Fuente |
|---|---|
| 4.416 pilas 2170 en un Model 3 Long Range (96 grupos × 46) | [InsideEVs](https://insideevs.com/news/342472/tesla-model-3-battery-secrets-revealed-video/) · [Argonne](https://sandbox4-www.anl.gov/node/416771) |
| El paquete pesa ~478 kg (desmontaje de J. Rickard, 2018) | [InsideEVs](https://insideevs.com/news/338107/what-makes-the-tesla-model-3-battery-pack-so-light/) |
| Más que un piano de cola (Steinway D ≈ 450 kg) | Ficha técnica Steinway Model D (≈ 990 lb) — **verificar antes de publicar** |
| La frenada regenerativa devuelve ~22 % de la energía (ciclo combinado EPA) | [fueleconomy.gov](https://fueleconomy.gov/feg/atv-ev.shtml) · [DOE FOTW #1360](https://www.energy.gov/cmei/vehicles/articles/fotw-1360-sept-16-2024-typical-ev-87-91-efficient-compared-30-conventional) |
| Al 100 % de batería se limita la frenada regenerativa (no le cabe más) | Patentes USPTO 6116368 y 6216808 (ver la búsqueda del 9/12) |
| Motor de imanes permanentes + inversor que alterna las bobinas | https://en.wikipedia.org/wiki/Synchronous_motor · https://en.wikipedia.org/wiki/Power_inverter |
| Reductora de una sola marcha (motor ~9 vueltas por 1 de rueda) | Tesla Model 3: relación de reducción 9,0:1 — https://en.wikipedia.org/wiki/Tesla_Model_3 |
