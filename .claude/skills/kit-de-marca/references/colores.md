# Colores: qué hace cada uno y cómo elegirlos

Índice: los cinco roles · de dónde sacarlos · casos difíciles · el logo que se pierde · cambiar uno a mano · local, guarda y frente · por qué esos mínimos

## Los cinco roles

Los videos no usan "el azul de la marca": usan cinco puestos, y cada color va a uno.

| Rol | Dónde se ve | Tiene que cumplir |
|---|---|---|
| `tinta` | letra de globos y placas, y el contorno de todos los dibujos | contraste de 7 o más con `papel` |
| `papel` | fondo de globos y placas, letra de los títulos | ser el más claro |
| `acento` | la palabra que resalta en globos, placas y subtítulos | 3 o más con `papel`, y no confundirse con la tinta |
| `acento2` | fondo del remate y palabra que resalta en los títulos | 4,5 o más con `tinta`, y despegarse de `fondo` |
| `fondo` | portadas y cierres | 4,5 o más con `papel` |

El color por el que reconocen al local va en `fondo`, tal cual, si aguanta letra clara encima. Un pastel, un amarillo o un naranja no la aguantan: quedan como son en el mostrador, el toldo y los remates, y en portadas va el oscuro de la marca o, si no tiene, uno más fuerte que sale del mismo color. La `tinta` no es negro: es ese color muy oscurecido, así los contornos no parecen de otra marca.

`colores.mjs` hace este reparto y dice de dónde salió cada uno. "Tal cual está en la marca" es exacto. "Más oscuro, para que se lea" es un ajuste. **"Propuesto: no sale de la marca" lo puso `colores.mjs`**: mostralo como propuesta, no como dato.

## De dónde sacarlos

De mejor a peor: códigos de un manual, logo original, web (los códigos están en la hoja de estilos), foto del cartel, captura de Instagram.

- **Logo**: `node "${CLAUDE_SKILL_DIR}/scripts/colores.mjs" logo.png`
- **Códigos**, el más importante primero y siempre entre comillas, porque `#` suelto corta el comando: `node "${CLAUDE_SKILL_DIR}/scripts/colores.mjs" "#1f5fa8,#ffc83d,#ffffff"`
- **Foto o captura**, mirando solo el cartel o la foto de perfil: `node "${CLAUDE_SKILL_DIR}/scripts/colores.mjs" frente.jpg --zona "11,8,76,24"`. Son porcentajes de la imagen: desde la izquierda, desde arriba, ancho y alto. Sin `--zona` se meten la vereda, el cielo y los botones de la aplicación.

El blanco y lo transparente no cuentan. Si el logo es blanco, sacá los colores de donde esté apoyado: el cartel, la bolsa, el delantal.

## Casos difíciles

| Qué pasa | Qué hacer |
|---|---|
| Un solo color, y oscuro | Sale propuesto un amarillo para `acento2`. Buscá un segundo color real en el delantal, los vasos o los azulejos y pasalo con `--acento2 "#..."` |
| Logo en blanco y negro | El color de la marca es el del local: sacalo de la foto del frente, no del logo. Si el logo es blanco, después ponele una placa |
| Todo pastel | Quedan como son en el local y en los remates. Para letra y portadas salen más fuertes, si no, no se leen. Mirá en la lámina si todavía parecen ellos |
| Amarillo o naranja como color principal | No se lee como letra sobre claro. Va al mostrador, al toldo y a los remates, que es donde más luce |
| Rojo y verde juntos | Uno encima del otro vibran. Dejá uno en `fondo` y el otro en `acento`, nunca en `acento2` |
| Muchos colores | Quedate con los dos que nombra la gente: "la del cartel rojo" |
| El logo dice una cosa y el local otra | Preguntá con las dos opciones a la vista. Suele mandar el cartel, que es lo que ven en la calle |
| La foto es de noche o con sombra | Pedí una de día. Mientras tanto, anotá en "Qué falta" que los colores son aproximados |

## El logo que se pierde

Pasa seguido, porque `fondo` suele ser el color del logo. `revisar-marca.mjs` mide dónde se borra, entero o una palabra, y la lámina lo muestra sobre claro y sobre oscuro. En los vasos y la bolsa va siempre sobre claro; en los cierres, sobre `fondo` o `acento2`.

- **Lo que sirve en todos lados es una placa**, un rectángulo redondeado detrás del logo: `node "${CLAUDE_SKILL_DIR}/scripts/nueva-marca.mjs" --actualizar --logo marca/logo.png --placa`. Usa el color del kit que deja ver más logo. Para otro: `--placa "#1f5fa8"`. Queda dentro de `logo.png`: si después cambian los colores, rehacela desde el archivo original.
- **Si no quieren placa**, pedí la versión en blanco (o la oscura, si el logo es claro). Mientras llega, en `mini-historias` el cierre puede ir claro, `e.decorado('rayos', { color: 'var(--papel)' })`, y en `editar-clips` va sin logo: `"logo": false` adentro de `cierre`. Anotalo en `marca.md`.

## Cambiar uno a mano

`node "${CLAUDE_SKILL_DIR}/scripts/colores.mjs" logo.png --acento "#c0392b" --guardar` fija ese y acomoda los demás. Sirve igual con `--tinta`, `--papel`, `--acento2` y `--fondo`, y con los del local dibujado: `--mueble`, `--pared`, `--zocalo` y `--piso`. Fijá todos en el mismo comando, porque los que no nombres se vuelven a calcular. Lo que había queda en `marca/marca-anterior.json`.

Para saber el código de algo que está en una foto, corré `colores.mjs` con esa foto y `--zona` apuntando ahí: es el primero de la paleta.

Si editaste los códigos directo en `marca.json`, corré `node "${CLAUDE_SKILL_DIR}/scripts/colores.mjs" --decorado` para que el local dibujado los siga.

Cuando sale MAL y el color es "el de ellos", no lo cambies en silencio. Decilo así: "Tu naranja se lee bien de fondo, pero como letra se pierde en un celular al sol. Lo oscurecí apenas para las palabras; en el resto va igual".

## Local, guarda y frente

- El local dibujado sale solo de los colores de la marca, y la tarde y la noche salen de ahí. Si el de verdad tiene algo muy reconocible, como azulejos verdes, fijalo: `--zocalo "#7fb89a"`.
- `mueble` es el que más superficie ocupa: mostrador, toldo y vasos. Si en el local son de colores distintos, va el que se ve desde la calle.
- La guarda sale de algo que ya existe: el vaso, la bolsa, los azulejos, el delantal. Rayas para un toldo, rombos para un piso damero, lunares para un vaso, ondas para algo de agua o de helado. Si no hay nada, `ninguno`: una guarda ajena se nota más que su falta.
- `toldo` o `ventanal`, el que se parezca al frente de verdad.

## Por qué esos mínimos

El contraste se mide como en las pautas de accesibilidad web (WCAG), que piden 3 para letra grande, 4,5 para letra común y 7 para el nivel más exigente. Acá se usa 7 en los diálogos porque el video se ve en la calle, con brillo bajo y comprimido por WhatsApp.

El número no ve todo. Dos colores pueden cumplir y quedar feos: por eso la lámina se mira.
