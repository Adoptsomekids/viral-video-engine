# Qué se puede decir y qué necesita respaldo

Índice: cómo se usa · cualquier negocio · comida · envasados con sellos · lo que no se publicita · salud, estética y animales · chicos y clientes · fuentes

Es una lectura propia de normas argentinas hecha el 29/12/2026, no asesoramiento legal. Las normas cambian: si pasó tiempo, volvé a mirarlas. Ante la duda, que el dueño consulte.

## Cómo se usa

Lo que entra al kit se repite en todos los videos, así que acá se frena antes. Tres estados:

- **Con respaldo**: está en `datos` con `confirmado: true` y la fuente dice quién lo confirmó o qué mostró. Se puede usar.
- **Sin confirmar**: `confirmado: false`. No sale en ninguna pieza.
- **No va**: ni con confirmación. Es lo que promete salud y lo que la ley no deja publicitar.

`revisar-marca.mjs` marca estas palabras en el lema, las frases, los datos y los productos. No reemplaza a leer: busca palabras, no intenciones.

## Cualquier negocio

| Si dice | Qué hacer |
|---|---|
| el mejor, número uno, líder, el más rico | No se puede probar. Cambialo por un hecho: "el de limón se termina a las ocho". Si es el lema, decide el negocio |
| artesanal, casero, hecho a mano | Que lo confirme quien lo hace. Mejor todavía, mostrar cómo |
| precio, descuento, cuotas | No van al kit, porque vencen. Se piden para cada video, con fecha hasta la que valen |
| garantizado, resultados seguros | Sacalo |
| desde 1987, fundado por... | Preguntá. Lo que dice la web puede estar redondeado |
| miles de clientes, tantos vendidos | Solo con el número real y de dónde sale |
| testimonio o reseña | Solo real y con permiso. Uno inventado es engañar |

## Comida

| Si dice | Hace falta | De dónde sale |
|---|---|---|
| cura, relaja, hace bien, saludable, nutritivo | No va, tampoco en redes. Se prohíbe atribuir propiedades medicinales y solo se admiten declaraciones de salud autorizadas | Código Alimentario, art. 235 |
| sin TACC, sin gluten | Que muestren la aprobación de ese producto como "libre de gluten", con su análisis (hasta 10 mg/kg). La palabra del dueño no alcanza: un celíaco se puede enfermar. En `fuente` va qué papel es y de qué producto. Si lo que se sirve en el mostrador sigue ese mismo trámite está **sin confirmar**: pedí el papel igual | art. 1383 |
| sin azúcar, light | El rótulo o el análisis que lo respalde | arts. 235 quinto y 1077 inc. 5 |
| sin conservantes, natural, 100% | Receta, etiqueta o proveedor a la vista | criterio propio; el art. 222 prohíbe la publicidad que induce a error |
| vegano, vegetariano | Que esté acreditado ante la autoridad sanitaria | art. 229, sobre rótulos |
| un nombre de producto | Que el producto sea eso: la publicidad respeta definición y composición por cualquier medio | art. 221 |

En heladerías, además:

| Si dice | Hace falta |
|---|---|
| artesanal | Que el dueño confirme que elabora así. Los artículos sobre helados (1074 a 1079) no fijan receta ni porcentaje: no digas "certificado" ni "según la ley" |
| crema | 6% o más de grasa de leche y 6% o más del resto de los sólidos de la leche (art. 1077 inc. 3) |
| de fruta | 20% de fruta; 10% para limón, frutilla, frambuesa, grosella, quinoto y banana; 8% para frutas secas y coco (art. 1077) |
| chocolate | 3% de cacao o chocolate (art. 1077) |
| un gusto hecho con aromatizante | "Con sabor a" (art. 1077) |

## Envasados con sellos

Preguntá si venden algo que ya viene cerrado y con sellos negros: potes de góndola, postres, palitos, alfajores. Anotalo en `productos` ("palito bombón envasado, con sellos"), porque cambia qué se puede dibujar.

