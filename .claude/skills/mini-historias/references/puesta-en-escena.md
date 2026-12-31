# Puesta en escena: recetas para dirigir con el motor

Índice: dónde parar a los actores · planos, luz y tamaño · ritmo · recetas (1 a 33) · errores de dirección

En las recetas, `ana` es un cucurucho, `beto` una `persona`, `caro` un vasito, `paquete` una `caja`, `moto` una `moto`, `telefono` un `celular`, `caja` una `registradora` con `rotulo: '$ 0'`, `freezer` un `freezer` con `boca: 'propia'` y `brazos: true`, y `heladera` una `heladera`, ya creados con `h.personaje(...)`. Cada bloque va adentro de una escena. Copiá el encuadre y los tiempos, no el chiste: esos remates ya los usó cualquiera que haya leído esto.

## Dónde parar a los actores

| Cuántos | Escala | x | y (los pies) |
|---|---|---|---|
| Uno, con fondo liso | 2 a 2.4 (`persona`, hasta 1.9; `heladera`, hasta 1.6) | 504 | 1700 a 1780 |
| Uno, en la vereda o con acercamiento de cámara | 1.5 a 1.7 | 504 | 1700 a 1740 |
| Dos | 1.4 a 1.6 | 290 y 745 | 1640 a 1700 |
| Tres, dos adelante y uno atrás | adelante 1.55, atrás 1.25 | 270 y 830; atrás, 550 | 1750; atrás 1500, con `capa: 12` |
| Detrás de un mueble | 1 a 1.2 | libre | la que dice la tabla de decorados |

**El cuadro es alto: a tres o más apilalos, no los pongas en fila.** En fila entran a escala 1 y la mitad de arriba queda de pared. Con uno atrás y más arriba, los tres salen más grandes y las caras llenan la pantalla. La cabeza más alta va entre y=640 y y=760. **`e.encuadra([a, b])`, después de ubicarlos, acerca la cámara sola hasta que queda ahí.** Un cuerpo bajo (`freezer`, `caja`, `registradora`) con fondo liso va más arriba: pies en 700 + alto × escala. La revisión avisa cuando arriba sobra pared en más de un tercio del video.

El cuerpo `persona` ocupa casi el doble de ancho que un helado: si comparte cuadro, bajale la escala a 1.2 y dale `piernas: true`, que solo se sacan cuando hay un mueble adelante. No los apoyes en el borde de abajo: ahí la app escribe el texto de la publicación, y arriba queda un hueco que no cuenta nada.

Los globos van arriba de la cabeza, así que dejales lugar: con un globo de dos renglones, la cabeza de quien habla va de y=690 para abajo (un número mayor). Se calcula `pies − alto × escala`, con el alto que figura en `catalogo-personajes.jpg`: con los pies en 1720, una `persona` llega a escala 1.9; `celular` y `bolsa`, a 2.1; `cucurucho` y `paleta`, a 2.3; un cucurucho de tres bochas, a 1.4.

La voz en off (`e.narra`) escribe a la altura 1118; si ahí hay una cara, pasale `y: 480`. Los que hablan se miran entre sí: `mira: 'derecha'` o `x.mira(otro)`. Mirar a cámara se guarda para un susurro o el remate.

## Planos, luz y tamaño

Un guion bueno filmado siempre igual se ve chato: es la falla más común de estas historias. Antes de escribir una línea de código, hacé la **lista de planos**, una fila cada vez que cambia lo que se ve:

| Segundo | Qué se ve | Desde dónde | Qué cambia |
|---|---|---|---|
| 0-2 | la dueña cierra la caja y mira la fila | general, desde la calle | cae un vasito |
| 2-4 | el vasito, solo, en el piso | detalle, a ras del suelo | una sombra lo tapa |
| 4-7 | la espalda enorme del que se agachó | por encima del hombro | se da vuelta |

**En 30 segundos van seis encuadres distintos o más, y nunca el mismo en dos escenas seguidas.** Cambiar la cara del personaje no es cambiar de encuadre. Estos son los que tenés:

