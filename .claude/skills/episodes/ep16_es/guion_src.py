# Generates episodes/ep16_es/shots.json + episodes/ep16_en/shots.json (same block ids) and a guion md for each.
# Block: (chapter, emotion, ES text, ES say|None, EN text, EN say|None, extra dict)
import json, os, re, sys

ROOT = sys.argv[1]

TAGS = {"intrigued": "[mischievously]", "mischievous": "[mischievously]", "curious": "[curious]", "analytical": "[thoughtful]",
        "serious": "[dramatic]", "dramatic": "[dramatic]", "suspense": "[whispers]", "amazed": "[amazed]", "shocked": "[gasps]",
        "excited": "[excited]", "chuckles": "[chuckles]", "laughs": "[laughs]", "playful": "[playfully]", "warm": "[warmly]",
        "proud": "[proudly]", "thoughtful": "[thoughtful]"}

CTA_ES = {"keyword": "TURBO", "reply": "¡Aquí tienes las 5 costumbres del turbo!", "channel": "nebuu3d", "mode": "both"}
CTA_EN = {"keyword": "TURBO", "reply": "Here are the 5 turbo habits!", "channel": "nebuu3d", "mode": "both"}

B = []
def b(ch, emo, es, es_say, en, en_say, **x):
    B.append((ch, emo, es, es_say, en, en_say, x))

# ---------------- Chapter 1 — Hook + promise ----------------
b(1, "amazed", "Esta pieza gira a doscientas mil vueltas por minuto.", None,
  "This part spins two hundred thousand times a minute.", None, piece=1, gap=0.08)
b(1, "mischievous", "Y se mueve con el humo que tu coche tira a la calle.", None,
  "And it runs on the smoke your car throws away.", None, piece=1, gap=0.25)
b(1, "dramatic", "Gases a casi mil grados, que la ponen al rojo vivo. Así.", None,
  "Exhaust gas at almost a thousand degrees, hot enough to make it glow. Like this.", None, piece=2)
b(1, "curious", "Se llama turbo. Y lo más probable es que tu coche ya lleve uno.", None,
  "It's called a turbo. And there's a good chance your car already has one.", None, piece=2)
b(1, "playful", "Pero hace cien años casi nadie se lo creía: usar la basura del motor para hacerlo más fuerte.", None,
  "But a hundred years ago almost nobody believed it: using the engine's own waste to make it stronger.", None, piece=2)
b(1, "thoughtful", "En este vídeo vas a ver tres cosas.", None,
  "In this video you'll see three things.", None, piece=2, progress=0)
b(1, "curious", "Cómo un ingeniero suizo vio energía donde todo el mundo veía humo.", None,
  "How a Swiss engineer saw energy where everyone else saw smoke.", None, piece=2)
b(1, "dramatic", "Por qué, sin esta pieza, los bombarderos de la Segunda Guerra Mundial se habrían ahogado en el cielo.", None,
  "Why, without this part, the bombers of World War Two would have choked in the sky.", None, piece=2)
b(1, "suspense", "Y el fallo que casi lo entierra en los coches… y que sigue ahí, en el tuyo.", None,
  "And the flaw that almost killed it in cars… and that's still there, in yours.", None, piece=2)
b(1, "warm", "Esto es «Las piezas de tu coche», episodio uno. Empezamos.", None,
  "This is \"The Parts in Your Car\", episode one. Let's go.", None, piece=2, gap=0.4)

# ---------------- Chapter 2 — Physics from first principles + CTA 1 ----------------
b(2, "thoughtful", "Para entender un turbo, primero hay que entender qué hace un motor.", None,
  "To understand a turbo, you first need to understand what an engine does.", None, piece=3)
b(2, "analytical", "Un motor de gasolina es, en el fondo, una bomba de aire que quema combustible.", None,
  "A petrol engine is, deep down, an air pump that burns fuel.", None, piece=3)
b(2, "curious", "Cada cilindro aspira aire, le añade un chorrito de gasolina, lo aprieta… y lo enciende.", None,
  "Each cylinder sucks in air, adds a squirt of fuel, squeezes it… and lights it.", None, piece=3)
b(2, "dramatic", "La explosión empuja el pistón. Y ese empujón es lo que mueve tus ruedas.", None,
  "The explosion shoves the piston down. And that shove is what turns your wheels.", None, piece=3)
b(2, "thoughtful", "Ahora fíjate en un detalle: la gasolina sola no arde. Necesita oxígeno.", None,
  "Now notice one detail: fuel on its own doesn't burn. It needs oxygen.", None, piece=3)
b(2, "analytical", "Por cada kilo de gasolina, el motor necesita unos 14,7 kilos de aire.",
  "Por cada kilo de gasolina, el motor necesita unos catorce coma siete kilos de aire.",
  "For every kilo of fuel, the engine needs about 14.7 kilos of air.",
  "For every kilo of fuel, the engine needs about fourteen point seven kilos of air.", piece=3)
b(2, "amazed", "Casi quince kilos de aire por uno de combustible. El aire es casi todo.", None,
  "Almost fifteen kilos of air for one of fuel. Air is nearly everything.", None, piece=3)
b(2, "curious", "Así que, si quieres más potencia, no basta con echar más gasolina. Tienes que meter más aire.", None,
  "So if you want more power, more fuel isn't enough. You have to get more air in.", None, piece=3)
