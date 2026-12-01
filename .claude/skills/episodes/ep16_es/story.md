# ep16_es — La historia del turbo (primer documental largo, 16:9)

Primer episodio del formato nuevo: **documental de ingeniería / historia de inventos de 12–20 min**, ES (voz Nebu) + EN (Brian, `episodes/ep16_en`), con el mismo mundo 3D.
Serie nueva: **«Las piezas de tu coche» #1** (EN: *"The Parts in Your Car" #1*). Próximo episodio prometido en el vídeo: **la caja de cambios**.
Guion completo: `episodes/ep16_es/guion.md` (121 bloques). Fuente editable: `episodes/ep16_es/guion_src.py`, que genera `shots.json` + `guion.md` en ES y EN a la vez.

## Performance brief (de insights/playbook.md + YouTube vía Windsor, 2026-12-01)
- **Formato:** largo de 16:9, objetivo 12–14 min (2.077 palabras; con la voz expresiva salen ≈ 2,6–2,8 palabras/s → 12,5–13,5 min). Las reglas de duración del playbook (≤ 60 s) se aplican a los **4 Shorts recortados**, no al largo.
- **Gancho:** el objeto haciendo la acción desde el fotograma 0 (la turbina al rojo girando), frase ≤ 9 palabras y 2.ª frase antes de 2,5 s. Nada de frase puente (reglas 2 y 3, confianza alta y media).
- **Tema:** vehículos / piezas del coche. Es la familia más fuerte del canal en YouTube (aviones 1.332, airbag 1.368, submarinos 1.289 vistas) y del nicho largo en ES (La Máquina Olvidada: motor de arranque 167K, embrague 136K, diferencial 122K).
- **CTA:** «Comenta «TURBO»» dos veces (bloque 38 ≈ 33 % y bloque 118, antes del cierre), más la promesa de serie (próximo: la caja de cambios) y el cierre de largo del skill (me gusta + suscríbete + siguiente vídeo).
- **Experimento (1 variable): H-serie aplicada al largo.** Un nombre de serie fijo y la promesa concreta del siguiente episodio. ¿Sube la conversión a suscriptores por encima de ~3 subs / 1.000 vistas? Hoy los Shorts ganan 1–5 subs con ~1.300 vistas (Salchichas: 5 subs con 1.247 vistas; Tacoma: 4 con 1.315).
- **Por qué:** (1) YouTube da 1,2–1,4K vistas por Short y 0–5 suscriptores, y no hay ningún largo publicado: no se acumulan horas de visualización. (2) En el nicho largo en ES, las piezas de coche multiplican por 10–40 a las historias de marcas del mismo canal (167K frente a 4–11K). (3) El 92 % del tráfico de YouTube llega del feed de Shorts: los 4 cortes son el embudo hacia el largo.
- **Datos no refrescados:** Instagram y TikTok no se han vuelto a descargar (la revisión del 29-11 tiene 2 días). Solo se ha actualizado YouTube (rango del 2-11 al 1-12).

## Validación del tema (2026-12-01, paso 4)
**Largos en ES (Nexlev / búsqueda de YouTube):**
| Vídeo | Canal | Vistas | Duración |
|---|---|---|---|
| EL ORIGEN DEL TURBO ¿Y CÓMO FUNCIONA? — https://www.youtube.com/watch?v=Sg6Q8rrGwPM | Veículos & Histórias | 464K | 17:40 |
| La Historia del Turbo - Cómo los Turbos Moldearon la Historia — https://www.youtube.com/watch?v=7s0Uq0e2LOY | driving 4 answers ES | 185K | 19:10 |
| ¿Cómo funciona un TURBO? — https://www.youtube.com/watch?v=xFmD-R4Wync | Garaje Hermético | 1,04M | 21:26 |
| Turbos: How They Work (doblado) — https://www.youtube.com/watch?v=lrCwmpjR77U | Donut | 7,0M | 7:16 |
| Ángulo adyacente: ANTI-LAG — https://www.youtube.com/watch?v=l3fWANi_SsE | Donut | 4,4M | 6:02 |

