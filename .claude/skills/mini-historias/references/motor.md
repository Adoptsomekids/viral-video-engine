# Motor: todo lo que se puede usar en historia.js

Índice: estructura · tiempo · escena · actores · personajes · decorados · sonido · material propio · voces de verdad · opciones finas

Esto dice qué existe. Cómo usarlo para dirigir una escena está en `puesta-en-escena.md`. Cómo se ve cada cosa está en cuatro láminas de esta carpeta, que se abren con Read: `catalogo-personajes.jpg` (cuerpos con su medida, gente, accesorios), `catalogo-gestos.jpg` (emociones, poses, globos, carteles, texturas, guardas y trucos), `catalogo-decorados.jpg` (los lugares, con los actores a su altura) y `catalogo-paletas.jpg` (las seis paletas). Con las láminas y este archivo alcanza: no hace falta leer el código del motor. Si vas a dibujar algo que toque a un personaje (un papel en la mano, un sombrero tuyo), las medidas de cada cuerpo están en `medidas.md`.

La pantalla mide 1080x1920. Los textos van dentro de x 120-888, y 288-1248 (centro x=504): fuera de ahí los tapan los botones de las apps. De y=840 para abajo, en TikTok los botones llegan hasta x=780: si el video va ahí, `cuadros.mjs --red tiktok` avisa qué texto queda tapado. Se arregla con textos angostos (`cartel(..., { ancho: 550 })`) o más arriba.

## Estructura

```js
const h = historia({ titulo: 'El de siempre', paleta: 'neon', semilla: 12, portada: { escena: 'gancho', en: 1, titulo: 'No me *derrito*', y: 440 } });
const ana = h.personaje('Frutilla', { cuerpo: 'cucurucho', color: '#ef7f95', voz: 'aguda' });
h.escena('gancho', { musica: 'picara' }, (e) => {
  e.decorado('fachada', { momento: 'tarde', rotulo: 'Lola' });
  const a = e.pone(ana, { x: 504, y: 1740, escala: 1.6, siente: 'nervioso' });
  a.dice('Hoy *no* me derrito.', { siente: 'enojado' });
});
```

`*palabra*` la destaca y `\n` corta el renglón donde vos quieras (y no se agregan otros cortes). `paleta` cambia todos los colores cuando no hay kit de marca (con kit se ignora; un `marca.json` que solo tiene nombre, logo o contacto no cuenta como kit): `neon` y `medianoche` (noche, humor fuerte), `verano`, `chicle` (jugadas), `retro` y `bosque` (cálidas). Las cuatro primeras escriben los globos en mayúscula, como una historieta; `mayusculas: true` o `false` lo decide aparte. `trazo` es la línea: `mano` (así viene: dibujada a pulso, con globos irregulares y las puntas del cuadro apenas más oscuras), `vivo` (además tiembla, como un dibujo animado cuadro a cuadro; para algo loco o de chicos) o `limpio` (de regla, si la marca es muy prolija). Los logos y las fotos no se deforman con ninguno. En la vista previa aparece al pausar: mientras corre se saca, para que vaya fluida. `semilla` es un número cualquiera: cambia los detalles al azar, y con el mismo sale siempre igual. La portada es ese segundo de esa escena con el título encima, sin globos ni parpadeos (`y` es el borde de arriba del título: dos renglones ocupan unos 390 y todo tiene que entrar entre 420 y 1500; `alto: 190` lo obliga a un renglón). Sin `escena`, los segundos cuentan desde el principio del video y se corre cuando cambiás algo anterior. Con `en` negativo (`en: -0.4`) cuenta desde el final de la escena, y no se corre cuando las voces cambian los tiempos. La escena dura lo que dura su contenido, o `dura`. `entra` en la escena: corte, derrite, iris, barrido, fundido, destello (con `colorTransicion`).

## Tiempo

`dice`, `cartel`, `narra` y `clip` avanzan el reloj de la escena, salvo con `espera: false`. Los gestos no lo avanzan, pero la escena espera a que terminen: un `tiembla({ dura: 9 })` la estira. `en` sin poner es ahora; un número son segundos desde que empieza la escena; `'+0.3'` o `'-0.3'` es respecto de ahora. `e.luego(0.5)` deja pasar tiempo; `e.ahora` dice cuántos segundos van desde que empezó la escena, listo para usar en `en`.