| Plano | Para qué | Cómo |
|---|---|---|
| General | decir dónde estamos, mostrar a varios | decorado y `zoom` 1 a 1.15 |
| Medio | una charla de dos | `camara.pon({ zoom: 1.25 })` o actores a escala 1.5 |
| Por encima del hombro | que el que mira esté en el lugar de alguien: quien reta, quien pide, la fila | uno con `espaldas: true`, enorme y cortado por el borde de abajo (receta 26) |
| Primer plano | la mentira, el susto, el remate | `corteA(actor, { zoom: 1.8, dy: 190 })`: la cara ocupa un tercio del ancho o más |
| Detalle | la pista, el número, lo que se rompió | el objeto solo, sin cara y enorme, un segundo (receta 29) |
| Entre las piernas | dos que se enfrentan por una pavada | las piernas de uno adelante, el otro chiquito al fondo (receta 28) |
| Adelante y atrás | alguien que se va, alguien que no se entera | uno grande cerca de la cámara (`capa: 60`), el otro chico en la puerta |
| A oscuras | la confesión, el miedo, el final | solo los ojos (receta 30) o un foco (receta 21) |
| Gráfico | una explosión, un grito, el cierre | sin lugar: `rayos`, `lunares` o un color pleno, y el personaje enorme |

- **Que el protagonista llene media pantalla en la mitad de los cuadros.** La revisión cuenta los encuadres y avisa si uno ocupa más del 40% del video, si un plano dura más de seis segundos o si nunca hay una cara grande.
- **La pista se ve entera dos veces**: cuando la mostrás y cuando se revela. Si es un cartel, un número o un papelito, que no lo corte el borde ni lo tape nadie.
- **Un golpe de luz o de tamaño, uno solo, en el giro.** Se corta la luz, queda un foco, el ruido tapa la pantalla. Si hay tres, no pesa ninguno.
- **El color también actúa.** El lugar tiene su paleta; el momento fuerte sale de ella (del turquesa del local a un fondo rojo) y después vuelve.
- **Lo que no es del plano, afuera.** Con `zoom: 2` se ven 540 px de ancho (1080 dividido el zoom). Si por un borde asoma medio codo o el filo de un cartel, sacá al dueño con `x.seVa('nada')` en ese segundo o corré la cámara. La revisión avisa de esos filitos.
- **En los planos generales, algo cerca de la cámara.** Una fila de conos, lápices o vasos fuera de foco abajo (`e.cerca('cucuruchos')`) o banderines arriba: el lugar deja de parecer un telón pintado. En una o dos escenas, no en todas.
- **La cola se dibuja, no se cuenta.** "Hasta la esquina" en un cartel no se siente; `e.cola(7)` en `fachada`, sí. Sirve también del lado del mostrador, con las nucas adelante, y de frente, con todos mirando feo al que tarda en elegir: en la plantilla `vitrina` se junta de a uno, y ese chiste se entiende con el sonido apagado.
- **El rato que pasa se ve en el reloj de la pared**, no en un cartel: `e.reloj('20:00', { hasta: '23:15', dura: 1.6 })`.
- **Un detalle en el fondo que cuente un chiste** premia al que mira dos veces y hace que lo vuelvan a ver: `afiche: 'Empleado|del mes'` al lado del freezer.

## Ritmo

- Entre una línea y su respuesta: `pausa: 0` a `0.2`. Para una respuesta que cuesta, `e.luego(0.5)`.
- Antes del remate: 0,4 a 0,9 s sin música. Después: `queda: 0.8`. Las dos o tres frases que cargan el chiste necesitan más aire que las otras, aunque sean cortas: "¿Y yo?" pasa volando si dura lo mismo que una respuesta cualquiera. Sacáselo a una escena de paso, no a ellas.
- Cada 2,5 a 4 segundos algo cambia: plano, lugar o un gesto grande. El primer cambio, antes del segundo 3.
- Una transición con dibujo (`derrite`, `iris`, `barrido`) por salto grande de lugar o de tiempo. Entre planos de la misma situación, corte.
- Las palabras aparecen de a una, y desde la última la frase entera se queda de 0,6 a 1,2 segundos, según lo larga que sea: el motor lo asegura, y `corteA` espera a que se lea. Si no entra en el tiempo, sacá una frase; no achiques la espera. `rapido: true` la saltea, para gritos o listas que nadie tiene que leer.

## Recetas

**1. El que escucha también actúa.** La reacción empieza antes de que termine la frase.
```js
const a = e.pone(ana, { x: 290, y: 1640, escala: 1.5, mira: 'derecha' });
const b = e.pone(beto, { x: 745, y: 1640, escala: 1.2, piernas: true, siente: 'contento', mira: 'izquierda' });
e.encuadra([a, b]);
a.dice('Te cambié el *chocolate*.', { siente: 'nervioso' });
b.siente('sorprendido', { en: '-0.6' }).mira('frente', { en: '-0.2' });
e.luego(0.5);
b.dice('¿Cuál?', { siente: 'enojado', mira: 'izquierda' });
```

