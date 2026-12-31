# Voces y sonido

Índice: qué voz conviene · las voces del motor · avisar que es IA · grabar con el celular · voces pagas · qué música va · efectos y silencio · si hace falta música de afuera

## Qué voz conviene

1. **Las voces del motor.** Diez voces que suenan a gente, cinco de mujer y cinco de varón, en castellano neutro. Mientras alcancen, cada personaje tiene la suya. Gratis, sin cuenta, y el texto no sale de la computadora. Están hechas con IA y hay que avisarlo.
2. **La voz del dueño o de alguien del local**, grabada con el celular. Es gratis, tiene el acento justo y nadie más la tiene. Una sola persona puede hacer todos los personajes con `--tono`. Es la mejor si la gracia está en cómo se habla ahí.
3. **Una voz paga**, si quieren el acento del lugar y nadie se anima a grabar.

Sin ninguna, el video sale con globos, música y efectos, y se entiende igual. También se pueden mezclar: el dueño se graba a sí mismo y `generar` completa a los demás. Nunca pisa lo que grabó una persona, salvo que le sumes `--pisar`.

## Las voces del motor

La primera vez se bajan unos 400 MB de huggingface.co y jsdelivr.net, más un paquete chico de npm. Contá qué es, pedí permiso y corré `node "${CLAUDE_SKILL_DIR}/scripts/preparar.mjs" --voces`. Quedan guardadas para todas las historias. Usan cerca de 1 GB de memoria mientras trabajan: no las corras a la vez que un render. Si el comando se corta sin decir nada, faltó memoria: cerrá programas y repetilo, que sigue desde donde quedó.

Con el guion ya cerrado: `node "${CLAUDE_SKILL_DIR}/scripts/voz.mjs" historias/x generar`

Reparte las voces según la `voz` de cada personaje (`motor.md` dice cuáles hay) y si es ella o él, y mueve la boca con lo que suena. Después corré `cuadros.mjs` de nuevo, porque cambian las duraciones. Si más tarde tocás un diálogo o la `voz` de un personaje, repetí `generar`: rehace solo lo que cambió.

En pantalla deja qué voz le tocó a cada uno y cómo leyó cada línea. Mirá las dos cosas:

- **La voz no le va**: `--voz "Raúl=M2,Nena=F2"`. De mujer: F1 serena y algo grave, F2 joven y jugada, F3 locutora, F4 decidida, F5 dulce y suave. De varón: M1 animado, M2 grave y serio, M3 locutor, M4 joven y amable, M5 cálido, de contar cuentos. Más finito: `--voz "Raúl=M2*0.95"` lo hace un poco más grave y `--ritmo "Raúl=0.9"`, más pausado. Entre 0.85 y 1.15 suena natural.
- **Lee mal una palabra**: decile cómo suena, sin cambiar el globo: `a.dice('¡No! ¡Trrrr!', { suena: '¡No! ¡Hace trac, trac!' })`. Hace falta sobre todo con ruidos escritos ("brrr", "trrr"), nombres en otro idioma y siglas. Los precios, las horas ("de 9:30 a 21", "5 pm"), las fechas ("24/12"), los teléfonos, "2 x $5.000", "1/4 kg" y "50%" ya los lee bien. La plata la dice según el `pais` de `marca/marca.json`: "$" son dólares en Estados Unidos, Puerto Rico, Ecuador, El Salvador, Panamá y donde la moneda tiene otro signo, como Perú o España; en los demás son pesos, y también si no hay kit. Se cambia con `--moneda dólares`.
- **Una línea salió rara**: `--solo 03` prueba otra toma. Vos no podés oírla: pedile a la persona que escuche, y si no está conforme, cambiala.

El acento es neutro: entiende el vos ("llevate dos"), pero no hace la "ll" rioplatense ni ninguna tonada. Si la persona la extraña, que grabe ella: es la opción 2.

Un pensamiento (`piensa`) no suena; con `voz: true` se oye y la boca queda quieta. Un globo sin letras ("...", "¿?") tampoco. Un susurro (`susurra: true`) y un grito (`grita: true`) salen así también en la voz.

## Avisar que es IA

Las voces del motor son Supertonic 3, de Supertone, con licencia OpenRAIL-M. Se pueden usar en los videos de un negocio con dos condiciones: decir con claridad que están hechas con IA y no usarlas para hacerse pasar por alguien.

- En Instagram, Facebook, TikTok y YouTube: la etiqueta de IA al publicar (`plataformas.md`).
- Donde no hay etiqueta, como un chat, una página o la tele del local: una línea a la vista, "Voces hechas con IA", en el mensaje o en el `dato` de la firma.

Decíselo a la persona al entregar, aunque no pregunte: es quien publica.

## Grabar con el celular

`node "${CLAUDE_SKILL_DIR}/scripts/voz.mjs" historias/x lista` arma `voces/PARA-GRABAR.md` con cada línea, quién la dice y cómo. Ese archivo se le pasa a quien graba. Después:

