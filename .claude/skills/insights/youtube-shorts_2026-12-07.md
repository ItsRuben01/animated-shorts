# YouTube Shorts — revisión y plan (2026-12-07)

Skill: `youtube-shorts` (Retention Ladder: Parar → Retener → Ángulo → Puente).
Fuente: **Windsor.ai, YouTube Analytics, últimos 28 días (hasta el 7/12)**, canales «Nebu · ¿Cómo se hace?» (ES) y «Nebu · How Is It Made?» (EN). YouTube Analytics va con 2–3 días de retraso.
**No disponible por API:** «Viewed vs Swiped Away» (vistos / deslizados). Es la métrica n.º 1 de Shorts y solo se ve en **YouTube Studio → el Short → Analytics → Engagement**. Pendiente tuyo: apuntarla para los 3 mejores y los 3 peores de la tabla.

## 1. Diagnóstico

### 1.1 Techo fijo en ES: ~1.150–1.440 vistas, da igual la retención
| Short ES | Vistas | Vistas comprometidas | % medio visto | Subs |
|---|---|---|---|---|
| Condensador | 1.421 | 760 | 54 % | 2 |
| Airbag | 1.386 | 890 | 40 % | 1 |
| Aviones no se sueldan | 1.335 | 694 | **75 %** | 3 |
| Tacoma | 1.323 | 735 | 43 % | 4 |
| Submarinos | 1.295 | 717 | 62 % | 2 |
| Electricidad con agua | 1.285 | 638 | 61 % | 3 |
| Bolas | 1.278 | 791 | 46 % | 1 |
| Chicle | 1.272 | 838 | 44 % | 1 |
| Salchicha | 1.270 | 884 | 46 % | **5** |
| Tornillo | 1.266 | 759 | 38 % | 2 |
| Bollo | 1.262 | 762 | 41 % | 0 |
| Ruedas avión | 1.244 | 741 | 48 % | 0 |
| Pepinillo | 1.215 | 696 | **29 %** | 2 |
| Lata | 1.153 | 519 | 50 % | 1 |

Un Short con el 75 % visto y otro con el 29 % acaban con las mismas vistas. Eso es el **lote de prueba (audiencia semilla) y nada más**: ninguno pasa a la segunda ola. Como el % visto no lo explica, lo que falla casi seguro es **Parar** (la proporción de «vistos» frente a «deslizados»), que solo se ve en Studio.

### 1.2 Las curvas de retención: todos pierden en el mismo tramo
Retención de audiencia (1,00 = todos los que empezaron; > 1 = vuelven a verlo) y, entre paréntesis, el rendimiento frente a Shorts de la misma duración (0 = peor, 1 = mejor):

| Short | 3 % | 10 % | 20 % | 50 % | final |
|---|---|---|---|---|---|
| Aviones (75 %) | 1,45 (0,56) | 1,27 (0,52) | 0,98 (0,51) | 0,70 (0,52) | 0,41 (0,68) |
| Lata (50 %) | 1,19 (0,48) | 1,14 (0,43) | **0,64** (0,47) | 0,40 (0,52) | 0,22 (0,65) |
| Salchicha (46 %) | 1,09 (0,35) | 0,86 (0,32) | **0,57** (0,37) | 0,40 (0,66) | 0,12 (0,53) |
| Pepinillo (29 %) | 1,05 (0,21) | 0,72 (0,17) | **0,44** (0,20) | 0,19 (0,39) | 0,05 (0,55) |

- **El tramo del 5 % al 20 % (segundos ~3–12) es el peor de todos los vídeos frente a la competencia** (0,17–0,53). A partir de la mitad del vídeo estamos **por encima** de la media (0,5–0,72). El cuerpo funciona; la entrada no.
- En Lata la caída va justo del 10 % al 20 %: es la frase puente, la que ya bloquea `check.mjs`. Bien hecho, y estos datos lo confirman.
- **Aviones empieza en 1,48**: la gente vuelve al principio y lo ve otra vez. Es el único con un bucle de verdad, y es el que tiene el 75 % visto. Hay que copiar eso.