**2. Silencio y remate.** Se corta la música, se espera, y la palabra queda sola.
```js
const a = e.pone(ana, { x: 504, y: 1720, escala: 2.2, siente: 'neutral' });
a.dice('¿Quién se comió el último?', { siente: 'enojado', pausa: 0 });
e.silencio();
e.luego(0.6);
a.dice('*Yo.*', { siente: 'resignado', mira: 'frente', pausa: 0, queda: 0.7 });
```

**3. Corte de cámara sobre la mentira.** El plano cercano dice lo que la frase esconde.
```js
const a = e.pone(ana, { x: 290, y: 1640, escala: 1.5, siente: 'nervioso', mira: 'derecha' });
const b = e.pone(beto, { x: 755, y: 1640, escala: 1.25, piernas: true, siente: 'enojado', mira: 'izquierda' });
e.encuadra([a, b]);
a.dice('Yo no fui.', { pausa: 0 });
e.corteA(a, { zoom: 1.7, dy: 190 });
a.siente('picaro').mira('frente');
e.luego(0.8);
```

**4. Acercamiento lento.** Sube la tensión sin que se note. Siempre con `curva: 'lineal'` y desde el segundo 0.
```js
const a = e.pone(ana, { x: 504, y: 1720, escala: 2, siente: 'pensativo', mira: 'arriba' });
e.camara.va({ zoom: 1.25, y: 1110 }, { en: 0, dura: 3.5, curva: 'lineal' });
a.dice('Me parece que *no cerré*.', { en: 1.2 });
```

**5. Montaje relámpago.** Varios casos en dos segundos. `rapido: true` avisa a la revisión que no hace falta leer cada cartel.
```js
const a = e.pone(ana, { x: 504, y: 1720, escala: 2.2 });
[['Frutilla', 'feliz'], ['Sin azúcar', 'contento'], ['Sin leche', 'pensativo'], ['Sin frío', 'sorprendido'], ['Sin frutilla', 'llorando']].forEach(([pedido, cara], i) => {
  const en = e.ahora;
  a.siente(cara, { en, dura: 0 }).pon({ rot: i % 2 ? 5 : -5 }, { en });
  e.cartel(pedido, { estilo: 'placa', dura: 0.5, espera: false, rapido: true, entra: 'nada', sonido: 'click' });
  e.luego(0.5);
});
```

**6. Llega alguien.** Suena antes de verse, y el que estaba reacciona cuando ya entró.
```js
const a = e.pone(ana, { x: 290, y: 1640, escala: 1.5, siente: 'aburrido', mira: 'abajo' });
e.sonido('campana', { en: 0.4 });
const b = e.pone(beto, { x: 745, y: 1640, escala: 1.2, piernas: true, siente: 'ilusionado', mira: 'izquierda', entra: 'derecha', en: 0.6 });
a.siente('sorprendido', { en: 1 }).mira(b, { en: 1 });
e.encuadra([a, b], { en: 1.2, dura: 0.3 });
e.luego(1.5);
b.dice('¿Está *abierto*?');
```

**7. Dice una cosa y piensa otra.** El pensamiento va sin voz, solo escrito: es lo que lo separa de lo que dijo. Si el chiste necesita oírse, `voz: true`: suena sin mover la boca.
```js
const a = e.pone(ana, { x: 504, y: 1720, escala: 2.2, siente: 'contento' });
a.dice('Me encanta, gracias.', { pausa: 0 });
a.piensa('Era *menta*.', { siente: 'triste', mira: 'abajo', queda: 0.5 });
```

**8. Grupo que reacciona en cadena.** Una décima de diferencia entre cada uno y parece ensayado.
```js
const todos = [[ana, 270, 1740, 1.55, 24], [beto, 550, 1500, 1.25, 12], [caro, 830, 1760, 1.5, 26]].map(([p, x, y, escala, capa]) => e.pone(p, { x, y, escala, capa, siente: 'contento', piernas: p === beto })); // beto, atrás y más arriba
e.luego(0.6);
e.sonido('golpe').sacude({ fuerza: 18 });
todos.forEach((x, i) => x.siente('sorprendido', { en: `+${0.05 + i * 0.1}` }).mira('arriba', { en: `+${0.05 + i * 0.1}` }));
e.luego(1);
```