b(2, "playful", "Y ahí está el problema: un cilindro tiene el tamaño que tiene. No le cabe más.", None,
  "And there's the catch: a cylinder is the size it is. Nothing more fits.", None, piece=3)
b(2, "suspense", "A menos que… empujes el aire dentro. A presión.", None,
  "Unless… you push the air in. Under pressure.", None, piece=3)
b(2, "analytical", "Eso es un compresor: un ventilador que mete aire apretado en el motor.", None,
  "That's a compressor: a fan that crams squeezed air into the engine.", None, piece=3)
b(2, "curious", "Con el doble de presión cabe casi el doble de aire. Y con el doble de aire puedes quemar el doble de gasolina.", None,
  "Double the pressure and almost twice the air fits. And with twice the air, you can burn twice the fuel.", None, piece=3)
b(2, "serious", "Pero un compresor no gira solo. Hay que darle energía. ¿De dónde la sacas?", None,
  "But a compressor doesn't spin by itself. It needs energy. Where do you get it?", None, piece=3)
b(2, "chuckles", "La primera solución fue colgarlo del propio motor con una correa. Funciona… pero le roba fuerza al motor que quieres ayudar.", None,
  "The first answer was to drive it off the engine with a belt. It works… but it steals power from the very engine you're trying to help.", None, piece=3)
b(2, "suspense", "Y aquí entra la idea genial. Mira el tubo de escape.", None,
  "And this is where the brilliant idea comes in. Look at the exhaust pipe.", None, piece=3)
b(2, "dramatic", "De toda la energía que lleva la gasolina, alrededor de un tercio se escapa por ahí, en forma de calor y gases a toda velocidad.", None,
  "Of all the energy in the fuel, roughly a third escapes right there, as heat and fast-moving gas.", None, piece=3)
b(2, "amazed", "Un tercio. Tirado a la calle, en cada viaje.", None,
  "A third. Thrown into the street, on every trip.", None, piece=3)
b(2, "curious", "¿Y si ese chorro de gases moviera un molinillo?", None,
  "What if that blast of gas turned a pinwheel?", None, piece=3)
b(2, "analytical", "Eso es exactamente un turbo: dos ruedas con aspas, unidas por el mismo eje.", None,
  "That's exactly what a turbo is: two bladed wheels on the same shaft.", None, piece=3)
b(2, "thoughtful", "Una, la turbina, está en el escape. Los gases calientes la hacen girar.", None,
  "One, the turbine, sits in the exhaust. The hot gas spins it.", None, piece=3)
b(2, "analytical", "La otra, el compresor, está en la entrada de aire. Gira con ella y empuja aire fresco hacia el motor.", None,
  "The other, the compressor, sits in the air intake. It spins with it and pushes fresh air into the engine.", None, piece=3)
b(2, "curious", "Van en dos carcasas con forma de caracol, pegadas la una a la otra: una ardiendo y la otra fresca.", None,
  "They live in two snail-shaped housings bolted back to back: one red hot, the other cool.", None, piece=3)
b(2, "amazed", "Más gases, más giro. Más giro, más aire. Más aire, más potencia. El motor se alimenta de lo que antes tiraba.", None,
  "More gas, more spin. More spin, more air. More air, more power. The engine feeds on what it used to throw away.", None, piece=3)
b(2, "analytical", "Un turbo normal sopla entre medio bar y un bar y medio de presión extra.", None,
  "A typical turbo blows between half a bar and one and a half bar of extra pressure.", None, piece=3)
b(2, "amazed", "Un bar extra es como si el motor respirara con otra atmósfera entera encima. El doble de aire en el mismo hueco.", None,
  "One extra bar is like the engine breathing with a whole second atmosphere on top. Twice the air in the same space.", None, piece=3)
b(2, "thoughtful", "Y como ese eje pasa de doscientas mil vueltas por minuto, no va sobre rodamientos normales: flota sobre una película de aceite más fina que un pelo.", None,
  "And because that shaft spins past two hundred thousand rpm, it doesn't ride on normal bearings: it floats on a film of oil thinner than a hair.",
  "And because that shaft spins past two hundred thousand r p m, it doesn't ride on normal bearings: it floats on a film of oil thinner than a hair.", piece=3)
b(2, "playful", "Por cierto: hay cinco costumbres al volante que deciden si un turbo dura toda la vida del coche… o se rompe mucho antes.", None,
  "By the way: there are five driving habits that decide whether a turbo lasts the life of the car… or dies long before.", None, piece=8)
b(2, "excited", "Comenta «TURBO» y te mando por privado las cinco, explicadas.", None,
  "Comment «TURBO» and I'll DM you all five, explained.", None, piece=8, cta=True)
b(2, "amazed", "Pero esta idea tan sencilla tardó veinte años en funcionar. Y el que la tuvo nunca la vio triunfar en un coche.", None,
  "But this simple idea took twenty years to work. And the man who had it never saw it win in a car.", None, piece=4, loop=1)

