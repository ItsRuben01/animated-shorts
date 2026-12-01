# Guion de grabación de tu voz (Nebu) · unos 10 minutos

Con estas grabaciones IndexTTS clona tu voz con **una muestra distinta para cada emoción**: cada plano usa la que encaja.
Además, si más adelante queremos **entrenar el modelo con tu voz** (lo que hace ElevenLabs con su clon profesional),
estos 10 minutos son la base. Para entrenarlo bien harían falta unos 20–30 minutos, así que cuando puedas graba más.

## Cómo grabar

- **Habitación pequeña, sin eco.** Un dormitorio con cortinas, o un armario con ropa, va mejor que un salón vacío.
- **Móvil o micro a un palmo de la boca**, siempre a la misma distancia. Sin auriculares Bluetooth.
- **Sin ruido:** apaga el ventilador, la nevera, la tele, las notificaciones…
- **Habla como en tus vídeos**, con tu acento andaluz de siempre. No pongas voz de locutor.
- **Si te equivocas, no pares.** Respira, repite la frase entera y sigue. Los fallos los quito luego.
- Deja **un segundo de silencio** al principio y al final de cada archivo.
- **Un archivo por bloque**, con el nombre exacto que se indica. Valen `.wav`, `.m4a` o `.mp3`.
- **El primer párrafo de cada bloque es el más importante:** es la muestra que usa el modelo (sus primeros 15 segundos). Dilo con muchas ganas y sin errores. Si no te convence, repite el archivo entero.

Al terminar, pon los archivos en la carpeta `.claude/skills/voice-refs/` del proyecto. Esa carpeta no se sube a git.

---

## Bloque 1 · `nebu_ref` — Narrador (tu tono normal de vídeo, enérgico) · ~2 min

¿Sabías que el tornillo que tienes en la mano ha pasado por una máquina que fabrica quinientos por minuto? Hoy te enseño cómo se hace, y te aseguro que no te lo imaginas.

Todo empieza en un rollo enorme de alambre de acero. La máquina lo estira, lo endereza y lo corta en trocitos del mismo tamaño. Cada trocito será un tornillo.

Luego viene la parte bonita: a golpes y en frío, sin calentar nada, le aplastan la punta hasta formar la cabeza. Un golpe, otro golpe, y listo. Así de rápido.

Y ahora, la rosca. Lo hacen rodar entre dos peines de acero que lo aprietan con muchísima fuerza. Una sola pasada, y el tornillo sale terminado.

Esto pasa en fábricas de todo el mundo, día y noche, sin parar. Por eso un tornillo cuesta tan poco, aunque detrás haya tanta ingeniería.

La próxima vez que montes un mueble, acuérdate: cada tornillo de esa bolsa ha vivido una pequeña aventura antes de llegar a tu casa.

---

## Bloque 2 · `nebu_calmado` — Explicando, tranquilo (como si se lo contaras a un amigo en el sofá) · ~1 min 30 s

Vamos a verlo con calma, porque tiene su truco. Cuando cortas una rosca, le quitas material al tornillo. Cuando la aprietas, el material simplemente se mueve de sitio.

Imagínate el acero como si fuera madera, con sus fibras. Si cortas, rompes esas fibras. Si aprietas, las fibras se doblan y siguen la forma de la rosca.

Por eso un tornillo laminado es hasta un treinta por ciento más resistente. No pesa ni un gramo más. Simplemente, está mejor hecho.

Y lo mismo pasa con muchas piezas de un coche, de una bicicleta o de un avión. La forma de fabricar algo cambia lo fuerte que es.

---

## Bloque 3 · `nebu_picaro` — Pícaro, con guasa (habla sonriendo, como quien cuenta un chiste) · ~1 min 30 s

A este tornillo no le cortan la rosca… se la hacen a presión. Ya, ya sé lo que estás pensando. Pero no, esto va de tornillos, eh.

Entra liso… y sale con rosca. Y luego dicen que las máquinas no tienen sentido del humor.

¿Tienes un amigo que lo aprieta todo hasta pasarse de rosca? Pues este vídeo es para él. Etiquétalo, que se va a reír… o no.

Alguien me preguntó: oye, ¿y por qué no la cortan, como toda la vida? Pues porque cortar es de aficionados. Aquí se aprieta. Ja, ja.

Quinientos tornillos por minuto, y la máquina sin quejarse. Aquí nadie se cansa. Bueno, nadie menos el que tiene que contarlos.

---

## Bloque 4 · `nebu_dramatico` — Dramático, tenso (más lento, voz más grave, como el narrador de un documental) · ~1 min 30 s

Durante siglos, nadie supo hacerlo así. Cada rosca se tallaba a mano, una a una. Y bastaba un error para que todo el trabajo se perdiera.

Hoy, la máquina golpea el acero con una fuerza de varias toneladas. En frío. Sin descanso. Si algo falla, la pieza sale disparada.

En un puente, en un avión, en un ascensor… un solo tornillo puede ser la diferencia entre aguantar y venirse abajo.

Por eso cada lote se prueba hasta romperlo. Se estira, se retuerce, se golpea. Y solo si aguanta, sale de la fábrica.

---

## Bloque 5 · `nebu_emocionado` — Emocionado, asombrado (rápido, con energía, como cuando descubres algo increíble) · ~1 min 30 s

¡Mira esto! ¡Quinientos tornillos por minuto! ¡Más de ocho cada segundo! ¡Es que no le da tiempo ni a pestañear!

¡Y el cuarto detalle es lo mejor de todo! ¡Hasta un treinta por ciento más resistente, sin perder ni un solo gramo de acero! ¡Es una locura!

¡Fíjate en cómo gira! ¡Entra un alambre y sale un tornillo perfecto! ¡Sin virutas, sin calor, sin nada!

¡Y lo más increíble es que tienes cientos en tu casa y nunca te habías parado a pensarlo! ¡Ahora ya lo sabes!

---

## Bloque 6 · `nebu_extra` — Variado (para entrenar el modelo; lee con naturalidad, cambiando de emoción como te salga) · ~2 min

Hola, ¿qué tal? Soy Nebu, y en este canal te explico cómo funcionan las cosas que usas todos los días.

Uno, dos, tres, cuatro, cinco, seis, siete, ocho, nueve, diez. Veinte, cincuenta, cien, mil, un millón.

El año mil novecientos ochenta y cinco. A las siete y media de la mañana. Un dos por ciento. Tres coma catorce.

¿De verdad? ¡No me digas! Bueno… pues vale. Hmm, déjame pensarlo. ¡Claro que sí!

Las baterías de litio, los motores eléctricos, los paneles solares, las grúas, los ascensores, los aviones y los barcos.

Ingeniería, química, física, electricidad, mecánica, aerodinámica, termodinámica y electrónica.

La croqueta perfecta lleva bechamel, paciencia y un poquito de cariño. Y si la fríes bien, cruje por fuera y está cremosa por dentro.

Gracias por quedarte hasta el final. Dale a me gusta, síguenos, y nos vemos en el próximo vídeo. ¡Hasta luego!

---

**Total:** unos 10 minutos. Si un bloque te sale más corto, no pasa nada. Lo que importa es que el primer párrafo de cada uno suene natural y limpio.