- Un audio por línea: `01.m4a`, `02.ogg`... en `voces/grabado/`, y `voz.mjs historias/x importar`. Los de WhatsApp sirven.
- Un audio largo con todas en orden y dos segundos de silencio entre una y otra: `voz.mjs historias/x partir toma.m4a`. Si no encuentra la cantidad justa, no adivina: muestra los cortes que encontró y pide `--cortes "0.5-2.1,3.0-4.8"`. Si en ese audio están solo algunas líneas, decile cuáles: `--solo 02,04`.
- Rehacer algunas: agregá `--solo 03,07`.
- Cambiar el tono por personaje: `voz.mjs historias/x importar --tono "Pistacho=1.3,Abuelo=0.85"`, o lo mismo con `partir`. Entre 0.8 y 1.35 suena natural; más allá, a caricatura.

El programa limpia el ruido, empareja el volumen y mueve la boca con la voz real. Volvé a correr `cuadros.mjs` después: cambian las duraciones. Si más tarde le cambiás una palabra a una línea, pierde la voz grabada y queda muda: la revisión lo avisa y `voz.mjs historias/x lista` muestra cuáles faltan. Si agregás o sacás una línea, los números se corren: volvé a correr `lista` y grabá las que falten con su número nuevo. Las que ya estaban puestas no se mudan de frase.

## Voces pagas

Precios y permisos leídos el 29/12/2026.

| Motor | Acento argentino | Costo | Permiso comercial |
|---|---|---|---|
| ElevenLabs | sí, eligiendo una voz etiquetada como argentina | desde USD 6 por mes | desde el plan Starter; el gratis no |
| Azure | sí: `es-AR-ElenaNeural`, `es-AR-TomasNeural` | USD 15 por millón de letras (un guion de 60 s son unas 900) | plan pago S0; el gratis F0 no |

`node "${CLAUDE_SKILL_DIR}/scripts/voz.mjs" historias/x generar --motor azure --voz "Nena=es-AR-ElenaNeural,Abuelo=es-AR-TomasNeural"`

- En otro país va una voz de ahí. En Azure el nombre empieza con el código del lugar (`es-MX-`, `es-CO-`, `es-CL-`): elegila en su lista y pasala siempre con `--voz`, porque sin eso usa la argentina.
- La clave la carga la persona en su terminal (`ELEVENLABS_API_KEY`, o `AZURE_SPEECH_KEY` y `AZURE_SPEECH_REGION`). No la pidas por chat ni la escribas en un archivo. Cada línea gasta crédito: avisá cuántas son antes de correrla. Si repetís el comando, pide solo las que cambiaron.
- Los pedidos a ElevenLabs y Azure se probaron contra un servidor simulado. La primera vez hacé una sola línea con `--solo 01`.
- No uses `edge-tts`, ni para probar: los términos de Edge, punto 2.8, no dejan usar ese servicio por fuera del navegador.
- También llevan la etiqueta de IA. Y nunca imites la voz de alguien sin su permiso escrito.

## Qué música va

| Música | Para | Tiempos por minuto |
|---|---|---|
| picara | planes, travesuras, alguien que se manda una macana | 112 |
| tierna | cariño, familia, reencuentros | 92 |
| tango | drama exagerado, celos, despecho; cierra con chan-chan si es la última música del video (en el medio, usá el efecto `chan`) | 118 |
| alegre | verano, anuncios, buena noticia | 124 |
| cumbia | fiesta, barrio, final feliz de fin de semana | 96 |
| nostalgia | recuerdos, el abuelo, la historia del local | 96 |
| suspenso | espera, decisión, cuenta regresiva | 76 |
| epica | hazañas chicas contadas en grande | 104 |
| calma | noche tranquila, fondo para voz | 78 |

- Dos o tres por historia; cuatro solo si cada cambio marca un giro, como en `vitrina`.
- La música sigue de una escena a la otra hasta que pongas otra, y el silencio también: después del remate, la escena que sigue necesita la suya o queda muda hasta el final. La revisión lo avisa.
- La música contraria a la imagen hace reír: `epica` para abrir una tapa, `tango` para un gusto que no eligieron.
- El motor la compone a la medida de cada tramo, la toca casi toda con instrumentos grabados (de dominio público, no hay que nombrar a nadie; `suspenso`, y el bandoneón y los violines de `tango`, los hace el programa) y la baja sola cuando alguien habla. La última cambia apenas de velocidad para cerrar justo.
- Para que alguien se mueva al ritmo, `a.baila()`: ya sigue a la música que suena, no hace falta sacar cuentas.
- Más baja en un tramo: `e.musica('picara', { volumen: 0.6 })`. Una sola para toda la historia: `historia({ musica: 'picara', volumenMusica: 0.6 })`.

## Efectos y silencio