# ---------------- Chapter 3 — History 1905–1945 ----------------
b(3, "thoughtful", "Suiza, 1905. Un ingeniero llamado Alfred Büchi patenta un motor que se sopla aire a sí mismo con sus propios gases.",
  "Suiza, mil novecientos cinco. Un ingeniero llamado Alfred Biuji patenta un motor que se sopla aire a sí mismo con sus propios gases.",
  "Switzerland, 1905. An engineer called Alfred Büchi patents an engine that blows air into itself using its own exhaust.",
  "Switzerland, nineteen oh five. An engineer called Alfred Boo-khee patents an engine that blows air into itself using its own exhaust.", piece=5, progress=1)
b(3, "curious", "Sobre el papel era perfecto. En la práctica, los materiales de la época no aguantaban.", None,
  "On paper it was perfect. In practice, the materials of the time couldn't take it.", None, piece=5)
b(3, "dramatic", "Una rueda girando a miles de vueltas, metida en gases a cientos de grados… y el acero de entonces se deformaba.", None,
  "A wheel spinning thousands of times a minute, inside gas at hundreds of degrees… and the steel of the day simply warped.", None, piece=5)
b(3, "serious", "Durante años, sus prototipos fueron eso: prototipos. Y mucha gente le decía que soplar un motor con su propio humo era absurdo.", None,
  "For years, his prototypes stayed exactly that: prototypes. And plenty of people told him blowing an engine with its own smoke was absurd.", None, piece=5)
b(3, "curious", "Mientras tanto, al otro lado del Atlántico, alguien tenía un problema distinto: el cielo.", None,
  "Meanwhile, across the Atlantic, someone had a different problem: the sky.", None, piece=5)
b(3, "analytical", "Cuanto más subes, menos aire hay. A diez kilómetros de altura, el aire pesa solo un tercio que a nivel del mar.", None,
  "The higher you go, the less air there is. Ten kilometres up, the air weighs only a third of what it does at sea level.", None, piece=5)
b(3, "dramatic", "Y un motor que respira un tercio del aire… da más o menos un tercio de su fuerza. Los aviones se ahogaban.", None,
  "And an engine breathing a third of the air… makes roughly a third of its power. Planes were suffocating.", None, piece=5)
b(3, "curious", "En 1918, un ingeniero de General Electric, Sanford Moss, decide probar la idea de Büchi en el sitio más bestia que encuentra.",
  "En mil novecientos dieciocho, un ingeniero de General Electric, Sanford Moss, decide probar la idea de Biuji en el sitio más bestia que encuentra.",
  "In 1918, a General Electric engineer called Sanford Moss decides to test Büchi's idea in the most brutal place he can find.",
  "In nineteen eighteen, a General Electric engineer called Sanford Moss decides to test Boo-khee's idea in the most brutal place he can find.", piece=5)
b(3, "amazed", "La cima del Pikes Peak, en Colorado. A 4.300 metros.",
  "La cima del Páiks Pik, en Colorado. A cuatro mil trescientos metros.",
  "The summit of Pikes Peak, in Colorado. Fourteen thousand feet up.", None, piece=5)
b(3, "dramatic", "Sube allí un motor de avión Liberty, de doce cilindros. Sin turbo, en la cima, da 230 caballos.",
  "Sube allí un motor de avión Líberti, de doce cilindros. Sin turbo, en la cima, da doscientos treinta caballos.",
  "He hauls up a twelve-cylinder Liberty aircraft engine. Without a turbo, at the top, it makes 230 horsepower.",
  "He hauls up a twelve-cylinder Liberty aircraft engine. Without a turbo, at the top, it makes two hundred and thirty horsepower.", piece=5)
b(3, "excited", "Le ponen el turbo… y sube a 356.", "Le ponen el turbo… y sube a trescientos cincuenta y seis.",
  "They bolt on the turbo… and it jumps to 356.", "They bolt on the turbo… and it jumps to three hundred and fifty-six.", piece=5)
b(3, "amazed", "Más de un cincuenta por ciento más, en el mismo motor, solo con aire empujado.", None,
  "Over fifty percent more, from the same engine, just by pushing air in.", None, piece=5)
b(3, "dramatic", "Dos años después, en 1920, un piloto del ejército sube con ese turbo por encima de los diez mil metros y bate el récord mundial de altura.",
  "Dos años después, en mil novecientos veinte, un piloto del ejército sube con ese turbo por encima de los diez mil metros y bate el récord mundial de altura.",
  "Two years later, in 1920, an army pilot climbs past thirty-three thousand feet with that turbo and sets the world altitude record.",
  "Two years later, in nineteen twenty, an army pilot climbs past thirty-three thousand feet with that turbo and sets the world altitude record.", piece=5)
b(3, "suspense", "A esa altura, a cincuenta bajo cero, le falló el oxígeno y perdió el conocimiento. Logró aterrizar de milagro.",
  "A esa altura, a cincuenta bajo cero, le falló el oxígeno y perdió el conocimiento. Logró aterrizar de milagro.",
  "Up there, at fifty below, his oxygen failed and he blacked out. He somehow managed to land.", None, piece=5)
b(3, "thoughtful", "Pero el primer gran triunfo del turbo no llegó en el aire, sino en el agua.", None,
  "But the turbo's first big win didn't come in the air. It came on the water.", None, piece=5)
b(3, "curious", "En 1926, dos barcos de pasajeros alemanes zarpan con motores diésel y el turbo de Büchi.",
  "En mil novecientos veintiséis, dos barcos de pasajeros alemanes zarpan con motores diésel y el turbo de Biuji.",
  "In 1926, two German passenger ships set sail with diesel engines and Büchi's turbo.",
  "In nineteen twenty-six, two German passenger ships set sail with diesel engines and Boo-khee's turbo.", piece=5)