### 1.3 Higiene de subida (posibles frenos de distribución)
- **Varios Shorts en el mismo minuto:** 1/12 (3 en ES a las 12:30: tornillo, ruedas, chicle), 19/11 (3), 24/11 (2 en ES + 2 en EN). La regla del playbook («1 al día, ≥ 3 h») vale también para YouTube.
- **Resubida duplicada:** Pepinillo está dos veces en ES (`betW1lcidCk` 28/11, 1.215 vistas; `noeIVkGr_Ac` 3/12, **9 vistas**). Subir otra vez casi lo mismo es lo que el filtro anti-repetición castiga. La copia del 3/12 conviene **ocultarla o borrarla**.
- **Canal EN con historial de gaming:** siguen públicos vídeos de 2018–2021 (Loquendo, Brawl Stars, GT5, «Especial 100 subs»). Confunden al sistema sobre a quién enseñar el canal. Recomendación: **ocultarlos**. Lo decides tú.
- **Vídeo personal público en ES:** «Comunión María de los Ángeles» (4/4/2026) está en el canal de divulgación. Recomendación: **hacerlo privado** (es familiar y no encaja con el canal).
- **EN: muchas vistas pero poca gente se queda.** Chicle EN 1.066 vistas / **107 comprometidas (10 %)**; Bolas EN 230 / 18. En ES ronda el 55–70 %. El público EN desliza mucho más. Tornillo EN (1.440 / 981) es la excepción y el mejor Short de los dos canales.
- Muy recientes (Secador ES 1 vista, Bollo EN 2, Secador EN 2): **todavía sin datos por el retraso**. Míralos en Studio antes de sacar conclusiones.

### 1.4 El playbook está desactualizado en YouTube
Pepinillo, Salchicha y Bollo **sí están subidos** en YouTube ES (ver tabla). Corregido en `playbook.md`.

### 1.5 Conversión
~1,5 suscriptores por cada 1.000 vistas en ES; la mejor es Salchicha (3,9 por cada 1.000). Compartidos en YouTube: prácticamente 0 en todos. Comentarios: 0–1.

## 2. Reglas de YouTube Shorts (se suman a las del playbook)

1. **Parar (0–3 s):** el fotograma 0 ya muestra el objeto *a mitad de algo que sale mal o sorprende*. Titular `HookTitle` de 2–5 palabras que se lea sin sonido. Gancho de ≤ 9 palabras y ≤ 3,0 s (ya bloquea en `check.mjs`).
2. **El primer resultado visual llega antes del segundo 5.** El tramo de los segundos 3–12 es el más flojo: ahí tiene que pasar lo primero *que se ve* (algo se abre, se rompe o cambia un número), no una promesa hablada.
3. **Bucle intencional obligatorio.** La última frase empalma con la primera y el último plano encaja con el fotograma 0 (el patrón de Aviones). **Nada de «y síguenos para más» al final**, porque corta el bucle. El CTA va en el texto y en el comentario fijado.
4. **El CTA de YouTube no puede prometer un DM.** YouTube no tiene mensajes privados ni automatización de comentario → DM. En YouTube: «Comenta PALABRA y te respondo con el enlace» (respuesta manual con el enlace al PDF) o el enlace en el comentario fijado. «Comenta SERVO y te mando por privado» se queda **solo en IG y TikTok**.
5. **Títulos para la búsqueda de Shorts:** el título de YouTube lleva el **nombre del objeto + «cómo funciona» o «por qué»**, aunque el texto de IG o TikTok sea más creativo. El 4 % de las vistas de YouTube ya viene de la búsqueda.
6. **Puente manual a la serie:** una lista de reproducción «¿Cómo se hace?» en cada canal, cada Short dentro, y en cada uno el «vídeo relacionado» apuntando al Short anterior de la serie, porque los motores de Shorts y de vídeo largo ya no se pasan público entre sí.
7. **Ritmo:** 1 Short al día como máximo por canal (5–7 a la semana) y nunca dos a la misma hora. Los Shorts se «aplanan» a los ~28–30 días, así que hay que publicar sin parar, sin amontonar.
8. **Divulgación de IA:** la animación es claramente animada, así que no hace falta. La voz es un clon de **tu propia** voz (Nebu): el riesgo es bajo, pero si en algún Short hay contenido realista que pueda pasar por real, marca «Contenido alterado o sintético».