En cada línea, `pausa` es la espera **después** de hablar (0.16 s si no la ponés) y `queda` es cuánto más se ve el globo (0.3 s); la escena espera a que se vaya. Para que alguien tarde en contestar, alargá la `pausa` de la pregunta o poné `e.luego(0.5)` antes de la respuesta. La escena deja 0.25 s de `cola` al terminar; con `cola: 0` corta seco.

## Escena (`e.`)

- `pone(personaje, { x, y, escala, rot, siente, mira, pose, entra, en, capa, cara: false, sombra: false, espaldas: true })` devuelve el actor. `x` es el centro; `y`, donde apoya. Con `en: 2` aparece a los 2 s (de golpe si no hay `entra`). `cara: false` lo deja como utilería, quieto; con cara, todos respiran apenas (`quieto: true` lo frena). `sombra: false` saca la sombra del piso, para lo que cuelga o está pegado. Cada escena arranca vacía: hay que volver a poner decorado, actores y cámara.
- `cartel(texto, { en, estilo, lugar, x, y, ancho, dura, entra, sale, queda, espera, rapido, letra, color, sonido })`. Estilos: titulo, placa, mano, remate, cinta (papel pegado, ideal con `rot: -2`). `mano` es clara: sobre fondo claro pasale `color`. Lugar: arriba, centro, abajo; `y` es el centro del cartel. Sin `dura`, se queda lo que se tarda en leerlo: 0,35 s más 1 s cada 17 letras. Acá `queda` es sí o no: `queda: true` lo deja hasta el final de la escena, y `espera: false` sin `dura`, también. Si va junto con un `dice`, escribilo antes: el globo esquiva lo que ya está puesto.
- `ruido('¡BRRR!', { x, y, alto, ancho, dura, crece, rot, color, fuerza, sonido })`: letras de historieta que tiemblan. No adelanta el reloj. Entra en `ancho` (768 si no decís nada): `alto` es un máximo y una palabra larga sale más baja. Si `sonido` es de los que se sostienen (maquina, freezer, moto, viento, vapor, murmullo), dura lo que el dibujo; para estirarla, `ruido(...).pon({ escalaY: 1.8 })`. Con `de: actor, veces: 7` sale de su boca y llena la pantalla; con `textura` (granizado, lunares, rayas) y `color2`, las letras parecen hechas de algo. Mientras alguien habla se apaga a la mitad, para que se lea la frase; con `firme: true` queda entero.
- `apaga({ en, foco: actor, redondo, salvo: [piezas], cuanto, color })` corta la luz del lugar: con `foco` queda un reflector sobre ese actor; `salvo` son las piezas que siguen encendidas. `prende({ en })` la devuelve.
- `comentario('Yo sí, Norma', { titulo: 'Comentá:', y, ancho })`: una caja de comentario que se escribe sola, con letra de diálogo: hasta unas 16 letras entran en un renglón y, con más, se parte en dos. Si la escena lleva firma, no las pongas por separado, que se pisan: `firma({ texto, comentario: 'Yo sí, Norma' })`. Sin `titulo`, dice Comentá, Comenta o Comente según el trato o el país de la marca; uno propio entra hasta unas 50 letras, en dos renglones. Va en publicaciones comunes; en un aviso pago no la pongas sin mirar antes las reglas de la plataforma, que suelen rechazar botones de mentira.
- `narra(texto, { en, y, pausa, voz, letra })` pone voz en off con subtítulos: entran de a pocas palabras y se pinta la que suena. `y` es el centro (1118 si no decís nada). Con `voz: beto` habla alguien que no está en cuadro; también acepta el nombre de una voz, `voz: 'grave'`. La del narrador se cambia con `voz.mjs historias/x generar --voz "narrador=F3"`. Lleva `suena`, igual que `dice`.
- `firma({ texto, nombre, dato, comentario, y, dura })` es el cierre: logo o nombre, la pregunta y cómo pedir. Con `comentario`, la caja va abajo y lo demás se achica; si no entra todo, lo que se cae es el dato, y va en el texto de la publicación. Con kit de marca, el logo y el dato salen solos (de `contacto`, el primero que haya: `pedidos`, `instagram`, `whatsapp`, `direccion`). `y` es el borde de arriba y `letra`, el tamaño de la pregunta: si queda en cuatro renglones, bajala. **Sin kit, pasale siempre `nombre` y `dato`**: si no, el video termina sin decir de quién es. Para que no parezca un aviso (a dueños, o por chat), la marca en chico debajo de la pregunta: `firma({ texto, logo: false, nombre: '', dato: 'Turnero, agenda para peluquerías' })`. Dura 3 s si no decís otra cosa. Con `actor: a`, ese personaje se acomoda solo debajo de los textos, del tamaño que entre. Si lo ubicás vos: y=1890, a escala 1.2 (`persona`, 1.1; `heladera`, 1), con la cabeza más abajo que y=1250.
- `camara.va({ x, y, zoom, rot }, { en, dura, curva })` y `camara.pon(...)`: `x, y` es el punto que queda en el centro de la pantalla (arranca en 540, 960, con `zoom: 1`; con menos de 1 se aleja, y ahí se ve que el decorado termina: lo de afuera dibujalo vos). `encuadra([ana, beto], { en, dura, cabeza })` acerca la cámara lo justo para que entren todos y la cabeza más alta quede en y=700, con lugar arriba para el globo: va después de ubicarlos, en casi toda escena con dos o más. `corteA(actor, { zoom, dx, dy })` salta a su cabeza y `acerca(actor, { zoom, dx, dy, dura })` va de a poco; `dy` es cuánto más abajo de la coronilla queda el centro (120). `aleja({ dura })` vuelve al plano general. `sacude({ en, dura, fuerza })`. Ojo: un movimiento de 5 s hace durar la escena 5 s, aunque nadie hable.
- `particulas(tipo, { x, y, dura, cantidad, colores })`: confeti, copos, corazones, gotas, estrellas, vapor, chispas. Con la cámara acercada, sumá `enMundo: true`: si no, `x, y` son de la pantalla y caen en otro lado.
- `fondo(color)`, `svg(dibujo, { x, y, escala, rot, capa, lejos, fija })` (`lejos`, de 0 a 1, lo aleja de la cámara; `fija: true` lo deja quieto en la pantalla), `foto('fotos/x.jpg', { x, y, ancho, alto, encuadre, radio, marco, rot, capa })`, `clip(nombre, { en, desde, hasta, velocidad, volumen, espera })`. Sin `ancho`, la foto y el clip llenan la pantalla; con `ancho` van enteros en un recuadro centrado en `x, y`, y para recortarlos sumá `alto`. `encuadre` elige qué parte se ve: 0 izquierda, 100 derecha, o `'50% 30%'` para mover también la altura. El clip acepta las opciones de `foto`, y su `desde` cuenta sobre el pedazo ya recortado. Para que alguien hable encima del clip, `espera: false`.
- `cerca('cucuruchos')` pone algo grande y fuera de foco pegado a la cámara: da profundidad en los planos generales y se corre solo cuando la cámara se acerca. Abajo va cualquiera de los `estantes` (y también cucuruchos, vasos, lapices); arriba, `banderines` o `luces`. Opciones: `asoma` (cuántos px se ven, 300 como mucho si no decís nada), `desenfoque`, `escala`. También acepta un dibujo propio (`'<path…>'`): sin `asoma`, su y=0 cae en el borde de abajo.
- `cola(6)`: la gente que espera, de espaldas y en perspectiva, desde cerca de la cámara hasta la puerta. Cada uno sale distinto. `de` y `a` son las dos puntas (`[x, y]`) y `grande` y `chico`, sus escalas. Del otro lado del mostrador: `cola(3, { de: [250, 2350], a: [850, 2250], grande: 1.5, chico: 1.3, capa: 45 })`. De frente y con cara de aburridos, en el salón: `cola(5, { espaldas: false, de: [120, 1600], a: [930, 1600], grande: 0.95, chico: 0.95 })`. Detrás del que elige, del otro lado del vidrio de la `vitrina`: `cola(5, { espaldas: false, nenes: false, de: [110, 1205], a: [970, 1205], grande: 0.8, chico: 0.8, capa: 10, brillo: 0.86, siente: 'enojado' })` (`brillo` la oscurece y separa del que está adelante; `nenes: false`, todos adultos). Otra `semilla`, otra gente. Devuelve los actores, por si uno se da vuelta o se va.
- `reloj('21:40', { x, y, alto })`: un reloj de pared con esa hora. Con `hasta: '23:15'` y `dura`, las agujas corren y suena el tictac: sirve para mostrar que pasó el rato sin un cartel.
- `musica(nombre, { en, volumen })`, `silencio({ en })`, `sonido(nombre, { en, volumen, tono })` y `ambiente(nombre, { en, dura, volumen, tono, sigue })`, que sostiene un ruido de fondo hasta el final de la escena; con `sigue: true` pasa también a la siguiente (`sigue: 3`, a las tres que vienen). `en: 'corte'` hace que el efecto pegue justo en el cambio de escena. `volumen: 1` es lo normal, 0.3 queda de fondo, y puede pasar de 1. La música sigue de una escena a la otra hasta que pongas otra, y el silencio también: después del remate, la escena que sigue necesita su `musica`. `render.mjs historias/x --solo-audio` le da sonido a la vista previa sin hacer el video.

