# ep17_es — El servomotor: te lleva la contraria

Short vertical (1080x1920, 30 fps), 17 planos, flujo de retención de 8 piezas, subtítulos karaoke, HUD (`<Counter>`, `<ProgressCards>`) y CTA de palabra clave (`<CommentCTA>`).
**Origen:** el usuario pidió replicar un Short de referencia (micro servo de 9 g, ~88 s, voz ES, servo 3D azul + dedo humano + escenas de bici, radio, barco) con nuestro estilo. Se rehízo a nuestra manera: mundo de maqueta Blender (taller), un servo gigante en el banco, personajes meme-fusión de pie sobre el banco, y guion recortado a ≤ 60 s.

## Performance brief (de insights/playbook.md, revisión 2026-11-29)
- **Estadísticas no refrescadas en esta sesión** (no se volvió a llamar a Windsor): se aplican las reglas activas del playbook tal cual.
- Duración: 45–55 s, máx. 60 s (bloqueo). Borrador Kokoro: 56,2 s. **Máster ElevenLabs (Nebu, `eleven_v4`): 57,3 s**, 173 palabras, 3,02 palabras/s, atempo 1,18 (≤ 1,2). Se quitaron pausas «...» y se acortaron las líneas 1 y 17 para no pasar de 1,2.
- Gancho resuelto en ≤ 1,5 s con la acción en el fotograma 0 (el personaje ya empuja el brazo del servo y este se resiste).
- Sin frase puente: la línea 2 empieza a los **2,44 s** (límite 2,5 s).
- Tema tangible (objeto que se toca en kits de Arduino/robótica), sin jerga en la primera frase.
- **Experimento (1 variable): réplica de un formato de la competencia con nuestro estilo** (mismo tema y mecanismo que una referencia) frente a tema propio. Comparar retención a 3 s y comentarios por 1.000 vistas con ep15.

## Puntuación de la idea
- **Proximidad:** `home` (está en los kits de Arduino, juguetes RC, impresoras; no en la mano de todo el mundo) — pasa, pero más flojo que la comida.
- **Fotograma 0:** el personaje empuja con la mano el brazo blanco del servo; aro rojo de esfuerzo; el contador baja 160° → 132°.
- **Mecanismo visible:** el brazo vuelve solo a 160°; motor → engranajes → potenciómetro → pulso → comparación (brazo fantasma naranja).
- **Metáfora única:** el servo gigante en el banco del taller; el personaje es diminuto a su lado. Rastreador: 3 tarjetas `? ? ?` que, al completarse, se vuelven **amarillas con el icono y el nombre del objetivo** (ENGRANAJES · POTENCIÓMETRO · CIRCUITO), en vez del ✓ (`ProgressCards labels/icons`, pedido por el usuario).

## Validación del tema (2026-12-04)
- Shorts (≤ 70 s), explicativos: «Servo Motor | 3D Design and Working Animation» (22 K) — **ningún explicador corto pasa de 100 K**.
- Ángulo cercano (brazo robot con servos SG90): «Arduino DIY MeArm 4DOF … SG90 / MG90s» — https://www.youtube.com/watch?v=N-_1nxhkiKQ (387 K, 28 s); «SmartJohnY#04 … Robot Arm» (254 K); «Miniature 3-axis Robotic Arm» (238 K).
- Vídeos largos: «Servomotor Explicado» 2,6 M · «Animación: Cómo funcionan un Servo-Motor» 1,9 M · «Servomotor Explained» 1,3 M.
- TikTok / Instagram: **no comprobados** (pendiente de que el usuario lo mire en las apps).
- Veredicto: **demanda corta sin probar en el explicador**; supera 100 K solo por el ángulo cercano (brazos robot). Por eso el plano 14 enseña el brazo robot hecho de servos. Se sigue porque el usuario pidió replicar esta referencia en concreto.
- Vídeo de referencia (para Paso 10): el Short subido por el usuario (sin URL).

## Mapa de las 8 piezas

| Plano | Pieza | En pantalla | Número que se mueve |
|---|---|---|---|
| 1 | 1 Gancho | Fotograma 0: el personaje (sobre el banco) empuja el brazo; aro rojo; tiembla | `160° → 132°` |
| 2 | 1 Gancho | Lo suelta: el brazo vuelve con rebote al ángulo exacto | `132° → 160°` (verde) |
| 3 | 2 Promesa | Motor normal girando sin parar vs. servo apuntando; 3 tarjetas `?` | tarjetas |
| 4 | 3 Cuerpo 1 | Rayos X: la carcasa se vuelve transparente, el motorcito gira rapidísimo | — |
| 5 | 3 Cuerpo 1 | Vista explosionada de los engranajes (el piñón corre, la rueda grande va lenta) | — |
| 6 | 3 Cuerpo 1 | El servo levanta un brik de 1 L del suelo; tarjeta 1 ✓ | `0 → 1000 g` |
| 7 | 4 Bucle 1 | Golpe de zoom al servo, sonrisa troll | — |
| 8 | 5 Cuerpo 2 | Potenciómetro brillando + radio cuyo volumen gira a la vez; tarjeta 2 ✓ | `30° → 150°` |
| 9 | 5 Cuerpo 2 | Pulsos de luz viajando por el cable desde la placa | `0 → 50 /s` |
| 10 | 5 Cuerpo 2 | Osciloscopio: pulso corto → 0°, largo → 180°, medio → 90° | ancho del pulso |
| 11 | 6 Bucle 2 | El personaje se acerca a cámara (zoom) | — |
| 12 | 7 Cuerpo 3 | Brazo fantasma naranja (orden) vs. brazo real; la placa brilla; gira hasta encajar | `150° → 60°` |
| 13 | 7 Cuerpo 3 | Lo empuja otra vez: el fantasma se queda en 160°, aro rojo; tarjeta 3 ✓ | — |
| 14 | 7 Cuerpo 3 | Brazo robot hecho de servos + avión RC colgado con alerones moviéndose | — |
| 15 | 8 CTA | El servo en su sitio, personaje orgulloso + el amigo; 3 ✓ | 3 ✓ |
| 16 | 8 CTA | Móvil en el banco: «Comenta «SERVO»» → enviar → llega el DM | — |
| 17 | 8 CTA | Despedida, cartel «#17» de la serie | — |