**9. Entrevista de falso documental.** Quieta, seria, con nombre y cargo. El chiste está en el cargo.
```js
e.decorado('mostrador', { momento: 'dia', caja: false, pizarra: 'HOY', lineas: ['probar', 'es gratis'] });
const a = e.pone(beto, { x: 504, y: 1290, escala: 1.1, capa: 12, siente: 'orgulloso', mira: 'derecha' });
e.cartel('Beto, *22 años* probando gratis', { estilo: 'placa', y: 1170, letra: 54, queda: true, espera: false });
a.dice('Yo vengo por el *producto*.', { en: 0.6, siente: 'neutral' });
```

**10. Voz en off que miente.** Lo que se ve contradice lo que se cuenta.
```js
const a = e.pone(ana, { x: 504, y: 1720, escala: 2, siente: 'asustado', mira: 'abajo' });
a.tiembla({ en: 0.2, dura: 2.4, fuerza: 6 });
e.narra('Ana estaba *tranquila*.', { en: 0.3, y: 480 });
```

**11. Secreto a cámara.** Se acerca, baja la voz y nos mira.
```js
const a = e.pone(ana, { x: 504, y: 1720, escala: 1.9, siente: 'neutral', mira: 'derecha' });
e.luego(0.4);
e.camara.va({ zoom: 1.3, y: 1150 }, { dura: 0.35 });
a.dice('No le digas a *nadie*.', { susurra: true, mira: 'frente', siente: 'picaro' });
```

**12. Cae algo.** Utilería sin cara, golpe, sacudón y silencio.
```js
const a = e.pone(ana, { x: 290, y: 1640, escala: 1.5, siente: 'aburrido' });
e.pone(paquete, { x: 780, y: 1640, escala: 1.15, cara: false, entra: 'cae', en: 0.5 });
e.sonido('golpe', { en: 0.78 }).sacude({ en: 0.78, fuerza: 20 });
a.siente('asustado', { en: 0.8 }).mira('derecha', { en: 0.8 });
e.luego(1.8);
```

**13. Pasó el tiempo.** El mismo encuadre con otra luz se entiende sin leer.
```js
e.decorado('fachada', { momento: 'noche', rotulo: 'Lo de Beto' });
const a = e.pone(ana, { x: 504, y: 1740, escala: 1.5, siente: 'resignado' });
e.cartel('Tres horas *después*', { estilo: 'placa', dura: 1.4, espera: false });
a.derrite(0.6, { en: 0, dura: 0 }).suspira({ en: 0.4 });
e.luego(1.9);
```

**14. El producto de verdad.** Una foto real, con marco, en el momento en que importa.
```js
const a = e.pone(ana, { x: 504, y: 1700, escala: 1.2, siente: 'enamorado', mira: 'arriba' });
e.foto('fotos/producto.jpg', { x: 504, y: 740, ancho: 640, marco: 18, radio: 24, rot: -3 }).aparece('pop', { en: 0.2 });
a.salta({ en: 0.6, alto: 40 });
e.luego(1.8);
```

**15. Aguantarse y explotar.** Tres escalones de tensión, un silencio y el ruido. El personaje lleva `brazos: true`.
```js
e.decorado('lunares', { color: '#cfe6ee' });
const a = e.pone(ana, { x: 504, y: 1700, escala: 2, siente: 'nervioso' });
a.pose('tapaBoca', { en: 0.3 }).sePone('colorado', { en: 0.5, dura: 1.2 }).tiembla({ en: 0.6, dura: 1.3, fuerza: 9 });
e.sonido('latido', { en: 0.7 }).sonido('latido', { en: 1.2 }).silencio({ en: 1.5 });
e.luego(2);
a.pose('arriba').siente('feliz').sePone('normal', { dura: 0.6 });
e.ruido('¡JAAAA!', { y: 440, alto: 210, crece: 0.4, sonido: 'golpe' });
e.sacude({ fuerza: 24 });
e.luego(1.1);
```