Entradas: pop, golpe, abajo, arriba, cae, izquierda, derecha, crece, funde, nada (en carteles también palabras y escribe). Salidas: pop, abajo, arriba, izquierda, derecha, funde, nada. Curvas: lineal, suave, entra, sale, golpe, rebote, anticipa, elastico, pelota.

## Actores

- `dice(texto, { en, siente, mira, pose, lugar, grita, susurra, dura, pausa, queda, espera, rapido, letra, ancho, indicacion, volumen, suena, voz: false, globo: false })` y `piensa(texto, {...})`. Solo, busca lugar arriba de la cabeza sin tapar caras y, si no entra (un primer plano), va debajo. `lugar` lo fija: arriba, abajo, izquierda, derecha o `[x, y]`, el centro del globo. `indicacion` es cómo decirla, para la hoja de quien graba. `suena` es lo que se oye cuando no conviene leer el globo tal cual: `dice('¡Trrrr!', { suena: '¡Hace trac, trac!' })`. Con `voz: false` mueve la boca sin sonar, para quien habla con ruidos. Lo que `piensa` no se oye, salvo con `voz: true`, y entonces suena con la boca quieta. La letra sale del largo: de 104 en una palabra a 70 en una frase larga; con menos de 60 no se lee en un celular. La frase entera se queda más de medio segundo aunque pongas menos `queda`; `rapido: true` lo saltea.
- `siente`: neutral, feliz, contento, ilusionado, triste, llorando, enojado, sorprendido, asustado, picaro, orgulloso, enamorado, celoso, aburrido, pensativo, resignado, nervioso, dormido. Cambia la cara y acompaña con el cuerpo: el sorprendido se estira de golpe, el triste se hunde, el enojado se ensancha (`cuerpo: false` deja solo la cara).
- `mira`: arriba, abajo, izquierda, derecha, frente, combinaciones como abajoIzquierda, u otro actor.
- Mientras habla, el que tiene brazos mueve las manos según el ánimo; en un plano cerrado van al pecho. Una pose manda sobre eso, y `pose('caidos')` o `gestos: false` en el personaje lo dejan quieto. Callado y de cerca no hace nada solo: dale una pose o algo en la mano, que si no parece un muñeco.
- `pose` (con brazos): caidos, jarra, arriba, encogidos, saluda, senalaDerecha, senalaIzquierda, pensando, ruego, cruzados, abiertos, victoria. Para mostrar o entregar algo: ofrece, ofreceIzquierda, muestra, muestraIzquierda. Con las manos en la cara: tapaBoca, tapaOjos, tapaOidos. Si ninguna sirve, `va({ hD: 40, cD: -20 })` mueve el brazo derecho en grados: `hD` el hombro y `cD` el codo (`hI` y `cI`, el izquierdo). Probalo con `cuadros.mjs`.
- `sostiene(cosa, { mano: 'izquierda', dx, dy, rot, adelante })` le pone en la mano algo que ya está en la escena; `suelta(cosa)` lo deja ahí. Para pasarlo, que lo sostenga otro. `cosa` puede ser un actor sin cara, que se agarra del tercio de abajo, o un `e.svg` o una `e.foto`, que se agarran del medio del borde de abajo, así la mano no tapa lo que dicen (`dx`, `dy` lo corren). Va detrás de la mano; `adelante: true`, delante.
- `silueta: true` en `pone` lo deja negro, con los ojos a la vista; `va({ silueta: 0 }, { dura: 0.2 })` lo ilumina.
- `sePone('colorado', { cuanto, dura })`: también verde, azul, amarillo, gris o un color propio; `sePone('normal')` lo devuelve. Tiñe el helado o la cara, no el vaso, la ropa ni las manos, y se mezcla con el color que ya tenía. Con `sube: true` se llena desde abajo. Si alguien cambia entero (un zombi, un fantasma), hacé un segundo personaje con otra `piel` y cambialo en el corte.
- `va({ x: 480 }, { en, dura, curva })` mueve (también `'+=60'`) x, y, escala, rot u opacidad, y estira con `escalaX` y `escalaY`, que multiplican a `escala` (1 es normal); con `espera: true`, el reloj espera a que llegue. `pon` hace lo mismo de golpe. También: `salta`, `late`, `tiembla({ dura, fuerza })` (con `parejo: true`, como un motor), `flota`, `baila({ en, dura, fuerza })` (salta y se hamaca al ritmo de la música que esté sonando; en grupo, uno para cada lado), `aparece`, `seVa`, `asiente`, `niega`, `suspira`, `derrite(0.5, { dura })`. Los dibujos crecen y giran desde su punto 0,0: dibujalos centrados ahí y ubicalos con `x, y`.
- `traza({ en, dura, curva, parte })`, en un `e.svg` con líneas (`stroke`): aparecen como si alguien las dibujara. Un círculo en el piso, una flecha, un tilde, una firma. Con `parte: 'cruz'`, solo lo que tenga `class="cruz"`.

