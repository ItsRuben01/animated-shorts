# Playbook de rendimiento (se actualiza en cada Paso 0)

## Última revisión
- Fecha: 2026-11-29 · Rango: 2026-10-31 → 2026-11-29 (límite de 30 días de la prueba de Windsor)
- Vídeos analizados: 12 Reels (Instagram @nebuu3d, **44 seguidores, −1**), 12 TikToks (Nebu3D), 11 Shorts recientes (YouTube NebuES/NebuEN)
- Nuevos desde la revisión anterior: Salchichas (28 nov, 83 s) y la recuperación de Submarinos en YouTube (de 4 a 1.142 vistas)
- Muestra pequeña: las reglas son tendencias, no certezas.

## Diagnóstico general (2026-11-29)
1. **El problema principal son los primeros 10 segundos.** Curvas de TikTok:
   en el segundo 1 ya se ha ido el 20–27 % (brazo 80 %, salchicha 75 %, pepinillo 73 %, batería 58 % siguen viendo);
   en el segundo 3 solo queda el 51–59 % (batería: 25 %);
   en el segundo 10 queda el 24–31 % (batería: 5 %).
   Entre el segundo 3 y el 10 se va la mitad de los que quedaban. Ese tramo es la frase puente obligatoria del Paso 5 ("No te preocupes: hoy te traigo la solución…"), que no da información nueva.
2. **TikTok no tiene techo de alcance: es un problema de retención.** El 96–99 % de las vistas vienen del For You y el 0 % de seguidores. Todos los vídeos se quedan en 640–740 vistas, que es el lote de prueba. Ninguno ha superado la retención mínima para que lo enseñen a más gente.
3. **Hay alcance pero no se convierte en seguidores.** En Instagram, el 99 % de las vistas son de no seguidores (unas 15.000 en 10 días) y los seguidores han bajado de 45 a 44. En YouTube se han ganado ~18 suscriptores con ~9.000 vistas. El vídeo no da ningún motivo para seguir la cuenta: no hay serie ni promesa de un próximo episodio.
4. **YouTube es la mejor plataforma y los dos mejores ganchos no están subidos.** El 92 % de las vistas de YouTube llegan desde el feed de Shorts y el 4 % desde la búsqueda. Pepinillo y Salchichas no están en YouTube.
5. **Los vídeos mueren en 24 h.** Las vistas diarias de Instagram coinciden con el reel publicado ese día, así que no hay cola larga. Cada vídeo tiene una sola oportunidad.

## Reglas activas

1. **Duración 45–55 s, máximo 60 s. Es un bloqueo, no una recomendación.** — confianza **alta**
   TikTok, vistos enteros: 45–56 s → 5–7 % · 60–68 s → 2–4 % · 77–100 s → 0,1–1 %.
   Salchichas (83 s) se publicó saltándose la regla.
   Hay que recortar pasos para entrar en la duración, no hablar más rápido. Si `timing.json` supera 60 s, no se renderiza.

2. **El gancho se resuelve en 1,5 s, y la acción o el objeto están en pantalla desde el fotograma 0.** — confianza **alta**
   En el segundo 1 se pierde ya entre un 20 y un 27 %. La primera frase son 3–5 s de voz sobre un plano que todavía no enseña el choque visual. Nada de fundidos, títulos ni planos de situación al inicio.

3. **Nada de frase puente sin información entre el segundo 3 y el 10.** — confianza **media**
   Se pierde la mitad de la audiencia que queda (pepinillo de 56 % a 24 %, salchicha de 59 % a 27 %). Hay que sustituir "No te preocupes, hoy te traigo la solución…" por el primer dato visual o la primera prueba.

4. **Gancho de objeto cotidiano con doble sentido limpio (comida o proceso de fábrica). Nada de jerga en la primera frase.** — confianza **media** (sube desde baja)
   Los dos porcentajes de saltos más bajos de Instagram son los dos ganchos de doble sentido: Salchichas 21,6 % y Pepinillos 23,7%. También tienen la mejor retención de TikTok en el segundo 3 (59 % y 56 %).
   Pierden: "Un micro-poro puede matar una batería sólida" (IG 56 % de saltos) y "El mayor ERROR de ingeniería de 1940" (IG 40 %).

5. **Bucle abierto con un "4.º paso" que se recuerda a mitad de vídeo.** — confianza **baja**
   Salchichas ("el cuarto paso nadie lo ve") retiene el 12–13 % en el segundo 30–35, frente al 5 % del pepinillo. Es la mejor curva de un vídeo largo. Falta repetirlo para confirmarlo.