## 3. ep17 (servo) — empaquetado para YouTube antes de publicar

- **Título YT:** `Cómo funciona un servomotor: empújalo… y te empuja de vuelta 🤖` (lleva la palabra que se busca; IG y TikTok pueden quedarse con «Empuja este motor… y te empuja de vuelta»).
- **1.ª línea de la descripción YT:** `👇 Comenta SERVO y te respondo con la guía gratis para moverlo con Arduino.` (sin «privado»). Fija un comentario con el enlace al PDF.
- **Bucle:** la línea 17 («Y síguenos para más») corta el bucle. Para la versión de YouTube, recomiendo **recortar la cola tras la línea 16** y cerrar en un plano del dedo acercándose al brazo, que empalma con el fotograma 0 (el empujón). Es un recorte, no hace falta volver a renderizar el mundo 3D.
- Lista de reproducción «¿Cómo se hace?» + vídeo relacionado → Short de las Ruedas de avión (el último de vehículos/mecanismos con buen % visto).
- 19:30 hora de España, sin otro Short ese día en el canal ES.

## 4. Guion listo para producir — ep18 «La cremallera»

**Por qué este tema:** la llevas puesta ahora mismo (`proximity: hand`, la regla del 10,5 M de la referencia A). Es un objeto cotidiano, se puede **ver** el mecanismo, y es la primera prueba del **ángulo «dolor»** (H-ángulo) con un arreglo útil, que es lo que más se guarda y se comparte.
**Ángulo único (ganancia de información):** casi todos los explicadores enseñan cómo *cierra*. Este explica **por qué se abre sola por detrás del carro y cómo arreglarlo con unos alicates**.
**Demanda:** ⚠️ **sin comprobar.** NexLev llegó al límite semanal (se renueva el 8/12, 20:04 UTC). Antes de producir, haz la comprobación del paso 4: Shorts ≤ 70 s de «cómo funciona una cremallera / zipper» y el ángulo cercano «arreglar cremallera que se abre», en YT, TikTok e IG.
**Duración objetivo:** 46–50 s · ~150 palabras · 3,1–3,3 palabras/s.

| # | Pieza | VO (Nebu) | En pantalla / texto | Plano |
|---|---|---|---|---|
| 1 | Gancho | Tu cremallera se abre sola por esta pieza. *(8 palabras, ≤ 2,6 s)* | `HookTitle`: **SE ABRE SOLA** · aro rojo en el carro | Fotograma 0: cremallera gigante sobre el banco, cerrada por arriba pero **abriéndose detrás del carro** como una herida. El personaje tira hacia arriba y se sigue abriendo. |
| 2 | Gancho | Sube el carro… y los dientes se despegan detrás. | contador `dientes enganchados 48 → 31` | Plano corto: los dientes saltan uno a uno justo detrás del carro (primer resultado visual antes del segundo 5). |
| 3 | Promesa | Tres cosas deciden si cierra o se abre. | 3 tarjetas `? ? ?` | Vista general: cremallera, carro y alicates sobre el banco. |
| 4 | Cuerpo 1 | Cada diente tiene un bulto arriba y un hueco abajo. | tarjeta 1 → **DIENTE** | Rayos X / corte: un diente gigante gira 360° y se ven bulto y hueco. |
| 5 | Cuerpo 1 | El bulto de uno entra en el hueco del de enfrente, como dos cucharas apiladas. | — | Dos dientes encajan. Inserto de dos cucharas apilándose. |
| 6 | Bucle 1 | Pero solos no encajan nunca. | — | `punchZoom`: el personaje intenta juntar dos dientes a mano y no lo consigue. |
| 7 | Cuerpo 2 | El carro, por dentro, es una Y. | tarjeta 2 → **CARRO** | El carro se vuelve transparente: canal en Y. |
| 8 | Cuerpo 2 | Al subir, mete los dientes en diagonal, uno a uno, y los aprieta. | — | Animación lenta: los dientes entran por los dos brazos de la Y y salen encajados. |
| 9 | Cuerpo 2 | Al bajar, la cuña del centro los separa. | — | `ExplodedAssembly` de la cuña central abriendo los dientes. |
| 10 | Bucle 2 | Y aquí está tu problema. | — | `whipPan` a la boca del carro. |
| 11 | Cuerpo 3 | Con el uso, el carro se abre un poco. | dos líneas: carro nuevo vs. carro abierto | Comparación: la abertura del carro gastado brilla en rojo. |
| 12 | Cuerpo 3 | Ya no aprieta… y los dientes se saltan detrás de él. | contador `48 → 31` otra vez | Se repite el defecto del plano 1, ahora entendido. |
| 13 | Cuerpo 3 | Muchas veces se arregla así: unos alicates, y aprietas el carro por detrás, suave, por los dos lados. | tarjeta 3 → **ALICATES** · aviso «suave: si aprietas de más, se bloquea» | Unos alicates gigantes aprietan los dos lados del carro; el aro pasa de rojo a verde. |
| 14 | Cuerpo 3 | Súbela otra vez… y cierra. | contador `31 → 48` verde | La cremallera se cierra entera. |
| 15 | CTA | ¿Ves? No estaba rota: estaba floja. Guárdalo para el día que te pase. | YT: «Guárdalo 📌» · IG/TikTok: `<CommentCTA>` «Comenta CREMALLERA» | El personaje se sube la chaqueta, orgulloso. |
| 16 | Bucle | Porque si no la aprietas… | — | Último plano = el fotograma 0 (el carro sube y detrás se abre). Empalma con «…tu cremallera se abre sola». |