## Personajes

Cuerpos de heladería: batea, cucurucho, vasito, pote, paleta. De otros negocios: taza, medialuna, porcion, celular, bolsa, caja, moto, heladera, frasco, cuaderno, nota. De cualquier local: freezer, registradora, balanza, pizarra, espejo, tornillo. Gente: persona. Dibujo propio: libre. Foto con cara: foto.

- Comunes: `color` (en `persona` no hace nada: usá `ropa`), `brazos: true` (también se puede dar en `e.pone`, solo para esa escena) y `colorBrazo` si tienen que ser de otro color, `accesorios: ['boina', 'lentes']`, `voz`. `textura` (granizado, vetas, frutas, nueces) va en batea, cucurucho, vasito y paleta, y `color2` es su color.
- `boca: 'propia'` en freezer, heladera y registradora: habla la tapa, la puerta o el cajón. Se abre al hablar o con `va({ boca: 1 })`; con un gesto (`siente`) queda cerrada. Un objeto con boca propia vale más que un objeto con cara dibujada. Con número, `cara: 1.2` agranda la cara sin agrandar el cuerpo.
- `ojos`: normales, grandes, chicos, juntos, altos, separados, desparejos. Es lo que más diferencia a un elenco: dale a cada uno los suyos (con lentes o pestañas, los normales).
- Accesorios: bigote, bigoteBlanco, bigoteHielo, cejasHielo, lentes, lentesSol, monio, perlas, pestanias, corona, boina, chef, gorra, rodete, flor, cereza, oblea, vincha. Van en cualquier cuerpo, también en `libre` y `foto`. `colorAccesorio` pinta la gorra, la boina, la vincha y el moño: sin eso, la gorra sale del color de la marca y quien la lleva parece del local.
- Persona: `piel`, `pelo` (corto, largo, rulos, rodete, pelado, flequillo), `colorPelo`, `ropa` (con `textura: 'rayas'`, a rayas de `color2`), `barba`, `delantal` (`true`, liso; `'helado'`, con un cucurucho; con `rotulo`, el nombre). Es de la cintura para arriba; con `piernas: true` va de cuerpo entero (`pantalon` le da color). También se puede dar en `e.pone`, solo para esa escena: con piernas en la vereda, sin piernas detrás del mostrador. Con `espaldas: true` se le ve la nuca: para filmar por encima del hombro o una fila desde atrás. Habla igual, sin cara.
- Libre: `dibujo` es un SVG apoyado en y=0 y centrado en x=0, con `alto`, `ancho` y `cara: { x, y, k, piel }`: `k` es el tamaño (con 1, la cara ocupa unos 240 px de ancho) y `piel`, el color de los párpados. `alto` y `ancho` dicen dónde está la cabeza: de ahí salen los globos y a ahí van `corteA` y `acerca`. Los brazos salen del borde de `ancho`, un poco abajo de la mitad; si ahí el dibujo es más angosto quedan sueltos: `hombros: { x: 90, y: -320 }` los pone donde van (también en `foto`). Ver la plantilla `objeto`. Si adentro hay un `<g class="tapa">` y le das `eje: [x, y]` (la bisagra), `va({ abre: 1 })` la levanta; lo que esté en `<g class="adentro">` se ve solo mientras está abierta. Cualquier otra parte que gire (patas, agujas, alas) va en `<g class="pata" data-eje="0,-400">`, con el punto fijo en `data-eje`, y se mueve con `a.gira('pata', 30, { dura: 0.2 })`. Sirve igual en un `e.svg`.
- Foto: `imagen: 'fotos/vaso.png'`, `ancho`, `cara: { x, y, k, piel }`. Sirve para ponerle cara al producto real.
- `rotulo` escribe en batea, vasito, pote, celular, bolsa, caja, frasco, freezer, registradora, pizarra, nota y en el delantal de `persona`. En la batea, hasta 11 letras: con más se achica y no se lee ("D. de leche"). Ejemplos: el nombre pegado en el freezer, el visor de la registradora (`'$ 0'`), la pizarra de la vereda (`'hoy hay|sambayón'`, con `|` van dos renglones), el papelito pegado (`nota`, con `pega: 'chinche'`, `'cinta'` o `'nada'`; con `cara: false`, hasta cuatro renglones). La balanza lleva `aguja`, de 0 a 1. La tapa del freezer se levanta con `va({ abre: 1 })` y muestra lo que hay adentro, del color de `contenido`. La heladera trae un papelito pegado: `papelito: false` lo saca.
- Moto con alguien arriba: mira a la derecha y se crea con `pierna: '#2a2f3a'`, el color del pantalón. Con escala `k`: `e.pone(moto, { x, y: 1640, escala: k, cara: false })` y `e.pone(beto, { x, y: 1640 - 160 * k, escala: 0.72 * k, capa: 19, pose: 'senalaDerecha' })`. Un pote arriba de la caja: `{ x: x - 164 * k, y: 1640 - 424 * k, escala: 0.5 * k, capa: 21 }`.
- Voces: media, grave, aguda, nene, abuelo, abuela, galan, diva, ansiosa, seca. Dale una distinta a cada uno. Si es ella o él sale del nombre: si termina en a, ella ("Vecina", "Taza"); si no, él ("Pibe", "Cucurucho"). En una `persona` mandan antes el bigote, la barba, las perlas y las pestañas. En un objeto, `aguda` y `ansiosa` son siempre de mujer, y `abuelo` y `abuela`, lo que dicen. Si no salió la que querías, `voz.mjs --voz "Turno 8=F2"`.