**16. Hablar con ruido.** Algo que contesta sin palabras: tiembla, suena y se leen las letras. Lo mismo más agudo pregunta, más grave se queja. Con `boca: 'propia'` además mueve la tapa o el cajón.
```js
const m = e.pone(moto, { x: 540, y: 1690, escala: 1.6, siente: 'contento' });
m.dice('Brum brum', { en: 0.3, voz: false, globo: false, dura: 1.2, espera: false }).tiembla({ en: 0.3, parejo: true, dura: 1.2 });
e.sonido('moto', { en: 0.3, tono: 1.3 }).ruido('¿BRUM?', { en: 0.3, y: 720, dura: 1.2 });
e.luego(1.8);
```

**17. Primer plano de quien atiende.** Se acerca la cámara. Si lo agrandás a él, el mostrador le tapa la boca.
```js
e.decorado('mostrador', { momento: 'tarde' });
const b = e.pone(beto, { x: 540, y: 1290, escala: 1, capa: 12 });
e.camara.pon({ x: 540, y: 850, zoom: 1.6 });
b.dice('¿Y *nadie* avisó?', { siente: 'sorprendido' });
```

**18. Algo pegado en la heladera o en la pared.** El mueble, enorme y sin cara, hace de fondo: se le ve un pedazo, y lo que asome detrás lo pinta `fondo`. Lo pegado va sin sombra en el piso.
```js
const nota = h.personaje('Nota', { cuerpo: 'nota', rotulo: 'no tocar|la torta', color: '#f6d64a', voz: 'seca' }); // va arriba, con los demás personajes
e.fondo('#7cc6b0');
e.pone(heladera, { x: 430, y: 2330, escala: 3.6, cara: false, sombra: false, capa: 5 });
const n = e.pone(nota, { x: 504, y: 1500, escala: 1.7, rot: -4, sombra: false });
n.dice('Ya la *tocaron*.', { siente: 'resignado' });
```

**19. Se corta la luz y alguien en la puerta.** El que entra es una silueta: recién se lo ve cuando vuelve la luz. `salvo` son las piezas que siguen encendidas, de atrás para adelante.
```js
const d = e.decorado('salon', { puerta: 'cerrada', ventana: false });
const r = e.pone(ana, { x: 330, y: 1690, escala: 1.5, siente: 'contento', mira: 'derecha' });
e.luego(0.5);
e.apaga({ salvo: [d.puerta, d.letrero] });
r.siente('asustado', { en: '+0.1' });
d.abrePuerta({ en: '+0.5' });
const b = e.pone(beto, { x: 880, y: 1640, escala: 1.02, piernas: true, silueta: true, capa: 70, en: '+0.8' });
e.luego(1.6);
b.dice('¿Llegué *tarde*?', { pausa: 0.1 });
e.prende();
b.va({ silueta: 0 }, { dura: 0.15 });
e.luego(0.8);
```

**20. El ruido llena la pantalla.** Sale de la boca y se va por los bordes. Una sola vez por historia, dos si la segunda es el remate.
```js
e.decorado('rayos', { color: '#d8215f' });
const p = e.pone(telefono, { x: 504, y: 1700, escala: 2, siente: 'enojado' });
p.dice('Rin rin', { en: 0.2, voz: false, globo: false, dura: 1.3, espera: false }).tiembla({ en: 0.2, dura: 1.3, parejo: true });
e.sonido('campana', { en: 0.2 }).sonido('campana', { en: 0.7 }).ruido('RIIIN', { de: p, veces: 7, en: 0.2, dura: 1.3, textura: 'lunares', color: '#9ed8c2' });
e.sacude({ en: 0.2, dura: 1, fuerza: 14 });
e.luego(1.7);
```

**21. Un foco para confesar.** Todo se apaga menos quien habla. Con `redondo: true` queda solo la cara, en un círculo.
```js
e.decorado('mostrador', { momento: 'tarde' });
const c = e.pone(caro, { x: 504, y: 1800, escala: 1.7, siente: 'neutral' });
e.apaga({ en: 0.5, foco: c });
e.silencio({ en: 0.5 });
c.siente('triste', { en: 0.7 });
c.dice('El último *lo comí yo*.', { en: 1.2, pausa: 0.4 });
```