**Comprobar antes de grabar la voz (sin hacer todavía):**
| Afirmación | Fuente a citar |
|---|---|
| Cada diente tiene un saliente arriba y un hueco abajo que encaja en el de enfrente | Wikipedia «Zipper» (cremallera de dientes metálicos/moldeados) |
| El carro tiene un canal en Y: al subir junta los dientes en diagonal y la cuña los separa al bajar | Wikipedia «Zipper» · Explain That Stuff «Zippers» |
| Si se abre detrás del carro, suele ser el carro abierto o gastado; se puede apretar con alicates (con cuidado) o cambiar el carro | Guía de cuidados de YKK + guías de reparación (p. ej. iFixit) |
| `48 → 31` | Número de dientes del propio modelo 3D (no es un dato real; solo cuenta lo que se ve) |

**Título YT:** `¿Por qué tu cremallera se abre sola? Así se arregla 🔧`
**1.ª línea de la descripción YT:** `📌 Guárdalo para el día que se te abra. ¿Qué objeto de tu casa abrimos en el #19?`
**IG/TikTok:** el mismo gancho + «👇 Comenta CREMALLERA y te mando cómo cambiar el carro sin coser». El PDF está por hacer.
**Experimento (1 variable):** ángulo de gancho **dolor + arreglo** frente a la curiosidad (Aviones y ep17). Medir en Studio los vistos frente a los deslizados y el % visto. En TikTok, la retención a 1 s y a 3 s.

## 5. Publicación y medición
- Publicar con `scheduling-and-queue` → WoopSocial (YouTube admitido; validar antes de publicar; no se puede editar, solo borrar y volver a crear). WoopSocial **no da analíticas**.
- Medir en **YouTube Studio**: vistos frente a deslizados (objetivo de la skill: ~75 % de vistos), % medio visto (objetivo ≥ 70 %, con ≥ 100 % como señal de bucle), vistas comprometidas y suscriptores por cada 1.000 vistas. La **primera hora** decide: anota a los 60 min.

## 6. Pendiente (necesita tu OK o tu mano)
- [ ] Studio: apuntar los vistos frente a los deslizados de Aviones, Condensador, Submarinos (los mejores) y Pepinillo, Tornillo y Lata (los peores).
- [ ] Ocultar o borrar el Pepinillo duplicado `noeIVkGr_Ac`.
- [ ] Hacer privado «Comunión María de los Ángeles» (ES).
- [ ] Ocultar los vídeos antiguos de gaming/Loquendo del canal EN.
- [ ] Crear la lista «¿Cómo se hace?» en los dos canales y meter todos los Shorts.
- [ ] ep17 YT: título con «servomotor», CTA sin «privado» y recorte del final para el bucle.
- [ ] ep18: comprobar la demanda (después del 8/12) → si pasa, producir con el guion de arriba.