b(3, "amazed", "Su potencia sube alrededor de un cuarenta por ciento, sin agrandar el motor ni un centímetro.", None,
  "Their power goes up by about forty percent, without making the engine a single inch bigger.", None, piece=5)
b(3, "analytical", "Desde entonces, los grandes barcos del mundo navegan con turbo. Hoy siguen haciéndolo.", None,
  "Ever since, the world's big ships have sailed on turbos. They still do today.", None, piece=5)
b(3, "suspense", "Y entonces llega la guerra.", None, "And then the war comes.", None, piece=5)
b(3, "dramatic", "En los años cuarenta, bombarderos como el B-17 y cazas como el P-47 llevan turbos de General Electric.",
  "En los años cuarenta, bombarderos como el be diecisiete y cazas como el pe cuarenta y siete llevan turbos de General Electric.",
  "In the nineteen-forties, bombers like the B-17 and fighters like the P-47 carry General Electric turbos.",
  "In the nineteen-forties, bombers like the B seventeen and fighters like the P forty-seven carry General Electric turbos.", piece=5)
b(3, "analytical", "Gracias a ellos pueden volar por encima de los diez mil metros, donde otros motores ya no tiran.", None,
  "Thanks to them, they can fly above thirty thousand feet, where other engines run out of breath.", None, piece=5)
b(3, "curious", "El P-47, por ejemplo, llevaba el turbo en la cola, detrás del piloto. Los conductos de aire recorrían medio avión.",
  "El pe cuarenta y siete, por ejemplo, llevaba el turbo en la cola, detrás del piloto. Los conductos de aire recorrían medio avión.",
  "The P-47, for example, carried its turbo in the tail, behind the pilot. The air ducts ran through half the plane.",
  "The P forty-seven, for example, carried its turbo in the tail, behind the pilot. The air ducts ran through half the plane.", piece=5)
b(3, "thoughtful", "Para fabricar tantos, hubo que inventar aleaciones capaces de aguantar el calor. Esa misma familia de metales acabaría llegando a tu coche.", None,
  "To build that many, engineers had to invent alloys that could survive the heat. That same family of metals would end up in your car.", None, piece=5)
b(3, "proud", "El turbo salió de la guerra probado, perfeccionado… y listo para la calle.", None,
  "The turbo came out of the war proven, perfected… and ready for the street.", None, piece=5, progress=2)
b(3, "amazed", "O eso creían. Porque cuando llegó a los coches, tenía un defecto que casi lo mata. Y lo puedes notar tú mismo al pisar el acelerador.", None,
  "Or so they thought. Because when it reached cars, it had a flaw that nearly killed it. And you can feel it yourself when you floor the pedal.", None, piece=6, loop=2)

# ---------------- Chapter 4 — 1962–1988: the street, the lag, F1 ----------------
b(4, "curious", "1962, Estados Unidos. Salen los dos primeros coches de serie con turbo: el Oldsmobile Jetfire y el Chevrolet Corvair.",
  "Mil novecientos sesenta y dos, Estados Unidos. Salen los dos primeros coches de serie con turbo: el Óldsmobil Yétfaier y el Chévrolet Córvair.",
  "1962, America. The first two production cars with a turbo hit the road: the Oldsmobile Jetfire and the Chevrolet Corvair.",
  "Nineteen sixty-two, America. The first two production cars with a turbo hit the road: the Oldsmobile Jetfire and the Chevrolet Corvair.", piece=7)
b(4, "serious", "Büchi no llegó a verlo. Había muerto tres años antes, en 1959. Vio su turbo en barcos, trenes y aviones… pero nunca en un coche de calle.",
  "Biuji no llegó a verlo. Había muerto tres años antes, en mil novecientos cincuenta y nueve. Vio su turbo en barcos, trenes y aviones… pero nunca en un coche de calle.",
  "Büchi never got to see it. He'd died three years earlier, in 1959. He saw his turbo in ships, trains and planes… but never in a road car.",
  "Boo-khee never got to see it. He'd died three years earlier, in nineteen fifty-nine. He saw his turbo in ships, trains and planes… but never in a road car.", piece=7)
b(4, "chuckles", "El Jetfire tenía un truco raro: un depósito extra con una mezcla de agua y alcohol para que el motor no se destrozara.",
  "El Yétfaier tenía un truco raro: un depósito extra con una mezcla de agua y alcohol para que el motor no se destrozara.",
  "The Jetfire had a strange trick: an extra tank of water and alcohol to stop the engine tearing itself apart.", None, piece=7)
b(4, "mischievous", "Lo llamaban, literalmente, «líquido turbo cohete». Si se acababa, adiós a la potencia extra.", None,
  "They literally called it \"Turbo-Rocket Fluid\". Run out, and the extra power was gone.", None, piece=7)
b(4, "thoughtful", "Duró dos temporadas. El público no se fiaba, y los mecánicos tampoco.", None,
  "It lasted two model years. Buyers didn't trust it, and neither did mechanics.", None, piece=7)
b(4, "curious", "El turbo necesitaba otro empujón. Y llegó en el peor momento posible.", None,
  "The turbo needed another push. And it came at the worst possible moment.", None, piece=7)