**22. Pasar algo de mano en mano.** Lo que se sostiene sigue a la mano aunque el brazo se mueva; para entregarlo, que lo sostenga el otro. Los dos llevan brazos.
```js
const b = e.pone(beto, { x: 200, y: 1690, escala: 1.1, piernas: true, siente: 'contento', mira: 'derecha' });
const f = e.pone(freezer, { x: 850, y: 1690, escala: 0.95, siente: 'ilusionado', mira: 'izquierda' });
const helado = e.pone(ana, { x: 480, y: 1690, escala: 0.7, cara: false });
b.sostiene(helado, { en: 0 }).pose('ofrece', { en: 0.2 });
b.dice('Para *vos*.', { en: 0.5 });
f.sostiene(helado, { mano: 'izquierda' }).pose('ofreceIzquierda', { en: '-0.2' });
e.luego(0.4);
f.pose('arriba').siente('feliz');
e.luego(0.8);
```

**23. Llenarse de bronca.** El color sube desde abajo como un termómetro y, al llegar arriba, algo pasa.
```js
const f = e.pone(freezer, { x: 504, y: 1500, escala: 1.9, siente: 'nervioso' }); // un cuerpo bajo va más arriba, así la cara queda al medio
f.sePone('colorado', { sube: true, en: 0.2, dura: 1.6 }).tiembla({ en: 0.6, dura: 1.3, fuerza: 9 });
e.sonido('redoble', { en: 0.4, volumen: 0.7 });
e.luego(2);
f.siente('enojado');
e.ruido('¡BASTA!', { de: f, veces: 5, crece: 0.3, sonido: 'golpe' });
e.luego(1.1);
```

**24. Presentar a alguien en dos carteles.** Nombre y un dato que ya sea gracioso. Las cintas van arriba, el personaje abajo y en movimiento.
```js
const n = e.pone(caja, { x: 504, y: 1700, escala: 1.9, siente: 'orgulloso', entra: 'abajo' });
n.asiente({ en: 1.4 });
e.cartel('Ella es *Norma*.', { estilo: 'cinta', en: 0.2, y: 440, rot: -2, queda: true, espera: false });
e.cartel('No da un vuelto justo desde 2009.', { estilo: 'cinta', en: 1, y: 660, letra: 56, rot: 1.5, queda: true, espera: false });
e.luego(2.9);
```

**25. El comentario que se escribe solo.** Muestra qué contestar, y con una respuesta de dos palabras contesta más gente. El personaje mira la caja y espera.
```js
e.decorado('rayos');
const n = e.pone(caja, { x: 504, y: 1890, escala: 1.4, siente: 'ilusionado' });
n.dice('¿Nadie me *defiende*?');
n.mira('arriba');
e.comentario('Yo sí, Norma');
```

**26. Por encima del hombro.** Vemos lo que ve quien pregunta, y su espalda enorme pesa sobre los demás. Después, corte a una cara.
```js
e.decorado('mostrador', { momento: 'tarde', caja: false });
const a = e.pone(ana, { x: 250, y: 1240, escala: 1.15, capa: 25, siente: 'nervioso', mira: 'abajo' });
const c = e.pone(caro, { x: 760, y: 1240, escala: 1.15, capa: 25, siente: 'nervioso', mira: 'abajo' });
const b = e.pone(beto, { x: 504, y: 2260, escala: 1.9, espaldas: true, capa: 45 });
b.dice('¿Quién se lo *comió*?', { en: 0.3, lugar: [504, 520] });
a.mira(c, { en: '-0.3' }); c.mira(a, { en: '-0.1' });
e.luego(0.5);
```

**27. Pruebas que se juntan.** Una por golpe, y en la última se entiende todo. Sirve para papelitos, tickets, mensajes o fotos.
```js
const avisos = [['mesa 4|poca sal', '#f6d64a'], ['mesa 4|más sal', '#fffdf6'], ['mesa 4|SAL', '#f7c2d0'], ['mesa 4|trae su|salero', '#bfe3c8']].map(([rotulo, color], i) => h.personaje('Aviso ' + i, { cuerpo: 'nota', cara: false, rotulo, color, pega: i % 2 ? 'cinta' : 'chinche' })); // va arriba, con los demás personajes
e.decorado('lunares', { color: '#2f4a7a', color2: '#3a5890' });
[[290, 1010, -5], [730, 1060, 4], [300, 1430, 4], [720, 1480, -5]].forEach(([x, y, rot], i) => {
  e.pone(avisos[i], { x, y, rot, escala: 1.12, sombra: false, entra: 'golpe', en: 0.2 + i * 0.45 });
  e.sonido('golpe', { en: 0.2 + i * 0.45, volumen: 0.6 });
});
e.cartel('Siempre la mesa *cuatro*.', { estilo: 'cinta', en: 2.1, y: 420, letra: 84, rot: -2 });
```