6. **Cerrar con "etiqueta a tu amigo que…".** — confianza **baja**
   Pepinillo: 8 compartidos en IG y 10 en TikTok. Salchichas: 1 en IG y 3 en TikTok. Funciona a medias: depende de lo gracioso que sea el tema.

7. **Temas tangibles (vehículos, fábricas, comida, objetos de casa) por delante de materiales o laboratorio.** — confianza **media**
   Las baterías fracasaron en las 3 plataformas (en TikTok, 25 % en el segundo 3).

## Hipótesis en prueba (una variable por episodio)
- H-EN: NebuEN tiene 176 suscriptores (NebuES 28) con casi solo contenido antiguo. ¿Subir los Shorts EN (epN_en) allí rinde más que en NebuES? Ojo: esa base viene del gaming de 2018.
- **H-ep9 (prioritaria):** un vídeo de 45 s, con el gancho visual en el fotograma 0 y sin frase puente. ¿Supera el 65 % en el segundo 3 de TikTok y rompe el techo de ~700 vistas?
- H-serie: un nombre de serie fijo ("¿Cómo se hace? #N") y un cierre "mañana: cómo se hace X". ¿Mejora la conversión a seguidores (ahora ~0 por cada 1.000 vistas)?
- H-YT: subir Pepinillo y Salchichas a YouTube Shorts recortados a ≤60 s. ¿Superan las ~1.400 vistas de los mejores?
- H1 (sigue abierta): ¿un primer fotograma con el objeto en primer plano baja el % de saltos en IG? (Condensador: 49 % en IG, pero el mejor en YouTube.)

## Tabla de rendimiento (últimos 30 días)

| Vídeo | Dur. | IG vistas / saltos | TikTok vistas / retención a 3 s / completado | YT vistas / % visto | Veredicto |
|---|---|---|---|---|---|
| Brazo vs. huevo | 55 s | 1.805 / 25 % | 711 / 51 % / 6,4 % | 545 / 65 % | top IG |
| Aviones no se sueldan | 60 s | 1.627 / 24 % | 703 / — / 4,4 % | 1.333 / 75 % | top YT |
| Electricidad con agua | 45 s | 1.722 / 31 % | 726 / — / 5,2 % | 1.283 / 61 % | top |
| Submarinos | 56 s | 1.707 / 26 % | 729 / — / 7,0 % | 1.142 / 57 % | top (YouTube ya se ha recuperado) |
| Airbag 0,03 s | 69 s | 1.558 / 25 % | 720 / — / 3,0 % | 1.383 / 40 % | medio |
| Condensador | 64 s | **195 / 49 %** | 739 / — / 2,0 % | **1.413** / 54 % | IG: portada/1.er fotograma |
| Tacoma Narrows | 56 s | 275 / 40 % | 713 / — / 6,5 % | 1.319 / 43 % | flojo IG |
| Arduino (ep3) | 77 s | 1.177 / 27 % | 715 / — / 0,4 % | 135 (resubida del 26 nov) / 32 % | medio |
| Cinta transportadora (ep4) | 77 s | 1.215 / 28 % | 711 / — / 0,8 % | — | medio |
| Batería sólida (ep6) | 100 s | **146 / 56 %** | 643 / **25 %** / 0,1 % | 163 / 52 % (ES) · 410 / 25 % (EN) | flojo |
| Pepinillos (ep7) | 84 s | 1.480 / **24 %** | 721 / 56 % / 0,4 % | **no subido** | top gancho, retención floja |
| Salchichas | 83 s | 1.410 / **22 %** | 649 / 59 % / 1,0 % | **no subido** | top gancho, la mejor curva media |

## Ideas pedidas por la audiencia
- 2026-12-02 · YouTube (@JohnFrederickSánchez, Short de las ruedas de avión): "por qué los loros pueden imitar a las personas". Ojo: es biología, no fábrica; habría que buscarle un enfoque de "cómo funciona" (la siringe como "altavoz" del pájaro).

## Acciones pendientes (necesitan tu OK)
- YouTube: subir Pepinillo y Salchichas como Shorts recortados a ≤60 s.
- YouTube: *Un micro-poro puede matar una batería sólida* se subió como vídeo largo. Si se reutiliza, que sea como Short de ≤60 s.
- Instagram: fijar en la app el comentario propio del pepinillo (si no se ha hecho ya) y leer las respuestas para sacar ideas de temas.
- Instagram: nueva portada o primer fotograma para Condensador y Tacoma (skill `thumbnails-hooks`).