b(4, "dramatic", "1973. BMW presenta el 2002 Turbo, el primer turbo de serie de Europa…",
  "Mil novecientos setenta y tres. BMW presenta el dos mil dos Turbo, el primer turbo de serie de Europa…",
  "1973. BMW unveils the 2002 Turbo, Europe's first production turbo car…",
  "Nineteen seventy-three. BMW unveils the twenty oh two Turbo, Europe's first production turbo car…", piece=7)
b(4, "serious", "…justo cuando estalla la crisis del petróleo. La gasolina se dispara, y nadie quiere un coche que presume de correr.", None,
  "…right as the oil crisis explodes. Fuel prices go through the roof, and nobody wants a car that brags about speed.", None, piece=7)
b(4, "chuckles", "Encima llevaba la palabra «turbo» escrita al revés en el morro, para que el de delante la leyera bien por el retrovisor.", None,
  "On top of that, it had the word \"turbo\" written backwards on the front, so the driver ahead could read it in the mirror.", None, piece=7)
b(4, "laughs", "A más de uno aquello le pareció una provocación. Se fabricaron solo unas 1.672 unidades.",
  "A más de uno aquello le pareció una provocación. Se fabricaron solo unas mil seiscientas setenta y dos unidades.",
  "Plenty of people took that as a provocation. Only about 1,672 were ever built.",
  "Plenty of people took that as a provocation. Only about one thousand six hundred and seventy-two were ever built.", piece=7)
b(4, "suspense", "Y luego está el defecto. Ese que te prometí.", None,
  "And then there's the flaw. The one I promised you.", None, piece=7)
b(4, "analytical", "Recuerda cómo funciona: la turbina gira con los gases. Si vas despacio, hay pocos gases… y la turbina casi no gira.", None,
  "Remember how it works: the turbine spins on exhaust gas. Drive slowly, there's little gas… and the turbine barely turns.", None, piece=7)
b(4, "curious", "Pisas el acelerador a fondo y… no pasa nada. Uno, dos segundos.", None,
  "You floor the throttle and… nothing happens. One second. Two.", None, piece=7)
b(4, "shocked", "Y de repente la turbina coge vueltas, entra todo el aire de golpe… y el coche sale disparado.", None,
  "Then suddenly the turbine spools up, all the air rushes in at once… and the car launches.", None, piece=7)
b(4, "thoughtful", "Ese retraso tiene nombre: el «turbo lag». El retraso del turbo.", None,
  "That delay has a name: turbo lag.", None, piece=7, progress=3)
b(4, "dramatic", "En el Porsche 911 Turbo de los setenta era tan brusco que, en mitad de una curva, podía mandarte fuera de la carretera.",
  "En el Porsche novecientos once Turbo de los setenta era tan brusco que, en mitad de una curva, podía mandarte fuera de la carretera.",
  "In the seventies Porsche 911 Turbo it was so violent that, halfway through a corner, it could throw you off the road.",
  "In the seventies Porsche nine-eleven Turbo it was so violent that, halfway through a corner, it could throw you off the road.", piece=7)
b(4, "serious", "Por eso le acabó cayendo un apodo poco tranquilizador: el «hacedor de viudas».", None,
  "Which is how it earned a not-so-reassuring nickname: the \"widowmaker\".", None, piece=7)
b(4, "thoughtful", "La solución no fue quitar el turbo. Fue domarlo.", None,
  "The fix wasn't to remove the turbo. It was to tame it.", None, piece=7)
b(4, "analytical", "En 1978, Saab saca el 99 Turbo con otra idea: un turbo pequeño, que sopla menos pero desde abajo, para el día a día.",
  "En mil novecientos setenta y ocho, Saab saca el noventa y nueve Turbo con otra idea: un turbo pequeño, que sopla menos pero desde abajo, para el día a día.",
  "In 1978, Saab launches the 99 Turbo with a different idea: a small turbo that blows less, but from low revs, for everyday driving.",
  "In nineteen seventy-eight, Saab launches the ninety-nine Turbo with a different idea: a small turbo that blows less, but from low revs, for everyday driving.", piece=7)
b(4, "analytical", "Y con una válvula de descarga, la «wastegate», que deja escapar los gases sobrantes para que la presión nunca se pase.",
  "Y con una válvula de descarga, la «uéistgueit», que deja escapar los gases sobrantes para que la presión nunca se pase.",
  "Plus a bypass valve, the wastegate, that dumps extra exhaust so the pressure never goes too high.", None, piece=7)
b(4, "warm", "Por primera vez, un turbo no era solo para locos de la velocidad. Era para ir a trabajar.", None,
  "For the first time, a turbo wasn't just for speed freaks. It was for driving to work.", None, piece=7)
b(4, "excited", "Mientras tanto, en la Fórmula 1, Renault se atreve con algo que todos tomaban por una tontería.", None,
  "Meanwhile, in Formula One, Renault tries something everyone thought was a joke.", None, piece=7)