**Personajes fijos.** Si el negocio va a tener capítulos, guardalos en `marca/marca.json` con las mismas opciones, el `nombre` y quién `es`:

```json
"elenco": {
  "norma": { "nombre": "Norma", "es": "La registradora. Cuando se pone nerviosa se le abre el cajón.", "cuerpo": "registradora", "color": "#d9a441", "rotulo": "$ 0", "accesorios": ["perlas"], "brazos": true, "voz": "diva" }
}
```

En la historia: `const norma = h.elenco('norma');`, o con un cambio de este capítulo, `h.elenco('norma', { accesorios: ['perlas', 'lentes'] })`. Al crear la carpeta, `nueva.mjs` dice qué personajes hay. Para los cuerpos `foto`, la imagen se guarda en la carpeta `marca`.

## Decorados

`e.decorado(nombre, { momento: 'dia' | 'tarde' | 'noche', ... })`. Otro `e.decorado` en la misma escena, con `en: 1.2`, reemplaza al primero en ese segundo: los actores siguen donde estaban y los globos se cortan.

| Nombre | Dónde van los actores | Opciones |
|---|---|---|
| vitrina | bateas y=1500; adultos detrás y=1175 a 1230 con capa 12; chicos y=1200 con escala 0.92 (con y=1290 asoman solo los ojos) | gustos, pizarra, rotulo |
| mostrador | atiende y=1290 con capa 12; clientes y=1800; objetos sobre el mueble y=1240 | estantes; lineas (lista), pizarra (título), productos (colores de lo que hay en los estantes), rotulo; `caja: false` saca la registradora y `total` cambia lo que marca |
| salon | en el piso y=1690; asomados detrás de algo grande y=1325 con capa 12; en la puerta x=880, y=1640 | estantes; rotulo, afiche (`'una línea\|otra'`; con el plano cerrado se corta: se corre con `aficheX` y `aficheY`), ventana; los estantes van lavados para que se despeguen las caras: `tenue: true` los apaga más y `tenue: false` los deja a todo color; sin `puerta` no hay ninguna; con `'cerrada'` o `'abierta'` se maneja con `d.abrePuerta({ en })` y `d.cierraPuerta()` |
| persiana | la entrada vista desde adentro. Adentro, en el piso y=1690; afuera, y=1590 con capa 4: se ven por debajo de la persiana | `bajada` (de 0, arriba, a 1, cerrada). Se mueve con `d.baja({ hasta: 0.6, en, dura })` y `d.sube()`, que ya suenan. El borde queda en y = 480 + 1060 × `hasta`: ahí va la mano que la frena |
| fachada | vereda y=1740, la gente con `piernas: true` | rotulo, toldo, frente (toldo o ventanal; `vasos: false` saca los vasitos de la ventana) |
| living | sentados y=1560 con capa 22 | sillon |
| calle | y=1640 | semilla (otro número, otros edificios) |
| cocina | objetos y=1420; quien trabaja y=1390 con capa 12 | |
| rayos, lunares | fondo gráfico | color, color2; en rayos también cantidad y velocidad |