**Modelo de formato (títulos y duración):** La Máquina Olvidada (`UCLu_OEIl0WInq4KTeFjIlqg`, 1,37K subs, 6 vídeos). «La Historia Del Motor De Arranque: El Invento Que Acabó Con La Peligrosa Manivela…» (167K, 41 min), embrague (136K), diferencial (122K), radiador (45K). Mercedes-Benz (11K) y Caterpillar (4K) se quedan atrás: **pieza > marca**. No ha hecho el turbo.

**Shorts (≤ 70 s):** la herramienta de búsqueda no devolvió resultados con el filtro de Shorts y `yt-dlp` no está instalado en este PC. **No están medidos.** Ángulo adyacente del coche con Short probado: «Cómo funcionan los ABS» (47 s, 2,3M).
**TikTok / Instagram: no comprobados.** Hay que buscar «turbo» y «turbo lag» en las dos apps y apuntar aquí las vistas del mejor resultado.
**Veredicto:** demanda larga probada (> 100K en historia del turbo en ES, dos vídeos). La demanda corta está sin medir: los 4 Shorts son la prueba.
**Referencia para la miniatura (paso 10):** `Sg6Q8rrGwPM` (464K).

## Puntuación de la idea
- **Proximidad:** `home`. La mayoría de los coches nuevos llevan turbo, y los bloques 107–109 enseñan a comprobarlo en el tuyo por las letras de atrás.
- **Fotograma 0:** primer plano de la turbina al rojo vivo girando, con chispas del escape y un `<Counter>` de `0 → 200.000 rpm` que ya está subiendo.
- **Mecanismo visible:** el chorro de gases (partículas naranjas) hace girar la turbina, el eje arrastra el compresor y entra aire azul al cilindro. Los contadores son: aire/combustible `14,7 : 1`, presión `0 → 1 bar`, Pikes Peak `230 → 356 CV`, barcos `1.750 → 2.500 CV`.
- **Metáfora única (el mundo del vídeo):** **un turbo gigante en un hangar-taller**. La caracola roja (escape) y la azul (aire) se abren en corte. Cada capítulo pasa por una «sala» del hangar: el banco del motor (cap. 2), la ladera de Pikes Peak / la cubierta del barco / el bombardero (cap. 3), el garaje de los 70 y el box de F1 (cap. 4), y la calle de hoy con un utilitario (cap. 5). El último plano enseña el turbo completo, montado en un coche aparcado.
- **Seguimiento visible:** `<ProgressCards total=3>` (Büchi · bombarderos · el fallo), que pasa a ✓ en los bloques 40, 63 y 79.

## Estructura (paso 9 del skill, 5 capítulos)
| Cap. | Contenido | Bloques | Palabras | Duración aprox. |
|---|---|---|---|---|
| 1 | Gancho (fotograma 0: turbina) + promesa de 3 cosas + serie | 1–10 | 131 | 0:00–0:50 |
| 2 | Física desde cero: aire/combustible, compresor, un tercio de la energía por el escape, turbina + compresor, aceite + **CTA 1 «TURBO»** + bucle 1 | 11–39 | 470 | 0:50–3:50 |
| 3 | 1905–1945: Büchi, materiales, el cielo, Pikes Peak 1918, récord 1920, barcos 1926, B-17/P-47 + bucle 2 | 40–64 | 443 | 3:50–6:40 |
| 4 | 1962–1989: Jetfire/Corvair, muerte de Büchi (paga el bucle 1), BMW 2002 Turbo, **el turbo lag** (dato maestro), Porsche, Saab + wastegate, Renault «tetera amarilla», Piquet, la prohibición + bucle 3 | 65–92 | 485 | 6:40–9:50 |
| 5 | Hoy: downsizing, Ford 1.0, retraso escondido (twin, VGT, intercooler, eléctrico), cómo saber si tu coche lleva turbo, cuidarlo, señales de avería + cierre del bucle + **CTA 2** + próximo episodio + despedida | 93–121 | 548 | 9:50–13:20 |

**Bucles abiertos:** (1) bloque 39, «el que la tuvo nunca la vio triunfar en un coche» → se paga en el 66. (2) Bloque 64, «un defecto… lo puedes notar tú mismo» → se paga en 74–79. (3) Bloque 92, «prohibida por demasiado potente… para gastar menos» → se paga en 93–97.
**Reenganches:** cada 60–90 s hay un número que se mueve o un cambio de sala.