**28. Duelo.** Como en un western, por algo que no vale nada. Unas piernas enormes adelante, el rival chiquito al fondo, y nadie respira.
```js
const PIERNAS = '<g stroke="var(--tinta)" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"><path d="M-400,-1950H400L560,-60H280L70,-1060Q0,-1170 -70,-1060L-280,-60H-560Z" fill="#3b4a66"/><path d="M0,-1130V-1560M-400,-420Q-330,-380 -240,-410M400,-420Q330,-380 240,-410" fill="none"/><path d="M-590,30C-600,-90 -520,-120 -420,-110H-290Q-240,-100 -240,30ZM590,30C600,-90 520,-120 420,-110H290Q240,-100 240,30Z" fill="#4a2a1c"/><path d="M-330,-1950L-400,-1190H-560V-1950ZM330,-1950L400,-1190H560V-1950Z" fill="#c8553d"/><path d="M-560,-1180H-400Q-366,-1090 -384,-1000Q-390,-950 -420,-952Q-446,-956 -448,-1000Q-456,-936 -486,-936Q-516,-940 -514,-1000Q-526,-950 -552,-956Q-584,-970 -580,-1040ZM560,-1180H400Q366,-1090 384,-1000Q390,-950 420,-952Q446,-956 448,-1000Q456,-936 486,-936Q516,-940 514,-1000Q526,-950 552,-956Q584,-970 580,-1040Z" fill="#e0a67c"/></g>';
e.decorado('salon', { momento: 'tarde', ventana: false, rotulo: '' });
const r = e.pone(caro, { x: 504, y: 1600, escala: 0.76, siente: 'nervioso', mira: 'frente' });
e.svg(PIERNAS, { x: 504, y: 1830, capa: 50 }).suma('rot', (t) => Math.sin(t * 1.6) * 0.5);
e.silencio({ en: 0 }); e.sonido('viento', { en: 0, volumen: 0.7 });
r.siente('enojado', { en: 0.9 });
e.luego(1.9);
```

**29. Detalle.** Un segundo de un solo objeto, enorme y sin cara. Nadie habla: lo que se lee ahí es la pista o el chiste.
```js
e.fondo('#6d2a1e');
e.pone(caja, { x: 504, y: 1790, escala: 2.6, cara: false, sombra: false });
e.camara.va({ zoom: 1.12, y: 900 }, { en: 0, dura: 1.3, curva: 'lineal' });
e.sonido('caja', { en: 0.15 });
e.luego(1.2);
```

**30. A oscuras, solo los ojos.** Lo que no se anima a decir con la luz prendida. Sirve de remate y no hace falta dibujar nada.
```js
e.fondo('#1d0f14');
const a = e.pone(ana, { x: 504, y: 2000, escala: 2.7, silueta: true, siente: 'asustado', mira: 'frente' });
e.silencio({ en: 0 });
a.dice('¿Ya se *fueron*?', { en: 0.5, susurra: true, letra: 92, pausa: 0.6 });
```

**31. Con todo el cuerpo.** Se infla, se pone colorado, larga vapor y se desinfla. Un cambio de `siente` ya mueve el cuerpo solo (el sorprendido se estira, el triste se hunde, el enojado se ensancha); esto es para el momento grande.
```js
const c = e.pone(caja, { x: 504, y: 1560, escala: 1.8, siente: 'nervioso' }); e.camara.pon({ y: 1080, zoom: 1.15 });
c.va({ escalaX: 1.24, escalaY: 1.12 }, { en: 0.3, dura: 1, curva: 'sale' }).sePone('colorado', { sube: true, en: 0.3, dura: 1 }).tiembla({ en: 0.9, dura: 0.6, fuerza: 9 });
e.sonido('redoble', { en: 0.13, volumen: 0.6 }).particulas('vapor', { x: 504, y: 700, en: 1.3, dura: 0.9 });
c.va({ escalaX: 0.9, escalaY: 0.8 }, { en: 1.6, dura: 0.14 }).siente('resignado', { en: 1.6 }).sePone('normal', { en: 1.6, dura: 0.4 });
c.va({ escalaX: 1, escalaY: 1 }, { en: 1.9, dura: 0.5, curva: 'rebote' });
e.luego(2.6);
```