Ya suenan solos: los carteles, los saltos, los suspiros, la caja de comentario, la luz que se apaga o se prende, el reloj que corre, la puerta (`d.abrePuerta()` trae su campana y `d.cierraPuerta()`, un golpe), la persiana, la firma y los cambios de escena con `derrite`, `iris`, `barrido` o `destello` (el corte seco y `fundido` no suenan). No les sumes otro igual. Para callar el de un cartel, un salto, la luz, el reloj, la puerta o la persiana: `sonido: false`. Cuando alguien entra o se cae no suena nada: eso ponelo vos. Agregá solo lo que cuenta algo:

- Llega alguien: `campana`, medio segundo antes de verlo (si no usaste `d.abrePuerta()`).
- Se cae algo: `golpe` o `splat`, justo en el cuadro del impacto.
- Para que el golpe caiga justo cuando cambia la escena: `e.sonido('chan', { en: 'corte' })`. Descuenta solo lo que cada uno tarda en pegar. En cualquier otro momento restalo vos: casi todos pegan apenas empiezan; tardan `chan` 0,52 s (avisa en 0 y en 0,26), `remate` 0,37, `redoble` 1,47, `persiana` 1,30, `derrota` 0,86, `whoosh` 0,23, `sorpresa` 0,18 y `campana` 0,17.
- El volumen: con `volumen: 1` (así vienen), los golpes (`golpe`, `tambor`, `sorpresa`, `chan`, `derrota`, `error`) suenan a la par de una voz en un celular. La mayoría queda un poco más baja a propósito, también `remate`, y `click`, `teclas`, `lapiz`, `brillo` y `maquina`, a la mitad. Con 0.5 acompañan, con 0.3 quedan de fondo y se puede pasar de 1. La revisión avisa si uno tapa a las voces o no se va a oír, y dice qué número poner. `render.mjs historias/x --solo-audio` muestra la tabla de cada efecto contra las voces. También dice en qué segundo suena más fuerte el video y por cuántos dB: si no es el remate, subile el `volumen` a su efecto (cada 2 dB, un 25% más) o bajáselo al otro.
- Un chiste malo o una metida de pata: `remate`, los dos golpes de tambor y el platillo. Una vez por video, y con el otro serio.
- Un corte seco o una cabeza que gira: `latigo`. Algo raro, o un duelo de miradas: `cascabel`. Algo que se estira o se raspa: `rasca`. Un detalle fino: `triangulo`. Fiesta: `pandereta`. Una entrada triunfal: `platillo`.
- Cobran: `caja`. Algo sale mal: `error` o `derrota`. A alguien se le prende la lamparita: `ding`.
- De fondo, toda la escena: `e.ambiente('murmullo')` (gente hablando), `freezer`, `viento`, `moto` o `tictac`. Se repite solo hasta el corte; con `sigue: true` pasa a la escena siguiente sin cortarse (`sigue: 3`, a las tres que vienen), con `dura` termina antes y con `volumen` lo subís (0.3 si no decís nada). Con `e.sonido` suena una vez y se calla.
- Cosas del local: `persiana` (abrir y cerrar), `vapor` (cafetera, plancha), `chirrido` (puerta o tapa vieja), `maquina` (motor viejo).
- Nadie contesta: `grillo`, con la escena quieta.
- Una máquina que es personaje habla con su propio ruido: `e.sonido('maquina', { tono: 1.3 })` pregunta, `{ tono: 0.8 }` se queja. Quedate entre 0.7 y 1.4 para que se reconozca. La escena completa está en la receta 16 de `puesta-en-escena.md`. `freezer` es otra cosa: un zumbido suave, de fondo.
- El recurso más fuerte es `e.silencio()` antes del remate. Usalo una sola vez y por menos de un segundo: más largo, en un celular parece una falla. El render avisa si encuentra uno.
- Un ruido grabado con el celular en el local (la campana de la puerta, la cortina) vale más que cualquiera de estos: copialo a `sonidos/` de la historia y usá `e.sonido('sonidos/campana.mp3')`.

No podés escuchar el resultado. El render mide el volumen (busca -14 LUFS, una convención de la industria, no una exigencia publicada), pero si suena lindo lo decide una persona. Pedilo.

## Si hace falta música de afuera

Copiá el archivo a `musica/` de la historia y usá `e.musica('musica/tema.mp3')`. Para que el mismo video sirva en todas las redes: Mixkit, Pixabay o Freesound con licencia CC0. En Pixabay puede llegar un reclamo automático aunque el uso sea válido. Anotá por cada tema: nombre, autor, enlace, licencia y fecha. No sirven las bibliotecas de TikTok ni de Meta fuera de su red, ni un tema conocido "porque son quince segundos".

Fuentes: [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) y [su licencia](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE), [VCSL, los instrumentos](https://github.com/sgossner/VCSL), [ElevenLabs](https://elevenlabs.io/pricing), [Azure, precios](https://azure.microsoft.com/en-us/pricing/details/speech/) y [términos](https://www.microsoft.com/licensing/terms/productoffering/MicrosoftAzure/MCA), [Edge](https://explore.microsoft.com/edge/terms), [Mixkit](https://mixkit.co/license/modal/musicFree), [Pixabay](https://pixabay.com/service/license-summary/), [Freesound](https://freesound.org/help/faq/).