## Los 4 Shorts (9:16, ≤ 60 s, cortados del largo)
Cada uno lleva gancho propio de ≤ 9 palabras con la acción en el fotograma 0, un cartel de serie «Las piezas de tu coche» y el CTA «Comenta «TURBO»» (Caso A: el vídeo largo llega por mensaje privado).
| # | Gancho (fotograma 0) | Bloques del largo | Proximidad |
|---|---|---|---|
| S1 | «Esta pieza gira a doscientas mil vueltas por minuto.» (la turbina al rojo) | 1–4 + 26–36 + 38 | home |
| S2 | «En 1918 subieron un motor de avión a una montaña.» (el camión con el motor en la ladera) | 44–53 + 38 | far (historia) |
| S3 | «¿Por qué este BMW llevaba «turbo» escrito al revés?» (el morro con el espejo) | 71–81 + 38 | street |
| S4 | «Mira estas letras: así sabes si tu coche lleva turbo.» (el portón con «TSI») | 107–115 + 118 | hand/home |
S1 y S4 son las más fuertes según el playbook (objeto cotidiano, acción en el fotograma 0). Los cortes exactos se deciden con `timing.json`, para que cada Short dure 45–55 s.

## Casting y dirección de voz
- **Narrador ES:** Nebu (`rHTtFjgYAGnQOQw7Alsk`, ElevenLabs «mis voces», es-andalusian). Borrador gratis: Kokoro `em_alex 1.05`, o IndexTTS en Kaggle con la voz clonada.
- **Narrador EN:** Brian (`nPczCjzI2devNBz1zQrb`). Borrador: Kokoro `am_michael 1.05`.
- **Tono:** narrador de documental **cómplice**, no plano: asombro en las cifras (`amazed`), susurro en los riesgos (`suspense`), risa en las anécdotas (Jetfire, BMW al revés, tetera amarilla: `chuckles` / `laughs`), `dramatic` en la guerra y el retraso, y `warm` en los consejos y el cierre. Hay 18 emociones distintas, nunca 3 iguales seguidas, y el 100 % de los bloques lleva etiqueta.
- **Pronunciación (en `say`):** Büchi → «Biuji»; Pikes Peak → «Páiks Pik»; Liberty → «Líberti»; Jetfire → «Yétfaier»; wastegate → «uéistgueit»; downsizing → «dáunsaising»; EcoBoost → «Ecobúst»; las siglas TSI/TFSI/TCe/TDI se deletrean. En EN, Büchi → «Boo-khee».
- **Pausas:** `gap` 0,18 s por defecto, 0,25 s tras el gancho y 0,4 s antes del capítulo 2.