**32. Que pregunte él.** El cierre no tiene por qué ser una placa: el personaje sigue en su lugar, pregunta mirando a cámara y al lado se escribe qué contestar. El nombre ya está en el cartel del local; la dirección y el horario van en el texto de la publicación. Es la primera opción para cerrar: en las pruebas, la placa aparte fue lo que más nota bajó.
```js
e.decorado('salon', { rotulo: 'Lola', rotuloY: 770, ventana: false }); // el cartel, a la altura del plano
e.camara.pon({ y: 1268, zoom: 1.3 });
const a = e.pone(ana, { x: 512, y: 1690, escala: 0.98, siente: 'resignado', pose: 'jarra' });
a.dice('¿Qué gusto no pide *nadie*?', { queda: 0.4, lugar: 'arriba' });
a.mira('arriba');
const en = e.ahora + 0.25; // cuando el globo ya se fue
e.comentario('Sambayón', { en, y: 680, espera: false }); // donde estaba el globo: una cosa para leer por vez
a.siente('feliz', { en: en + 1.3 }).pose('arriba', { en: en + 1.3 }).mira('frente', { en: en + 1.3 });
```
Si además hay que mostrar por dónde pedir, `e.firma({ nombre: 'Lola', dato: 'WhatsApp 11 0000-0000', en: 1 })` sin `texto` pone el nombre y el dato arriba, sobre la misma escena.

**33. Fiesta.** Todos bailan con la música, cada uno para su lado, y al del medio se le corta. El que se queda quieto cuenta más que los que se mueven.
```js
e.decorado('lunares'); e.musica('cumbia');
e.pone(ana, { x: 250, y: 1750, escala: 1.5, siente: 'feliz', pose: 'arriba' }).baila();
e.pone(caro, { x: 820, y: 1750, escala: 1.5, siente: 'feliz', pose: 'victoria' }).baila();
const b = e.pone(beto, { x: 540, y: 1330, escala: 1.15, siente: 'contento', capa: 12, piernas: true }).baila({ dura: 1.6 });
b.siente('triste', { en: 1.8 });
e.silencio({ en: 2.4 });
e.corteA(b, { en: 2.4, zoom: 1.7 });
e.luego(3.2);
```

## Errores de dirección

- **La firma rompe el clima**: el personaje termina derrotado y en la placa aparece radiante. Que llegue con la cara del final y, si se puede, que la pregunta la haga él (receta 32).
- **El objeto del remate, chiquito**: el número, el papel o el vaso que cierra el chiste va más grande y más derecho que la primera vez que se vio.
- **Todos quietos mirando al frente**: parece una lámina. Que siempre haya uno mirando a otro.
- **Todos con la misma cara**: a cada uno, otros ojos (`ojos: 'juntos'`), otro accesorio, otro tamaño y otra voz. Se tienen que reconocer en la grilla, chiquitos.
- **Actuar solo con los ojos**: en un celular, una ceja no se ve. Lo que le pasa al protagonista se tiene que notar en todo el cuerpo: se infla, retrocede, se achica, tiembla (recetas 15, 23 y 31).
- **Cámara que no para**: un movimiento por escena alcanza. Si todo se mueve, nada importa.
- **Cámara que no va nunca**: cinco escenas con el mismo encuadre parecen una sola, larga, aunque cambien las caras. Volvé a la lista de planos.
- **Todas las palabras destacadas**: `*así*` va en una por frase, la que cambia el sentido.
- **Efectos en cada gesto**: el motor ya suena en carteles, saltos y transiciones. Agregá solo los que cuentan algo.
- **Caras tapadas por un mueble o por la mano**: cuando alguien habla, se le tiene que ver la boca. Subilo, acercá la cámara en vez de agrandarlo, o cambiale la pose. La revisión lo avisa.
- **Gente cortada en el aire**: una `persona` es de la cintura para arriba. Que le tape el corte un mueble o el borde de la pantalla, o dale `piernas: true`. La revisión lo avisa.
- **Alguien se esfuma en el corte**: si en un plano rodeaban al protagonista, en el siguiente tienen que seguir ahí o irse a la vista. Un plano corto los puede dejar afuera; uno abierto, no.
- **Primer plano con la pared pelada**: que atrás quede algo del lugar, aunque salga cortado (un estante, la pizarra, la lámpara). Si no, podría ser cualquier local.
- **Decorado vacío y actor chico**: si hay un solo personaje, fondo liso (`e.fondo('#7cc6b0')`), `rayos` o `lunares`, y grande.