En la publicidad de esos productos, la ley 27.642 (art. 10) prohíbe apuntar a menores de 16. En el resto prohíbe personajes infantiles, animaciones, dibujos animados, celebridades, deportistas, mascotas, regalos, concursos y entregas gratuitas, y obliga a mostrar o decir los sellos cada vez que se ve el envase. La disposición ANMAT 11378/2024 lo detalla: van todos los sellos del producto, a la vista, con el nombre comercial y la denominación de venta. Acepta un dibujo solo si por cómo es, cómo habla y de qué trata no apunta claramente a menores de 16. Por eso un producto con sellos no va al `elenco`: con cara y voz de dibujito puede caer en lo prohibido.

Lo que se sirve delante del cliente parece quedar afuera, porque la ley habla de lo envasado sin el cliente presente. Es una lectura. Lo más seguro es dibujar el producto servido.

En mayo de 2026 el Ejecutivo presentó un proyecto para derogar esta ley (186/26), y al 29/12/2026 seguía pendiente. Mientras tanto, rige: verificá si cambió.

## Lo que no se publicita, o tiene reglas

- **Tabaco, vapeadores, apuestas y juegos de azar**: no se arma kit ni video, aunque el dueño quiera. La ley 26.687 (art. 5) y su decreto 602/2013 prohíben publicitar tabaco. La ley 27.834 (arts. 8 y 9), vigente desde diciembre de 2026, hace lo mismo con los juegos de azar y las apuestas en línea; se leyó en una nota, así que el texto oficial está **sin confirmar**. Si un kiosco vende cigarrillos, el kit habla del kiosco y no los nombra.
- **Alcohol** (vinoteca, bar, cervecería): nada dirigido a menores de 18 ni con menores tomando, y nada que lo muestre como ayuda para rendir, seducir o pelear. Las piezas llevan "Beber con moderación" y "Prohibida su venta a menores de 18 años" (ley 24.788, art. 6). Anotalo en `marca.md`, así no se olvida.
- **Medicamentos**: los de venta bajo receta no se anuncian al público (ley 16.463, art. 19). Las reglas para los de venta libre están **sin confirmar**: frená hasta que la farmacia lo consulte.

## Salud, estética y animales

Las reglas de cada profesión no se revisaron: quedan **sin confirmar**. Para consultorio, óptica, estética, gimnasio, veterinaria o farmacia, antes de anotar una promesa, un antes y después o un plazo, preguntá a quien firma como profesional. También tienen publicidad reglada, sin revisar acá: inmobiliarias y finanzas.

## Chicos y clientes

Criterio propio, más cuidadoso que cualquier mínimo:

- Imagen de un menor: solo con permiso escrito de madre, padre o tutor.
- Cliente reconocible, en foto o en anécdota: con permiso, o cambiando los rasgos.

## Fuentes

Leídas el 29/12/2026: [Código Alimentario, capítulo V](https://www.argentina.gob.ar/sites/default/files/capitulo_v_rotulacion_actualiz_2025-06.pdf) (texto a junio de 2025), [capítulo XII](https://www.argentina.gob.ar/sites/default/files/capitulo_xii_aguas_actualiz_2025-11.pdf) (a noviembre de 2025), [capítulo XVII](https://www.argentina.gob.ar/sites/default/files/capitulo_xvii_dieteticosactualiz_2025-07.pdf) (a julio de 2025, art. 1383), [ley 27.642](https://www.argentina.gob.ar/normativa/nacional/ley-27642-356607/texto), [disposición ANMAT 11378/2024](https://www.argentina.gob.ar/normativa/nacional/norma-407694/texto), [ley 26.687](https://www.argentina.gob.ar/normativa/nacional/ley-26687-183207/texto), [ley 24.788](https://www.argentina.gob.ar/normativa/nacional/ley-24788-42480/texto), [ley 16.463](https://www.argentina.gob.ar/normativa/nacional/ley-16463-20414/texto) y [arts. 8 y 9 de la ley 27.834](https://comercioyjusticia.info/leyes-y-comentarios/oficializan-ley-de-prevencion-de-la-ludopatia-y-regulacion-de-juegos-de-azar-y-apuestas-en-linea/), en una nota: su texto oficial no se pudo abrir. Si las cuatro últimas tuvieron cambios posteriores está **sin confirmar**.