**El nombre del negocio, desde el principio.** `vitrina`, `mostrador` y `salon` cuelgan un cartel con el nombre del kit de marca, o con lo que diga `rotulo` (`''` lo saca). Si el plano es cerrado y lo corta arriba, bajalo con `rotuloY: 420`. En un fondo liso, `e.letrero()` cuelga el mismo cartel. `cuadros.mjs` dice desde qué segundo se lee entero: el que se va antes del cierre tiene que saber de quién es el video.

`estantes` llena la pared de `mostrador` y de `salon` con lo que vende el local: libros, cajas, frascos, botellas, latas, frutas, ropa, zapatos, plantas, panes, herramientas, juguetes, bolsas, vasos, lapices, cucuruchos. Uno, `'libros'`, o varios que se alternan, `['libros', 'cajas']`. Salen con los colores de la marca.

## Sonido

Músicas propias del motor: picara, tierna, tango, alegre, cumbia, nostalgia, suspenso, epica, calma. Efectos: pop, click, whoosh, boing, ding, campana, tictac, splat, crunch, gota, lamida, golpe, chan, sorpresa, derrota, redoble, magia, brillo, caja, aplauso, latido, error, mensaje, teclas, lapiz, camara, suspiro, moto, viento, freezer, tambor, grillo, maquina, chirrido, vapor, persiana, murmullo, remate, platillo, triangulo, latigo, cascabel, pandereta, rasca. Un sonido propio va en `sonidos/` de la historia: `e.sonido('sonidos/risa.mp3')`.

