# SabiooEsp — "Ese COCHE eléctrico no GASTA batería al FRENAR" (8AhBwInxybA)

Referencia de estudio (no es nuestro canal). 146 s, 720×1280 a 60 fps, 311 K vistas y 12,8 K likes en ~1 día (publicado 2026-12-08).
Copia local solo para estudiar: `ref/sabiooesp/8AhBwInxybA.mp4` (git-ignored). Hojas: `ref/sabiooesp/sheets/` (1 fotograma cada 2 s, 8×3 por hoja; `hook.jpg` = 0–3 s a 4 fps).
**Nunca reutilizar su audio, su voz ni sus fotogramas.**

## Estructura: "construye X desde cero, problema → solución"
Cadena de 7 eslabones. Cada uno sigue la fórmula **"Pero <problema>. Así que <solución>. Ese/Esa es <nombre técnico>."**

| t (s) | Eslabón | Problema | Imagen |
|---|---|---|---|
| 0–8 | Tabla + pila + motorcito | "ya tienes un coche eléctrico" | El coche rojo explota en piezas → queda una tabla con ruedas |
| 8–28 | Batería | la pila no puede contigo → miles de pilas → 400 kg "como un caballo" → en el techo vuelcas | Bloque verde de pilas; balanza 400 kg = caballo; carrito volcando en la curva |
| 28–41 | Plataforma | → pilas aplastadas por el suelo | Placa verde entre las ruedas, flecha amarilla del centro de gravedad |
| 41–58 | Motor + inversor | el imán llega a la bobina y se para → bobinas por turnos ("burro y zanahoria") | Estátor de bobinas de cobre, rotor N/S rojo-azul, caja electrónica encima |
| 58–72 | Reductora | gira demasiado rápido → engranaje pequeño/grande, una sola marcha | Engranajes, pill "pequeño 1 · grande 0,3", gráfica fuerza/velocidad |
| 72–92 | Cargador de a bordo | la corriente del enchufe va y viene | Onda senoidal → diodo → batería llena (panel negro tipo pizarra) |
| 92–126 | **Frenada regenerativa** (el gancho del título) | cada semáforo gasta → "llenar un vaso y tirarlo" | Pastillas en el disco, flecha azul de rueda → imán, HUD batería 59 → 67 % |
| 126–140 | Consejo práctico | batería al 100 % → frena menos, no está roto | Panel "BATERÍA AL 100 %: llena" |
| 140–146 | Cierre en bucle | "Miles de pilas, un imán y unas bobinas. Ahora sí, ya tienes un coche eléctrico." | Vuelve al plano 0 (coche + muñeco + casa): **bucle perfecto** |

## Medidas visuales
- **Fotograma 0:** coche rojo entero + personaje + casa; a los 0,5 s el coche **estalla en piezas** (interrupción de patrón) y queda la tabla.
- **Cortes:** casi ninguno duro (0 cortes con scene > 0,3). Todo es **cámara continua** que se desliza de una pieza a la siguiente dentro del **mismo mundo** (calle → garaje → ciudad). La imagen cambia cada ~1,5–2 s (pieza nueva, zoom, flecha, HUD).
- **Mundo:** low-poly limpio y luminoso, sombras azuladas, sin contorno en el mundo; cutaways (coche cortado por la mitad) para enseñar el interior.
- **Personaje:** mascota estilo Roblox (gorra roja con "S"), poco protagonismo: solo escala y humor.
- **Subtítulos:** 2–5 palabras, negrita blanca con borde negro, **palabra clave en rojo**, ~5 % desde arriba.
- **Gráficos planos:** paneles negros tipo pizarra (onda, diodo, batería), tarjeta crema (balanza 400 kg, vaso que se vacía), HUD "batería 70 %" que sube y baja. Etiquetas pequeñas con punto ("● bobina", "● inversor").
- **Voz:** ~2,8 palabras/s, narrador en 2.ª persona ("le pones", "te subes tú"), presente, frases cortas, analogías caseras (caballo, burro y zanahoria, vaso de agua).
- **Música:** fondo suave; "[música]" solo al final.

## Medidas de los gráficos (fotogramas a 720×1280)
- Suelo crema `#fce0c5`, pared `#fdf0d0`, árboles `#b4d670`, asfalto `#7b7b87`.
- Subtítulos: centro a y ≈ 0,125–0,145, blanco con contorno negro, palabra clave `#ff0608`; la frase se va construyendo palabra a palabra (máx. 2 líneas).
- Tarjeta crema `#fef7e7` (x 0,04–0,96, y 0,59–0,89) con título en mayúsculas monoespaciadas entre dos filetes.
- Panel negro `#100f12`, mismo marco; trazos azul `#3ab4f2`, verde `#42c778`, rojo.
- Pastilla de batería: rectángulo oscuro redondeado (y ≈ 0,8, ancho ≈ 0,5), icono verde, etiqueta pequeña, valor grande y barra verde `#42c778`.
- Implementado en `src/engine/ExplainerHud.tsx` (ep19).

## Qué nos llevamos (en nuestro estilo) y qué no
- **Sí:** la fórmula problema → "así que" → nombre técnico; el estallido del coche en el fotograma 0; el bucle final que vuelve al plano 0; la cámara continua por un solo mundo; el HUD de batería que sube al frenar.
- **No:** su audio, su texto ni sus analogías literales (caballo, burro, vaso). Escribimos las nuestras con la voz Nebu.
- **Conflicto con el playbook:** 146 s contra nuestro máximo de 60 s (regla 1, confianza alta). Ver la propuesta en el chat.