b(4, "chuckles", "En 1977 estrena un coche turbo que se rompía tanto y echaba tanto humo que lo bautizaron «la tetera amarilla».",
  "En mil novecientos setenta y siete estrena un coche turbo que se rompía tanto y echaba tanto humo que lo bautizaron «la tetera amarilla».",
  "In 1977 it debuts a turbo car that broke down so often, and smoked so much, that people nicknamed it \"the Yellow Teapot\".",
  "In nineteen seventy-seven it debuts a turbo car that broke down so often, and smoked so much, that people nicknamed it \"the Yellow Teapot\".", piece=7)
b(4, "proud", "Dos años después, en 1979, esa tetera gana su primera carrera, en Francia.",
  "Dos años después, en mil novecientos setenta y nueve, esa tetera gana su primera carrera, en Francia.",
  "Two years later, in 1979, that teapot wins its first race, in France.",
  "Two years later, in nineteen seventy-nine, that teapot wins its first race, in France.", piece=7)
b(4, "amazed", "Y en pocos años, toda la parrilla es turbo. Motores de solo 1,5 litros que en clasificación pasaban de mil caballos.",
  "Y en pocos años, toda la parrilla es turbo. Motores de solo uno coma cinco litros que en clasificación pasaban de mil caballos.",
  "Within a few years, the whole grid is turbo. Engines of just 1.5 litres making over a thousand horsepower in qualifying.",
  "Within a few years, the whole grid is turbo. Engines of just one point five litres making over a thousand horsepower in qualifying.", piece=7)
b(4, "proud", "En 1983, Nelson Piquet se convierte en el primer campeón del mundo con motor turbo, con un BMW de cuatro cilindros.",
  "En mil novecientos ochenta y tres, Nélson Piquét se convierte en el primer campeón del mundo con motor turbo, con un BMW de cuatro cilindros.",
  "In 1983, Nelson Piquet becomes the first world champion with a turbo engine, a four-cylinder BMW.",
  "In nineteen eighty-three, Nelson Piquet becomes the first world champion with a turbo engine, a four-cylinder BMW.", piece=7)
b(4, "dramatic", "Eran tan bestias que la Fórmula 1 los prohibió a partir de 1989.",
  "Eran tan bestias que la Fórmula 1 los prohibió a partir de mil novecientos ochenta y nueve.",
  "They were so wild that Formula One banned them from 1989.",
  "They were so wild that Formula One banned them from nineteen eighty-nine.", piece=7)
b(4, "amazed", "Pero lo más curioso es que esa pieza, prohibida por demasiado potente, hoy se usa justo para lo contrario: para gastar menos.", None,
  "But here's the strangest part: that very part, banned for being too powerful, is now used for the exact opposite: to burn less fuel.", None, piece=6, loop=3)

# ---------------- Chapter 5 — Today, practical payoff, future, CTA 2, next episode ----------------
b(5, "thoughtful", "Piénsalo así: si el turbo te da la potencia de un motor grande… puedes montar un motor pequeño.", None,
  "Think about it: if a turbo gives you the power of a big engine… you can fit a small one.", None, piece=7)
b(5, "analytical", "Menos cilindros, menos peso, menos rozamiento. Y cuando vas tranquilo por ciudad, gastas como un motor pequeño.", None,
  "Fewer cylinders, less weight, less friction. And when you're cruising around town, you burn fuel like a small engine.", None, piece=7)
b(5, "curious", "Se llama «downsizing», reducir el motor. Y lo cambió todo hace unos quince años.",
  "Se llama «dáunsaising», reducir el motor. Y lo cambió todo hace unos quince años.",
  "It's called downsizing. And it changed everything about fifteen years ago.", None, piece=7)
b(5, "amazed", "En 2012, Ford presenta un motor de tres cilindros y un solo litro. Su bloque cabe encima de un folio.",
  "En dos mil doce, Ford presenta un motor de tres cilindros y un solo litro. Su bloque cabe encima de un folio.",
  "In 2012, Ford launches a three-cylinder engine of just one litre. Its block fits on a sheet of printer paper.",
  "In twenty twelve, Ford launches a three-cylinder engine of just one litre. Its block fits on a sheet of printer paper.", piece=7)
b(5, "excited", "Con turbo saca más de cien caballos, y gana el premio a mejor motor del año varios años seguidos.", None,
  "With a turbo it makes over a hundred horsepower, and wins Engine of the Year several years running.", None, piece=7)
b(5, "thoughtful", "Hoy, en Estados Unidos, más de un tercio de los coches nuevos llevan turbo. Y en los diésel, prácticamente todos desde los años noventa.", None,
  "Today, more than a third of new cars in America have a turbo. And in diesels, practically all of them since the nineties.", None, piece=7)
b(5, "curious", "¿Y el famoso retraso? Sigue ahí… pero lo han escondido muy bien.", None,
  "And the famous lag? It's still there… but it's been hidden very well.", None, piece=7)
b(5, "analytical", "Turbos más pequeños y ligeros, que cogen vueltas antes. Turbos dobles: uno pequeño para abajo y otro grande para arriba.", None,
  "Smaller, lighter turbos that spool up sooner. Twin turbos: a small one for low revs, a big one for the top end.", None, piece=7)
b(5, "analytical", "Turbos de geometría variable, con aletas que se mueven y cambian cómo entran los gases, según vayas despacio o a fondo.", None,
  "Variable-geometry turbos, with moving vanes that change how the gas hits the turbine, whether you're crawling or flat out.", None, piece=7)