## Material propio

- Fotos: copialas a `fotos/` de la historia.
- Videos: `node "${CLAUDE_SKILL_DIR}/scripts/clips.mjs" historias/x toma.mp4 --nombre toma --desde 2 --hasta 6 --encuadre 50` y después `e.clip('toma')`. `--encuadre` va de 0 (izquierda) a 100 (derecha); si el video es horizontal y no lo querés recortar, `--entero` lo muestra completo sobre un fondo desenfocado. El original no se toca.

## Voces

Mientras escribís no suena ninguna voz: la boca se mueve y el globo dura lo que llevaría decirlo. Las voces se generan o se graban al final, con el guion cerrado; los pasos están en `voces-y-sonido.md`.

## Opciones finas

Nada de esto hace falta para empezar.

```js
const h = historia({ titulo: 'Fino', semilla: 4, musica: 'calma', volumenMusica: 0.6, grano: false, portada: { en: 0.7, titulo: 'Con *todo*', y: 1080 } });
const bo = h.personaje('Bocha', { cuerpo: 'cucurucho', bochas: [{ color: '#ef7f95' }, { color: '#fff3cf', textura: 'vetas' }] });
h.escena('fino', { cola: 0.6, entra: 'iris', x: 504, y: 900, colorTransicion: '#1b7f79' }, (e) => {
  e.decorado('mostrador', { colores: { pared: '#dff0ea', mueble: '#1b7f79', piso: '#e8d5b0' }, guarda: { dibujo: 'lunares', color: '#fff6e6', color2: '#ffc83d' } });
  const a = e.pone(bo, { x: 420, y: 1240, escala: 1.1, capa: 25 });
  a.salta({ alto: 90, veces: 2 }).flota({ amplitud: 8, periodo: 3 });
  const luna = e.svg('<circle r="60" fill="#ffc83d" stroke="var(--tinta)" stroke-width="9"/>', { x: 860, y: 520, capa: 5 });
  luna.va({ y: 460, rot: 40 }, { dura: 1.2 });
  e.cuadro((t) => luna.el.style.opacity = t < 1.5 ? 1 : 0.5);
  e.cartel('Oferta', { estilo: 'mano', x: 610, y: 640, rot: -8, color: '#8c1f1b', letra: 90, enMundo: true, espera: false });
  e.acerca(a, { zoom: 1.2, dx: 60, dy: 60, dura: 0.6, en: 0.9 });
  e.luego(2);
});
```