## Comprobación de datos
| Dato del guion | Bloques | Fuente | Estado |
|---|---|---|---|
| Un turbo de coche gira a más de 200.000 rpm; los gases llegan a casi 1.000 °C | 1, 3, 36 | Garrett Motion, «Turbo tech 101»; BorgWarner, ficha técnica de turbos de gasolina (TIT ≈ 950–1.050 °C) | ✔ (rango típico) |
| Relación estequiométrica 14,7 kg de aire por kg de gasolina | 16 | Heywood, *Internal Combustion Engine Fundamentals* (cap. 3) | ✔ |
| ~1/3 de la energía del combustible se va por el escape | 26 | U.S. DOE, «Where the energy goes: gasoline vehicles» (fueleconomy.gov); Heywood | ✔ (30–35 %) |
| Presión de un turbo de serie: 0,5–1,5 bar extra | 34 | Garrett / BorgWarner, rangos típicos de turismos | ✔ |
| Eje sobre cojinetes de película de aceite | 36 | Garrett, «Turbo tech 103» (journal bearings) | ✔ |
| Patente de Alfred Büchi en 1905 | 40 | https://en.wikipedia.org/wiki/Alfred_B%C3%BCchi | ✔ |
| A 10 km, la densidad del aire es ~1/3 de la del nivel del mar | 45 | Atmósfera estándar ISA: 0,41 frente a 1,225 kg/m³ | ✔ |
| Moss (GE), Pikes Peak 1918, Liberty V12: 230 CV sin turbo → 356 CV con turbo | 47–51 | https://www.geaerospace.com/news/articles/people-product/how-sanford-mosss-turbosupercharger-saved-ges-fledging-aviation-business · https://en.wikipedia.org/wiki/Sanford_Alexander_Moss | ✔ |
| Pikes Peak ≈ 4.300 m (4.302 m) | 48 | USGS | ✔ |
| 1920: Schroeder, récord de altura de 10.093 m (33.113 ft) con turbo de Moss; le falló el oxígeno y perdió el conocimiento | 52–53 | https://www.airandspaceforces.com/article/0491altitude/ · https://thisdayinaviation.com/tag/rudolph-william-schroeder · FAI record 8229 | ✔ récord; ⚠ el fallo de oxígeno lo cuentan menos fuentes |
| 1926: dos barcos de pasajeros alemanes (Preussen, Hansestadt Danzig) con turbo de Büchi; de 1.750 a 2.500 CV (≈ +40 %) | 55–56 | https://en.wikipedia.org/wiki/Alfred_B%C3%BCchi · https://accelleron.com/charge-magazine/100-years-of-industrial-turbocharging | ✔ |
| B-17 y P-47 con turbos de General Electric; el turbo del P-47 iba en el fuselaje trasero, con conductos largos | 59–61 | National Museum of the USAF, fichas del B-17G y el P-47D | ✔ |
| 1962: Oldsmobile Jetfire y Chevrolet Corvair Monza Spyder, primeros turismos de serie con turbo; el Jetfire usaba el «Turbo-Rocket Fluid» (agua + metanol); se vendió los modelos de 1962–1963 | 65, 67–69 | https://en.wikipedia.org/wiki/Oldsmobile_Jetfire | ✔ |
| Büchi murió en 1959 | 66 | https://en.wikipedia.org/wiki/Alfred_B%C3%BCchi | ✔ |
| 1973: BMW 2002 Turbo, primer turbo de serie europeo, coincide con la crisis del petróleo; «turbo» en espejo en el spoiler; 1.672 unidades | 71–74 | https://www.motor1.com/news/695813/bmw-2002-turbo-50-years-history/ · https://www.bmw-m.com/en/topics/magazine-article-pool/bmw-2002-turbo-e20.html | ✔ |
| Porsche 911 Turbo (930) y su apodo «widowmaker» por el retraso | 80–81 | https://en.wikipedia.org/wiki/Porsche_930 | ✔ |
| Saab 99 Turbo (1978), turbo pequeño de baja presión para el día a día, con wastegate | 83–84 | https://en.wikipedia.org/wiki/Saab_99 | ✔ |
| Renault RS01: debut en 1977 (GP de Gran Bretaña), apodo «Yellow Teapot»; primera victoria turbo en el GP de Francia de 1979 | 87–88 | https://en.wikipedia.org/wiki/Renault_RS01 | ✔ |
| Motores de F1 de 1,5 L con más de 1.000 CV en clasificación (BMW M12/13) | 89 | https://en.wikipedia.org/wiki/BMW_M12#M12/13 | ✔ |
| Piquet, campeón de 1983 con Brabham-BMW turbo, el primero con motor turbo | 90 | https://en.wikipedia.org/wiki/1983_Formula_One_World_Championship | ✔ |
| F1 prohíbe los turbos a partir de 1989 | 91 | https://en.wikipedia.org/wiki/Formula_One_engines | ✔ |
| Ford 1.0 EcoBoost (2012): 3 cilindros, bloque del tamaño de un folio A4, 100–125 CV, Motor Internacional del Año varios años | 96–97 | https://en.wikipedia.org/wiki/Ford_EcoBoost_engine (1.0 Fox) | ✔ |
| EE. UU.: 34 % de los vehículos ligeros nuevos llevan turbo (año modelo 2019) | 98 | https://www.energy.gov/eere/vehicles/articles/fotw-1137-june-8-2020-one-third-all-light-duty-vehicles-produced-2019-model | ✔ («más de un tercio») |
| Casi todos los diésel de turismo llevan turbo desde los 90 | 98 | Bosch, *Automotive Handbook* | ✔ |
| Turbo eléctrico derivado del MGU-H de F1 (Mercedes-AMG, 2021–) | 103–105 | https://www.mercedes-amg.com (nota de prensa del turbo eléctrico) | ✔ |
| Apagar en caliente puede carbonizar el aceite del eje; humo azul o silbido como síntomas | 110–115 | Garrett, «Turbo failure causes» | ✔ (consejo general) |
| Levassor (Panhard), sobre su caja de cambios: «C'est brutal, mais ça marche» | 119 | https://en.wikipedia.org/wiki/Panhard#History | ✔ (cita atribuida) |