b(5, "thoughtful", "Y el intercooler: un radiador para el aire. Al comprimirlo se calienta, y el aire caliente ocupa más. Enfriarlo mete todavía más.", None,
  "And the intercooler: a radiator for air. Squeezing air heats it, and hot air takes up more room. Cooling it packs in even more.", None, piece=7)
b(5, "amazed", "Lo último viene, otra vez, de la Fórmula 1: el turbo eléctrico.", None,
  "The latest trick comes, once again, from Formula One: the electric turbo.", None, piece=7)
b(5, "curious", "Un pequeño motor eléctrico en el propio eje hace girar el compresor antes de que lleguen los gases. Adiós al retraso.", None,
  "A small electric motor on the shaft itself spins the compressor before the gas even arrives. Goodbye, lag.", None, piece=7)
b(5, "thoughtful", "Y puede funcionar al revés: cuando sobran gases, la turbina mueve un generador y recarga la batería.", None,
  "And it can work in reverse: when there's spare exhaust, the turbine drives a generator and charges the battery.", None, piece=7)
b(5, "dramatic", "Lo que empezó en barcos y bombarderos está ahora en un utilitario aparcado en tu calle.", None,
  "What started in ships and bombers now sits in a hatchback parked on your street.", None, piece=7)
b(5, "curious", "¿Y cómo sabes si el tuyo lleva turbo? Mira las letras de la parte de atrás.", None,
  "So how do you know if yours has one? Check the badge on the back.", None, piece=7)
b(5, "analytical", "TSI y TFSI en Volkswagen y Audi, EcoBoost en Ford, TCe en Renault: todos son gasolina con turbo.",
  "Te ese i y te efe ese i en Volkswagen y Audi, Ecobúst en Ford, te ce e en Renault: todos son gasolina con turbo.",
  "TSI and TFSI on a Volkswagen or Audi, EcoBoost on a Ford, TCe on a Renault: all turbocharged petrol engines.",
  "T S I and T F S I on a Volkswagen or Audi, EcoBoost on a Ford, T C e on a Renault: all turbocharged petrol engines.", piece=7)
b(5, "chuckles", "Y si es un diésel moderno, TDI, HDi, dCi… no te molestes en mirar: lleva turbo seguro.",
  "Y si es un diésel moderno, te de i, hache de i, de ce i… no te molestes en mirar: lleva turbo seguro.",
  "And if it's a modern diesel, TDI, HDi, dCi… don't even bother checking: it definitely has one.",
  "And if it's a modern diesel, T D I, H D i, d C i… don't even bother checking: it definitely has one.", piece=7)
b(5, "warm", "Y si tienes uno, hay algo que deberías saber.", None,
  "And if you own one, there's something you should know.", None, piece=7)
b(5, "analytical", "El turbo vive pegado al escape, a cientos de grados, y lo lubrica el mismo aceite del motor.", None,
  "The turbo lives right on the exhaust, at hundreds of degrees, and it's lubricated by the engine's own oil.", None, piece=7)
b(5, "serious", "Si lo has exprimido y apagas el motor en seco, ese aceite se queda quieto sobre un eje ardiendo… y se puede quemar.", None,
  "If you've worked it hard and switch off straight away, that oil sits still on a scorching shaft… and it can cook.", None, piece=7)
b(5, "warm", "Por eso, después de un tramo exigente, merece la pena dejarlo un rato al ralentí antes de apagar. Tu turbo te lo agradecerá.", None,
  "So after a hard drive, it's worth letting it idle for a moment before you switch off. Your turbo will thank you.", None, piece=7)
b(5, "suspense", "Y dos señales para no ignorar nunca: un silbido como de sirena al acelerar… o humo azulado por el escape.", None,
  "And two warning signs you should never ignore: a siren-like whistle when you accelerate… or bluish smoke from the exhaust.", None, piece=7)
b(5, "serious", "Las dos pueden significar que el eje se está desgastando o que el turbo está quemando aceite. Mejor revisarlo pronto que cambiarlo entero.", None,
  "Both can mean the shaft is wearing out or the turbo is burning oil. Better to check it early than to replace the whole thing.", None, piece=8)
b(5, "curious", "¿Te diste cuenta? Esa pieza que gira a doscientas mil vueltas no gasta nada extra: vive de lo que el motor ya tiraba.", None,
  "Did you notice? That part spinning two hundred thousand times a minute costs nothing extra: it lives on what the engine was already throwing away.", None, piece=8)
b(5, "thoughtful", "El humo que Büchi miró hace más de un siglo… sigue moviendo tu coche hoy.",
  "El humo que Biuji miró hace más de un siglo… sigue moviendo tu coche hoy.",
  "The smoke Büchi stared at over a century ago… is still moving your car today.",
  "The smoke Boo-khee stared at over a century ago… is still moving your car today.", piece=8)
b(5, "excited", "Comenta «TURBO» y te mando por privado las cinco costumbres que alargan la vida de tu turbo.", None,
  "Comment «TURBO» and I'll DM you the five habits that keep your turbo alive.", None, piece=8, cta=True)
b(5, "curious", "Y en el próximo episodio de «Las piezas de tu coche»: la caja de cambios. La pieza que su inventor describió como «brutal, pero funciona».", None,
  "And in the next episode of \"The Parts in Your Car\": the gearbox. The part its inventor described as \"brutal, but it works\".", None, piece=8)