- `maximo: 30` en `historia({...})`: si dura más, la revisión da MAL y dice qué escenas estiran.
- `cola` es el aire al final de la escena (0.25); con 0 el video vuelve limpio al principio. `x, y` es el centro del `iris`.
- `enMundo: true` pega el cartel al lugar: se mueve con la cámara.
- `colores` acepta pared, zocalo, piso, mueble, luz, acero, marquesina y pizarra.
- `e.svg` devuelve una pieza que se mueve con `va`, igual que un actor. Capas: 0-9 fondo, 10-19 muebles de atrás, 20-29 actores, 30-49 lo que los tapa.
- `e.cuadro` corre en cada cuadro con el segundo **de la historia**, no de la escena: para contar desde que empezó la escena, restale `e.inicio`. Lo que haga tiene que depender solo de ese número.
- `va` también mueve la cara de a partes: `boca` (0 cerrada, 1 abierta), `parpado` (0 abierto, 1 cerrado), `sonrisa` (de -1 a 1), `pupila` (1 es normal), `cejaY`, `cejaRot`, `rubor`, `sudor`, `lagrimas`, `brillo`. Sirve para una mueca que no está en `siente`.
- `a.suma('rot', (t) => Math.sin(t * 9) * 3)` le agrega un vaivén a cualquier medida, encima de lo que ya haga; `t` también es el segundo de la historia. `h.pulso(t)` dice cuántos tiempos de la música pasaron, para mover lo que quieras al ritmo.
- `firma({ logo: false, letra: 80, dura: 2.5 })` y `foto(..., { ajuste: 'contain', rot: -3 })` aceptan más ajustes. Si el valor no existe (`siente: 'furioso'`), la historia no arma y el error dice cuáles hay; si lo mal escrito es el nombre de una opción (`escla: 2`), se ignora y `cuadros.mjs` lo avisa.