**Promesa del DM (tiene que existir antes de publicar):** las «5 costumbres que alargan la vida del turbo»: (1) no exigirlo con el aceite frío, (2) dejarlo al ralentí 30–60 s tras un tramo exigente, (3) usar el aceite y el intervalo que pide el fabricante, (4) cambiar el filtro de aire a tiempo, (5) no forzar marchas largas a muy pocas vueltas. El texto completo va en `upload.md` (paso 11).

## Modelos 3D: referencias y medidas (`src/ep16/models.tsx`, todo en código, sin logos)
| Modelo | Referencia real | Medidas usadas | Detalles |
|---|---|---|---|
| Turbo | turbo de turismo de un solo caracol (CHRA refrigerado) | Ruedas Ø 1,16 (escala del hangar) | Caracoles en espiral con sección creciente (0,16 → 0,36), salida tangencial, rueda de compresor con 7 álabes + 7 divisores y barrido hacia atrás, turbina de 11 álabes, abrazaderas en V, entrada de aceite y drenaje, puertos de refrigerante, actuador de la wastegate |
| Motor del banco | 4 en línea | Carrera 0,72 · biela 1,0 | Cigüeñal con contrapesos, bielas y pistones calculados con la cinemática real, segmentos, válvulas, bujías, colector 4 en 1 al rojo, admisión trasera |
| BMW 2002 Turbo (1973) | BMW 2002 | 4,23 × 1,59 × 1,41 m, batalla 2,50 | Pilares finos, faros redondos dobles, parrilla doble, alerón con «turbo» en espejo, franjas genéricas |
| Porsche 911 Turbo (930) | Porsche 930 | 4,29 × 1,78 × 1,31, batalla 2,27 | Fastback, faros «de rana» sobre las aletas |
| Oldsmobile Jetfire (1962) | F-85 Jetfire | 4,6 × 1,8 × 1,32 (escalado) | Techo bicolor, faros cuádruples, depósito de «líquido turbo cohete» |
| Chevrolet Corvair Monza (1962) | Corvair | 4,5 × 1,7 × 1,3 | Morro plano con barra cromada |
| Saab 99 Turbo (1978) | Saab 99 | 4,35 × 1,68 × 1,44 | Parabrisas envolvente, faros rectangulares |
| Compacto actual | compacto genérico | 4,28 × 1,79 × 1,45 | Portón casi vertical con la insignia (TSI…) |
| F1 turbo (1977) | Renault RS01 | 4,5 × 2,1 | Monocasco en cuña, pontones, toma de aire, alerón trasero con placas, ruedas traseras anchas, turbo visible y humo |
| B-17 | Boeing B-17 | 1:2,6 | Morro acristalado, 4 motores radiales con hélices tripala y el turbo bajo cada góndola, torretas |
| P-47 | Republic P-47 | 1:2,2 | Fuselaje «barril», cabina de burbuja, hélice de 4 palas, turbo en la cola y conductos |
| Biplano LUSAC-11 | Packard-Le Père LUSAC-11 | 1:1,9 | Dos alas con montantes, hélice bipala |
| Camión de 1918 + Liberty V12 | prueba de Pikes Peak | — | Chasis de largueros, capó con rejillas, ruedas de radios, V12 con dos bancadas de 6 a 45° |
| Transatlántico de 1926 | trasatlántico alemán de dos chimeneas | 12,6 m (escala) | Casco con proa afilada, 3 cubiertas, ojos de buey, botes salvavidas y mástiles |