## Reparto y dirección emocional
- Narrador único. Borrador: Kokoro `em_alex` 1,06 (`timing_kokoro.json`, `public/ep17_es/voice_kokoro.wav`). Máster: **ElevenLabs Nebu** (`rHTtFjgYAGnQOQw7Alsk`, `eleven_v4`, `--target=57`), pedido por el usuario. Ninguna toma por debajo de 9 dB.
- Arco: `intrigued` gancho → `amazed` vuelta → `playful` promesa → `curious`/`analytical`/`amazed` cuerpo 1 → `excited` bucle 1 → `curious`/`dramatic`/`playful` cuerpo 2 → `amazed` bucle 2 → `analytical`/`chuckles`/`excited` cuerpo 3 → `warm` cierre → `excited` palabra clave → `warm` seguir.
- Personajes: el «maker» (cascos, gafas, polo azul marino) y «tu amigo» (el de ep11–ep15). Ambos de pie sobre el banco: diminutos al lado del servo gigante.

## Guion (pieza entre paréntesis)
1. (1) Empújalo con el dedo… y se resiste.
2. (1) Lo sueltas, y vuelve solo a su sitio exacto.
3. (2) Un motor normal solo gira; este sabe dónde apunta.
4. (3) Dentro, un motor diminuto gira rapidísimo.
5. (3) Los engranajes son la marcha corta de una bici: menos velocidad, más fuerza.
6. (3) Por eso uno de 9 gramos levanta un litro de leche.
7. (4) Pero eso no es lo más listo.
8. (5) Su eje gira un potenciómetro, como el volumen de la radio: así sabe dónde está.
9. (5) La orden llega por el cable: un pulso eléctrico, 50 veces por segundo.
10. (5) Pulso corto, a un lado. Largo, al otro. Medio, al centro.
11. (6) Y aquí viene el truco.
12. (7) El circuito compara dónde le piden estar y dónde está… y gira hasta que encajan.
13. (7) Si lo empujas, la diferencia vuelve… y el motor empuja contra ti.
14. (7) Así se mueven los brazos robot y los aviones de radiocontrol.
15. (8) ¿Te diste cuenta? Servo viene de siervo: obedece su orden, no a ti.
16. (8) Comenta «SERVO» y te mando por privado cómo moverlo con un Arduino.
17. (8) Y síguenos para más.

**Promesa del DM:** `guia/guia_servo.pdf` (2 páginas: cables, pulsos, las 4 piezas, 2 sketches de Arduino). Texto del DM en `upload.md`.

## Verificación de datos

| Afirmación del guion | Verificada como | Fuente |
|---|---|---|
| Un micro servo pesa 9 g | Sí (SG90: 9 g) | [TowerPro SG90 datasheet](http://www.towerpro.com.tw/product/sg90-7/) |
| Uno de 9 g levanta un litro de leche (~1 kg) | Sí, con el brazo corto: par de bloqueo 1,8 kg·cm a 4,8 V → ~1,8 kg a 1 cm del eje (≈ 1,1 kg en el agujero exterior del brazo de ~1,6 cm) | [SG90 datasheet](http://www.ee.ic.ac.uk/pcheung/teaching/DE1_EE/stores/sg90_datasheet.pdf) |
| Dentro: motor pequeño de alta velocidad + tren de engranajes reductor (menos velocidad, más par) | Sí | [Adafruit, How servos work](https://learn.adafruit.com/adafruit-arduino-lesson-14-servo-motors/overview); [SparkFun, Hobby servo tutorial](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| El eje de salida gira un potenciómetro que da la posición | Sí | [SparkFun, Hobby servo tutorial](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| La orden es un pulso, 50 veces por segundo (periodo de 20 ms) | Sí (PWM a 50 Hz) | [SG90 datasheet](http://www.ee.ic.ac.uk/pcheung/teaching/DE1_EE/stores/sg90_datasheet.pdf) |
| Pulso corto → un extremo, largo → el otro, medio → centro (~1 ms / ~2 ms / ~1,5 ms) | Sí | [SG90 datasheet](http://www.ee.ic.ac.uk/pcheung/teaching/DE1_EE/stores/sg90_datasheet.pdf); [SparkFun](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| El circuito compara posición pedida y real y mueve el motor hasta que coinciden; si lo empujas, empuja de vuelta | Sí (lazo cerrado con amplificador de error) | [SparkFun](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| Se usan en brazos robot y aviones de radiocontrol (alerones) | Sí | [SparkFun](https://learn.sparkfun.com/tutorials/hobby-servo-tutorial/all) |
| «Servo» viene de siervo (latín *servus*) | Sí: Joseph Farcot llamó «servo-moteur» (1873) al motor que obedece una orden | [Wikipedia, Servomechanism – History](https://en.wikipedia.org/wiki/Servomechanism#History) |
| (No usado) «inventado hace más de 150 años para el timón de un barco» (de la referencia) | Cierto (Farcot, timones de barcos de vapor, 1860–70), recortado por duración | [Wikipedia](https://en.wikipedia.org/wiki/Servomechanism#History) |