b(5, "mischievous", "Y que sigues usando cada vez que arrancas… aunque tu coche sea automático.", None,
  "And one you still use every time you pull away… even if your car is an automatic.", None, piece=8)
b(5, "warm", "Si este vídeo te ha ayudado a entender lo que llevas bajo el capó, dale a me gusta, suscríbete para no perderte la caja de cambios y mira el siguiente vídeo del canal. ¡Hasta luego!", None,
  "If this helped you understand what's under your bonnet, hit like, subscribe so you don't miss the gearbox, and check out the next video on the channel. See you in the next one!",
  "If this helped you understand what's under your hood, hit like, subscribe so you don't miss the gearbox, and check out the next video on the channel. See you in the next one!", piece=8, gap=0.3)

# ---------------- Short-only lines (ids 122–125): hooks of the 9:16 cut-downs + their CTA. The Long never plays them. ----------------
b(6, "intrigued", "1918: subieron un motor de avión a una montaña.", "Mil novecientos dieciocho: subieron un motor de avión a una montaña.",
  "1918: they hauled an aircraft engine up a mountain.", "Nineteen eighteen: they hauled an aircraft engine up a mountain.", piece=1, short=True)
b(6, "mischievous", "¿Por qué este BMW llevaba «turbo» escrito al revés?", None,
  "Why did this BMW have «turbo» written backwards?", None, piece=1, short=True)
b(6, "curious", "Mira estas letras: así sabes si llevas turbo.", None,
  "These letters tell you if your car's turbocharged.", None, piece=1, short=True)
b(6, "excited", "Comenta «TURBO» y te mando el documental entero por privado.", None,
  "Comment «TURBO» and I'll DM you the full documentary.", None, piece=8, short=True, cta=True)

CH_TITLES = {
  "es": {1: "El gancho y la promesa", 2: "El humo que vale dinero (la física desde cero)", 3: "1905–1945: del barco al bombardero",
         4: "1962–1989: la calle, el retraso y la Fórmula 1", 5: "Hoy: menos gasto, el turbo eléctrico y tu coche", 6: "Solo para los Shorts (ganchos + CTA)"},
  "en": {1: "Hook and promise", 2: "Smoke worth money (physics from scratch)", 3: "1905–1945: from ships to bombers",
         4: "1962–1989: the street, the lag and Formula One", 5: "Today: less fuel, the electric turbo and your car", 6: "Shorts only (hooks + CTA)"},
}

def build(lang):
    out = []
    for i, (ch, emo, es, es_say, en, en_say, x) in enumerate(B, 1):
        text, say = (es, es_say) if lang == "es" else (en, en_say)
        spoken = say if say else text
        s = {"id": i, "chapter": ch, "piece": x.get("piece", 3), "gap": x.get("gap", 0.18), "emotion": emo, "text": text}
        if say: s["say"] = say
        s["sayTts"] = (TAGS.get(emo, "") + " " + spoken).strip()
        if x.get("cta"): s["cta"] = dict(CTA_ES if lang == "es" else CTA_EN)
        if "progress" in x: s["progress"] = x["progress"]
        if "loop" in x: s["loop"] = x["loop"]
        if x.get("short"):
            s["short"] = True
            if x.get("cta"): s["cta"]["reply"] = "¡Aquí tienes el documental del turbo!" if lang == "es" else "Here's the full turbo documentary!"
        out.append(s)
    return out

def words(t): return len(re.findall(r"[\wÀ-ÿ']+", t))

for lang in ("es", "en"):
    shots = build(lang)
    d = os.path.join(ROOT, "episodes", f"ep16_{lang}")
    os.makedirs(d, exist_ok=True)
    json.dump(shots, open(os.path.join(d, "shots.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # warnings: 3 same emotions in a row
    for k in range(2, len(shots)):
        if shots[k]["emotion"] == shots[k-1]["emotion"] == shots[k-2]["emotion"]:
            print(lang, "3 same emotions ending at", shots[k]["id"], shots[k]["emotion"])
    tot = sum(words(s["text"]) for s in shots)
    chars = sum(len(s["sayTts"]) for s in shots)
    per = {}
    for s in shots: per[s["chapter"]] = per.get(s["chapter"], 0) + words(s["text"])
    print(lang, "blocks", len(shots), "words", tot, "per chapter", per, "tts chars", chars)
    # guion md
    lines = [f"# ep16_{lang} — " + ("Guion de locución (documental largo del turbo, 16:9)" if lang == "es" else "Narration script (turbo long documentary, 16:9)"), ""]
    cur = None
    for s in shots:
        if s["chapter"] != cur:
            cur = s["chapter"]; lines += ["", f"## " + ("Capítulo" if lang == "es" else "Chapter") + f" {cur} — {CH_TITLES[lang][cur]}", ""]
        mark = ""
        if s.get("cta"): mark = " **[CTA «TURBO»]**"
        if s.get("loop"): mark = f" **[" + ("bucle" if lang == "es" else "loop") + f" {s['loop']}]**"
        lines.append(f"{s['id']}. `{s['emotion']}` {s['text']}{mark}")
        if s.get("say"): lines.append(f"   - " + ("Se dice" if lang == "es" else "Say") + f": «{s['say']}»")
    open(os.path.join(d, "guion.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
