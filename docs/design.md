# Diseño

Sistema visual de Setpoint: **Última luz** ([decisión 105](decisiones/105-sistema-visual-ultima-luz.md)). Esta es la fuente de verdad para todo lo que se dibuje en la web y en la app: si algo no está acá, se resuelve con los tokens y componentes que sí están, no inventando uno nuevo.

El sistema está dibujado en el artifact **Última luz v2** (la landing, el Tablero, Cargar resultado y Cuándo juego). Las pantallas de referencia de cada flujo están en [pantallas/](pantallas/README.md) y en el canvas **SetPoint — Verde pelota**, con el sistema anterior: de ahí se toma la estructura de cada pantalla, no los colores.

---

## 1. Los dos contextos de uso

Todo el sistema sale de que hay dos personas usando esto en situaciones opuestas.

| | Organizador | Jugador |
|---|---|---|
| Dónde | Escritorio | Celular |
| Cuándo | Sentado, con tiempo, muchas veces de noche | Parado afuera del club, al sol, antes de jugar |
| Qué necesita | Densidad y escaneo: 78 partidos, 8 zonas, tablas | Una sola cosa por pantalla, tipografía grande, contraste alto |
| Trabajo principal | "Qué partidos faltan y a quién apurar" | "Cuándo juego, contra quién y dónde" |

**Es el mismo sistema con dos densidades, no dos diseños.** Los mismos colores, la misma tipografía, los mismos componentes; cambian las escalas.

---

## 2. Principios

1. **La atmósfera vive en un solo lugar.** El club de noche, cuando se prenden las luces, pintado y enmarcado, está en el hero de la landing y en ningún otro lado. El producto es claro, sobrio y denso: fondo blanco (`papel`) en las pantallas del organizador y niebla en las públicas, tarjetas papel, bordes de 1px. Arriba, una banda `noche-900` marca de quién es la pantalla: la barra del organizador y, en las páginas públicas, la banda del circuito ([decisión 158](decisiones/158-banda-del-circuito.md)). Es una superficie lisa, sin pintura ni textura: la atmósfera sigue siendo solo de la landing.
2. **El color dice un estado, no decora.** La lona, en lima, es lo ganado, lo que clasifica y lo que se cobra. El azul es "con fecha" y "en curso", el amarillo "en preparación", el rojo "vencido", el ámbar y el petróleo los dos cuadros. La lona es el mismo lima del logo ([decisión 173](decisiones/173-la-lona-pasa-a-lima.md)). La acción no lleva color: el botón principal va en tinta, en el noche de la barra. Si un color aparece por adorno, algo está mal.
3. **Un objeto gráfico, repetido.** La barra de marcas es la misma en el tablero, en la landing, en el inicio y en el cupo de inscripciones, y es también el logo. La matriz de zona es la misma para el jugador y para el organizador. Nadie tiene que aprender dos lenguajes.
4. **El número se lee antes que la etiqueta.** Todo dato numérico va en mono y con más peso visual que su rótulo.
5. **Decir qué va a pasar antes de que pase.** Antes de guardar un resultado, la pantalla dice quién queda primero y quién va al cuadro consuelo. Antes de pagar, dice que el lugar se reserva 15 minutos.
6. **Bordes, no sombras.** En el producto, la jerarquía la dan el borde de 1px, la superficie noche y el espacio. La única sombra del sistema es la del demo de la landing, que se apoya sobre la pintura.
7. **Sentence case siempre.** Ni títulos ni botones ni etiquetas en mayúsculas. Los rótulos chicos (`pg`, `sets`, `zona D`) van en minúscula, en Instrument Sans 12,5 px, peso 500, `noche`; el mono es solo para cifras ([decisión 123](decisiones/123-inicio-en-noche-y-rotulos-sin-mono.md)).

---

## 3. Color

### Tokens

| Token | Hex | Para qué |
|---|---|---|
| `noche-900` | `#0B1220` | El fondo de la landing, la barra del organizador, el botón principal y el ícono de la app |
| `noche` | `#101A2C` | Texto principal, tarjeta noche |
| `noche-2` | `#1A2740` | Ítem activo de la navegación y celdas sobre noche |
| `borde-noche` | `#2E3D5A` | Bordes y separadores sobre noche |
| `pizarra-700` | `#3B4659` | Texto secundario sobre papel |
| `pizarra-500` | `#4A5468` | Rótulos, texto de apoyo, marca punteada |
| `pizarra-450` | `#586275` | Texto atenuado sobre fondos claros: perdedor en una tabla, ceros, totales, rótulos y placeholders. 6,14:1 sobre papel, 5,63:1 sobre niebla ([decisión 153](decisiones/153-texto-atenuado-con-contraste.md)) |
| `pizarra-400` | `#9AA5B8` | Texto sobre noche y lo que no es texto (bordes, puntos, íconos). **Nunca como texto sobre un fondo claro: da 2,49:1** |
| `borde-campo` | `#878FA1` | Borde de campo de formulario y de las celdas de la grilla de sets |
| `linea` | `#D8DCE5` | Borde de tarjeta y separador |
| `linea-suave` | `#ECEEF3` | Separador entre filas de tabla, hover del secundario |
| `niebla` | `#F4F5F8` | Fondo de las páginas públicas, encabezado de tabla, pie de tarjeta |
| `papel` | `#FFFFFF` | Tarjetas, tablas, campos y botones secundarios. El texto sobre noche es blanco, el mismo valor |
| `cal` | `#E9E2D6` | Texto de la bajada sobre la pintura y sobre `noche-900` |
| `lona` | `#CDF546` | Lima. Relleno de progreso y marcadores, con texto noche encima; marcas sobre noche |
| `lona-borde` | `#CDF546` | Anillo del partido elegido, junto a su borde noche |
| `lona-fondo` | `#F0FCC8` | Lima claro. Celda ganada, chip "nueva", fila tuya |
| `lona-texto` | `#101A2C` | La lona como texto o punto sobre papel (clasifica, pagada, ganador): va en noche, porque el lima sobre blanco no se lee |
| `pelota` | `#CDF546` | La barra levantada del logo sobre noche y una pelota dibujada. Es el mismo valor que `lona` |
| `azul` | `#3567D6` | Marca "con fecha" o "en curso" |
| `azul-texto` | `#2A55BC` | Chip de fecha |
| `azul-fondo` | `#E5EDFE` | Fondo del chip de fecha, columna En juego |
| `azul-borde` | `#8DAAEC` | Borde de la columna En juego |
| `amarillo` | `#B7801F` | Marca de "en preparación" |
| `amarillo-fondo` | `#FDF7E6` | Sin uso en el inicio desde la decisión 123 |
| `amarillo-borde` | `#E6CF94` | Su borde |
| `amarillo-claro` | `#D9A441` | Marca de la columna En preparación, sobre noche |
| `azul-claro` | `#6F97F0` | Marca de la columna En juego, sobre noche |
| `rojo` | `#E5484D` | Solo vencimientos. Marcas y rellenos |
| `rojo-texto` | `#C62A2F` | El mismo rojo para texto (el otro no llega a 4.5:1) |
| `rojo-fondo` | `#FEF6F6` | Fondo de fila o tarjeta vencida |
| `rojo-linea` | `#F3D3D4` | Borde de lo anterior |
| `ambar` | `#8F5200` | Chip del cuadro principal |
| `ambar-fondo` | `#FDF3E3` | Su fondo |
| `petroleo` | `#0F6170` | Chip del cuadro consuelo |
| `petroleo-fondo` | `#E5F4F6` | Su fondo |

### Reglas

- **El lima no es texto sobre claro.** Sobre papel da 1,25:1. Va como relleno, con texto noche encima, o sobre noche; como texto o punto sobre papel, la lona va en noche ([decisión 173](decisiones/173-la-lona-pasa-a-lima.md)).
- **La lona tiene dos caras.** Como relleno de una marca (`lona`, lima) lleva texto `noche-900` encima (14,94:1). Como texto o punto sobre papel va `lona-texto`, que es noche (17,41:1). Sobre noche, un punto o una barra van en `lona` (13,89:1). Una marca lima sobre papel se distingue por el tono, pero no llega al 3:1 de un gráfico: si tiene que leerse sola, lleva texto o borde noche.
- **El botón principal es `noche-900` con texto blanco** (18,72:1), el mismo noche de la barra: el color queda para los estados. Sobre una superficie noche va dado vuelta, `papel` con texto `noche-900` ([decisión 115](decisiones/115-boton-principal-noche.md)).
- **El inicio es una línea de etapas** sobre el fondo blanco: una fila por torneo con las cinco estaciones (Inscripción, Sorteo, Zonas, Cuadros y Cierre), lo hecho como un punto `noche` con su cifra y la etapa actual con un anillo de su color y la barra de marcas de lo que está pasando. Debajo va el panel *El circuito*: esta semana, jugadores, ranking y cobros. En el celular cada fila es una tarjeta. El inicio va un escalón más grande que las demás pantallas: rótulos de 14 px y cabecera de la línea de 15, en lugar de 12,5 ([decisión 193](decisiones/193-el-inicio-como-linea-de-etapas.md), que reemplaza las columnas noche de la 123).
- **El rojo solo significa vencimiento.** No se usa para "error de formulario" ni para eliminar. Un partido que venció sin jugarse es lo único urgente del sistema.
- **La derrota se dibuja en pizarra, no en rojo.** En tablas y matrices, el ganador va en `noche` con peso 600 y el perdedor en `pizarra-450`.
- **Sobre noche, los números van en blanco.** El lima de antes sobre las tarjetas oscuras pasa a blanco: la fecha del próximo partido, los puntos propios, la conciliación.
- **Contrastes verificados:** `noche` sobre `niebla` 15,97:1 y sobre papel 17,41:1. `pizarra-500` sobre papel 7,61:1. `pizarra-450` sobre papel 6,14:1, sobre niebla 5,63:1 y sobre `cal` 4,77:1. `amarillo-claro`, `lona`, `azul-claro` y `pizarra-400` sobre noche, 6,9:1, 13,89:1, 5,3:1 y 7,00:1. `noche` sobre `lona-fondo` 16,14:1. `pizarra-400` sobre noche 7,00:1. Blanco sobre `noche-2` 14,91:1. `cal` sobre `noche-900` 14,55:1. `azul-texto` sobre `azul-fondo` 5,72:1. `rojo-texto` sobre `rojo-fondo` 5,23:1. `ambar` y `petroleo` sobre sus fondos, 5,66:1 y 6,28:1. `borde-campo` sobre papel 3,2:1, el mínimo para el borde de un control. Las etiquetas de etapa: blanco sobre `azul` 5,17:1, `noche-900` sobre `amarillo-claro` 8,32:1, `pizarra-700` sobre `linea-suave` 8,2:1 y el borde punteado `amarillo` sobre papel 3,43:1.

---

## 4. Tipografía

Cuatro familias, de Google Fonts, cada una con un solo rol:

```html
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&family=Funnel+Display:wght@600&family=Newsreader:opsz,wght@6..72,500&display=swap" rel="stylesheet">
```

- **Funnel Display 600** (`font-display`) — títulos de página del producto y de la landing, el nombre del rival en la tarjeta del próximo partido, el partido que se está cargando. Tracking −0.02em.
- **Newsreader 500** (`font-serif`) — **solo el titular del hero de la landing**, con `opsz` 72 y tracking −0.028em. Es la única frase que vende una emoción; en el producto parecía el título de un documento.
- **Instrument Sans** (`font-sans`) — interfaz, nombres, títulos de sección, copy. Pesos 400 / 500 / 600.
- **Geist Mono** (`font-mono`) — **solo cifras**: marcadores, puntos, plazos, horarios, importes, fechas cortas, contadores y códigos. Los rótulos, metadatos, migas, chips y encabezados de tabla son texto y van en Instrument Sans 12,5 px, peso 500, `noche`; un metadato secundario de una fila va en `pizarra-500`, 13 px, peso 400 ([decisión 123](decisiones/123-inicio-en-noche-y-rotulos-sin-mono.md)). Un texto que mezcla palabras y cifras ("sáb 21 · 10:00", "quedan 8 días") lleva en mono solo las cifras: `ConCifras` las separa. Siempre con `font-variant-numeric: tabular-nums`.

```css
.mono {
  font-family: "Geist Mono", ui-monospace, "SF Mono", Consolas, monospace;
  font-variant-numeric: tabular-nums;
}
```

El mono es lo que da el acabado de producto y lo que hace que las tablas queden alineadas sin trabajo extra.

### Escala móvil (390 de ancho)

| Uso | Tamaño | Familia y peso | Tracking |
|---|---|---|---|
| Título de pantalla | 26–30 | Display 600 | −0.02em |
| Nombre del rival | 34 | Display 600 | −0.02em |
| Título de sección | 20 | Sans 600 | −0.01em |
| Dato principal (nombre en lista) | 17–19 | Sans 500 | — |
| Cuerpo | 16–17 | Sans 400 | — |
| Rótulo | 15 | Sans 500 | — |
| Mono grande (puntos, marcador, fecha) | 24–52 | Mono 500 | −0.02 a −0.04em |
| Mono chico (fecha, cifras de un rótulo) | 15 | Mono 400/500 | — |

**Piso duro: 15px.** Ningún texto baja de ahí en móvil, y los datos van de 17 para arriba. Las pantallas de referencia del jugador tienen rótulos de 10 a 14: al implementarlas suben a 15. Si algo no entra, se reorganiza, como los casilleros del ranking, que van sin el año.

### Escala escritorio (1280)

| Uso | Tamaño | Familia y peso |
|---|---|---|
| Título de página | 28 | Display 600 |
| Título de sección | 15–20 | Sans 600 |
| Fila de tabla | 14–15 | Sans 400/500/600 |
| Rótulo de columna | 12,5 | Sans 500, `noche` |
| Cuerpo / ayuda | 13–15 | Sans 400 |

### Landing

| Uso | Tamaño | Familia y peso |
|---|---|---|
| Titular del hero | 36 en el celular, hasta 68 | Serif 500 |
| Bajada del hero | 16–19, en `cal` | Sans 400 |
| Título de sección | 30–40 | Display 600 |

---

## 5. Medidas

| | Móvil | Escritorio |
|---|---|---|
| Alto de toque / botón principal | **56** | 40–48 |
| Botón secundario | 52 | 32–40 |
| Alto de fila de lista | 52–60 | 38 (denso) / 52–64 (con acción) |
| Padding lateral de pantalla | 16–18 | 28 |
| Separación entre bloques | 16–22 | 16–24 |

**Radios:** 999 para las píldoras de estado (`--r-chip`) · **8** para botones, campos y chips de filtro (`rounded-control`) · **12** para tarjetas y tablas (`rounded-tarjeta`) · **20** para la tarjeta noche, el modal y el marco del hero (`rounded-superficie`).

**Bordes:** 1px `linea` por defecto. 2px `noche` para el campo enfocado y para el partido destacado. En el producto nunca hay sombras.

---

## 6. Componentes

### Logo

Las marcas de una zona: tres barras de partido jugado y la cuarta, levantada, que es el set point ([decisión 104](decisiones/104-logo-marcas.md), con el dibujo de la [105](decisiones/105-sistema-visual-ultima-luz.md)). Al lado, "Setpoint" en Display 600 con tracking −0.02em. Así se escribe la marca en todo texto, con una sola mayúscula ([decisión 108](decisiones/108-la-marca-se-escribe-setpoint.md)). El ícono es un poco más alto que las mayúsculas (1,1em): 18px de texto en el producto y 24 en la landing.

- **Sobre noche:** las barras en blanco y la levantada en `pelota`.
- **Sobre claro:** todas las barras en `noche`, también la levantada, porque el lima no se ve sobre papel ([decisión 173](decisiones/173-la-lona-pasa-a-lima.md)).
- **Ícono** (favicon, app): un cuadrado `noche-900` con radio 14/64 y la marca adentro, con la versión sobre noche. En el ícono adaptable de Android la marca va a dos tercios, por el recorte del sistema.
- **Splash de la app:** fondo `noche-900` y la marca sola, sin recuadro, en la versión sobre noche ([decisión 107](decisiones/107-splash-en-noche.md)). Las marcas se mueven como el logo de la web con el mouse encima, una vuelta cada 1,2 s hasta que la app está lista, y después se desvanece; quietas con "reducir movimiento" ([decisión 200](decisiones/200-el-splash-con-el-logo-animado.md)).
- **Al pasar el mouse**, el set point recorre la zona: el acento arranca en la primera barra, la levanta y pasa a la siguiente, hasta volver a la última, en un segundo. Corre completa aunque el mouse se vaya enseguida, y no vuelve a arrancar hasta terminar. Responde a una acción, como toda animación fuera del demo de la landing, y con "reducir movimiento" no se mueve.

En la app es el mismo dibujo, con cuatro `View` para no sumar `react-native-svg` por un logo, y sin la palabra: va al lado del nombre del circuito. Las páginas públicas de la web llevan el logo sobre noche, en la banda del circuito, con una raya y el nombre del circuito al lado ([decisión 158](decisiones/158-banda-del-circuito.md)); el logo es un link al Inicio de quien administra o, sin sesión, a la landing ([decisión 157](decisiones/157-el-logo-en-las-paginas-publicas.md)), y el nombre del circuito, a su página, salvo durante la inscripción y el pago ([decisión 226](decisiones/226-la-pagina-del-circuito.md)). En la página del circuito el nombre no va en la banda: es el título, en Funnel Display de 60 (38 en el celular). Su única tarjeta noche es el tablero de campeones: un renglón por torneo, con el nombre de quien ganó en Funnel Display de 32 y el del último en 52.

### Encabezado del organizador

Franja `noche-900` de 56 de alto, el mismo noche que rodea la landing: el logo, la organización en `pizarra-400` y, a la derecha, el menú. Debajo va el fondo blanco de la página, con el encabezado del inicio y la franja del torneo sin bandas propias ([decisión 123](decisiones/123-inicio-en-noche-y-rotulos-sin-mono.md)). Ítem activo con fondo `noche-2` y texto blanco; los demás en `pizarra-400`, blancos con el mouse encima. **Queda fija arriba al bajar**, en todas las pantallas del organizador; los paneles laterales fijos van debajo de ella ([decisión 149](decisiones/149-encabezado-fijo.md)).

**El círculo de las iniciales abre el menú de la cuenta**, y no hay "Salir" en la barra ([decisión 178](decisiones/178-menu-de-la-cuenta-en-las-iniciales.md)). El menú baja alineado a la derecha, sobre papel con borde `linea`, radio 12 y sin sombra, como el de las filas del padrón: "Cambiar la contraseña", que abre su modal ([decisión 162](decisiones/162-cambiar-la-contrasena-desde-las-iniciales.md)), y "Cerrar sesión", en filas de 14 con su ícono en `pizarra-500` (candado y puerta), que con el mouse o el teclado pasan a `niebla`. Se cierra con un clic afuera o con Escape. Con el mouse, su borde pasa a `pizarra-400`; con el teclado, el anillo blanco de todo lo que va sobre noche.

**Debajo de 768 px** no entra en una fila: el menú y la cuenta van en un panel ([decisión 109](decisiones/109-menu-del-organizador-en-el-celular.md)) que abren tres líneas en blanco, sin borde y con un toque de 44; abierto, se vuelven una X en el mismo lugar ([decisión 219](decisiones/219-iconos-en-los-botones.md)). El panel baja en `noche-900`, sin borde que lo separe de la franja, con las secciones en filas de 48 (el fondo `noche-2` del activo abraza la palabra, como en la compu, y la fila entera se toca) y, abajo de una línea, "Cambiar la contraseña" y "Cerrar sesión" en filas iguales a las de las secciones, con su ícono (decisión 178). Detrás va el velo del modal de confirmación, y se cierra con Escape, tocando el velo o al elegir una sección.

### Botones

| Variante | Fondo | Texto | Cuándo |
|---|---|---|---|
| Principal | `noche-900` | blanco | La acción principal de cada lugar, del jugador o del organizador: pagar, escribirle al rival, guardar, publicar, cargar resultado |
| Principal sobre noche | `papel` | `noche-900` | La misma acción sobre una superficie noche: "Crear mi circuito" en la landing, el sorteo en pantalla y las tarjetas noche de la app |
| Secundario | `papel` + borde 1px `linea` | `noche` | Todo lo demás |
| Sobre noche | transparente + borde `borde-noche` | blanco | Acción alternativa dentro de una tarjeta noche |
| Suave | transparente, sin borde | `pizarra-500` | Solo para un ícono que acompaña: el engranaje de la franja, Más y quitar un renglón |

**Solo ícono, ícono con texto o solo texto** ([decisión 219](decisiones/219-iconos-en-los-botones.md)). Va solo el ícono cuando la acción se repite, se deshace o solo navega, y su dibujo es conocido: copiar link, compartir, editar el torneo. Van los dos en las opciones de un menú y donde hay que decir qué link se copia. Va solo el texto en lo que no se deshace, en la acción principal de la pantalla y en lo que cambia de una fila a otra.

Un botón de solo ícono mide 44 de lado, con un dibujo de 18 a 20, y dice su nombre en una etiqueta de 13 con radio de control que aparece al pasar el mouse o al llegar con el teclado: `noche` con texto blanco, o `papel` con texto `noche` sobre noche. Va debajo del botón, o arriba si la tarjeta la cortaría. Al copiar un link, los eslabones pasan a un tilde y la etiqueta queda a la vista 2 segundos con "Copiado", también en el celular.

Agregar un elemento a una lista (contacto, categoría, torneo del calendario, club, cancha) usa siempre el botón secundario, sin "+" y con el texto "Agregar" más lo que se agrega: "Agregar cancha". Una lista crece hacia abajo y el secundario es el botón de "todo lo demás"; un chip punteado no es una variante de botón.

Un link que tiene que verse como botón usa `BotonLink`, que toma las clases de `Boton`: navegar es un link, así se abre en otra pestaña.

Nunca hay flechas pegadas al texto del botón. El texto dice la acción completa: "Anotar y avisarle a Pablo", no "Continuar".

**Estados en la web.** Con el mouse, el principal pasa a `pizarra-700` (9,52:1), el principal sobre noche, el secundario y el suave toman `linea-suave`. Al apretar, el botón se achica apenas. Con el teclado, un anillo `noche` de 2px separado 2px del borde: es un outline, no una sombra. Deshabilitado, opacidad 40% y sin reacción.

### Chips

Dos objetos distintos:

- **Chip de filtro u opción** (zona A, Campeonato, "Fue walkover"): rectángulo de radio 8 y alto 34, borde 1px `linea`, fondo `papel`, texto `pizarra-700`. Activo: fondo `noche`, texto blanco 600; el número que lleva al lado va en mono.
- **Píldora de estado** (radio 999, alto 24, 12; la fecha en mono): `sáb 21 nov · 10:00` en `azul-fondo` con `azul-texto`; `sin fecha` con un contorno punteado 1,5px `pizarra-500`; `principal` en `ambar-fondo` con `ambar`; `consuelo` en `petroleo-fondo` con `petroleo`.

### Pestañas del torneo

Solo en las pantallas de un torneo ([decisión 095](decisiones/095-navegacion-del-torneo.md)).

**Desde 768, una columna** noche (`noche-900`) fija a la izquierda, debajo del encabezado, de 64 px, con un ícono por pantalla y un toque de 44 ([decisión 177](decisiones/177-las-pestanas-del-torneo-en-una-columna.md)). Al acercar el mouse o llegar con Tab se abre a 232 por encima del contenido, sin correrlo, y muestra los nombres en 14. Actual: fondo `noche-2`, texto `papel` 600, ícono `lona` y una rayita de 3px `lona` al borde. Disponible: `pizarra-400`. Apagada: `pizarra-500`, y al tocarla, la línea debajo de la franja dice por qué. La página deja 64 a la izquierda para la columna, y el encabezado sigue de borde a borde.

**Debajo de 768, pestañas** en la franja, debajo del encabezado del organizador. La franja va sobre el fondo blanco de la página, con borde inferior `linea`. Texto de 15, alto 40–44. Activa: `noche`, peso 600 y subrayado de 2px `noche`. Disponible: `pizarra-700`, peso 500. Apagada: `pizarra-400`, y al tocarla, una línea debajo de la franja dice por qué. Son distintas de los chips a propósito: los chips filtran dentro de una pantalla (Confirmados, Reservando), las pestañas cambian de pantalla.

**En el celular**, debajo de 640, las cinco no entran en una fila y van en una grilla de tres columnas: Inscripciones, Zonas y Tablero arriba; Resultados y Cierre abajo ([decisión 110](decisiones/110-pestanas-del-torneo-en-el-celular.md)). Cada pestaña ocupa su celda, sin margen y con el texto centrado, para que el subrayado quede debajo de la palabra, y la fila de arriba lleva una línea de base `linea-suave`.

### Migas de pan

En las pantallas internas de la organización, las que no están en el menú: las del torneo, *Editar el torneo* e *Importar planilla* y *Revisar vinculación* en el padrón ([decisión 100](decisiones/100-migas-de-pan.md)). Una línea arriba del título: los niveles de arriba como links `pizarra-500` (`noche` al pasar), separados por el chevron del set en `pizarra-400`, y el último, donde se está, sin link en `pizarra-700`. Texto de 14; en la franja del torneo, la última miga es el nombre del torneo en `noche` con peso 500. Cada miga lleva siempre al mismo lugar, nunca "atrás" en el historial.

### Campos

Alto 56 en móvil y 48 en escritorio, radio 8, fondo `papel`, borde 1px `borde-campo`. El campo activo lleva borde 2px `noche`. El valor va en mono si es un número. Una fecha ocupa todo el ancho, con el valor a la izquierda, y vacía, en una pantalla táctil, dice *Elegí el día*: el celular no muestra el *dd/mm/aaaa* de la compu. **Sobre una tarjeta noche** (las pantallas de acceso): relleno `noche-900`, borde `borde-campo`, texto blanco y rótulo `pizarra-400`; el activo y el inválido llevan borde 2px blanco, y el autocompletado del navegador no los pinta de celeste ([decisión 148](decisiones/148-pantallas-de-acceso-con-tarjeta-noche.md)). La grilla de sets de *Cargar resultado* usa el mismo campo, de 56 de alto, con el número en mono 22.

### Subida de archivos

El área de subida de *Importar planilla* es un recuadro `niebla` con borde 1px `linea` y radio 12, y adentro, dibujadas en `pizarra-400`, las planillas que se aceptan: no hay un párrafo que las explique ([decisión 185](decisiones/185-la-subida-muestra-las-planillas.md)). **El borde es sólido**: el punteado es *pendiente* en este sistema. Al arrastrar archivos encima, el borde pasa a 2px `noche` y el fondo a `papel`, como un campo con foco. Con archivos elegidos, el dibujo se reemplaza por una lista de filas de 48 con su tamaño en mono y «Quitar» de 44 de área de toque.

### Final de la importación

El ranking como quedó se muestra con la fila de la planilla a la izquierda, en una columna `linea-suave` con borde derecho `linea` y el número en mono `pizarra-500`: la forma del margen numerado del Excel. En un PDF o un texto pegado se llama «Renglón». Cada jugador lleva un punto de 10 del color de su marca: lima con borde 1px `noche` si es nuevo, porque el lima solo sobre papel no se ve, y `pizarra-450` si ya estaba. No lleva chip «nuevo» en cada fila: con casi todos nuevos, sería confeti ([decisión 208](decisiones/208-el-final-de-la-importacion-se-puede-comprobar.md)).

El de un torneo importado tiene la misma forma: la tarjeta noche, una tabla para comparar con el archivo y lo que sigue al costado, en una columna de 360 desde 1024 px. La tabla de cada zona lleva a la izquierda la columna «Tu PDF», `linea-suave` con borde derecho `linea`, con el puesto que tenía en la planilla en mono `pizarra-500`; si cambia, la celda va en `noche` con el número en blanco, y debajo del nombre dice «en tu PDF, 3.º». Un total del PDF que no coincide va debajo del del sistema, en 12 px `pizarra-500`: «PDF +2». Las zonas se eligen con botones de 36 (44 en el celular): `noche` la elegida y borde `noche` las distintas, que dicen «· distinta». Debajo de la tabla, una línea por diferencia, con lo que dice el PDF en negrita `noche` y el porqué en `pizarra-500` ([decisión 209](decisiones/209-el-final-del-torneo-importado-se-compara-con-el-pdf.md)).

### Interruptor

40×24, bolita de 18. **Prendido:** fondo `lona` (lima) y bolita `noche`. **Apagado:** fondo `pizarra-400` y bolita `papel`. Los dos estados se distinguen de un vistazo sobre papel y sobre niebla, por la bolita, su color y su posición ([decisión 173](decisiones/173-la-lona-pasa-a-lima.md)).

### Tarjeta noche

Fondo `noche`, radio 20, padding 20–22, texto blanco y rótulos en `pizarra-400`. Es el recurso de jerarquía más fuerte del sistema y se usa para **una sola cosa por pantalla**: el próximo partido, el ranking propio, la conciliación, el resumen del torneo, el resumen de una importación. En la tarjeta del próximo partido, el rival va en Display 34, la fecha en mono 26 blanco y el botón principal. En la página en vivo de un torneo terminado es **el marcador de la final**: el campeón y el finalista en Display 600, el campeón en blanco y más grande, y a la derecha una casilla por set con los games, en `lona` los ganados y en `noche-2` los perdidos; al pie, los semifinalistas y el campeón del cuadro consuelo. En el celular el apellido va en su propio renglón, y un nombre largo al lado de tres casillas se achica para no partirse. Un W.O. o un abandono sin sets lo dicen en lugar de las casillas ([decisión 222](decisiones/222-el-torneo-terminado-muestra-quien-gano.md)).

### Pantallas de acceso

*Ingresar*, *Registrar la organización* y *Recuperar la contraseña* llevan la franja del encabezado del organizador, con el logo que lleva a la landing y, a la derecha, la pregunta y el enlace a la otra pantalla; en el celular, solo el enlace. Debajo, la pintura del club de la landing, en un recorte a la medida de la pantalla ([decisión 195](decisiones/195-la-pintura-de-fondo-en-el-acceso.md)), y el formulario en una tarjeta noche con borde `borde-noche` y sombra, al medio de la pantalla, con el botón principal dado vuelta. En el registro, "Lo que sigue" va en papel: la tarjeta noche es la del formulario ([decisión 148](decisiones/148-pantallas-de-acceso-con-tarjeta-noche.md)).

### Barra de marcas

El objeto gráfico central del sistema. Una fila de rectángulos de 2–3px de radio y 18–44 de alto, uno por unidad real (un partido, un lugar del cupo), agrupados con `gap: 3px` y separados en bloques con `gap: 18–20px` cuando hay agrupación.

| Estado | Marca | En el tablero | En las inscripciones |
|---|---|---|---|
| Hecho | `noche` | Jugado | Pagado |
| En curso | `azul` | Con fecha | Reservando |
| Pendiente | contorno punteado 1,5px `pizarra-500` | Sin coordinar | Libre |
| Vencido | `rojo` | Vencido | — |

Un partido de cuadro que espera a los ganadores de la ronda anterior va lleno en `linea`: todavía no tiene estado. Las cuatro clases salen de un solo lugar en el código (`components/marcas.ts`).

Aparece en el tablero (48 partidos en 8 bloques de 6, con la letra de zona debajo y la cuenta `4/6` en mono, y los jugados sobre el total, `32 / 48`, en el encabezado de su tarjeta: [decisión 106](decisiones/106-tablero-sin-panel-del-plazo.md)), en el inicio, en inscripciones (32 lugares) y en la landing. **Es siempre el mismo objeto**, y el logo es una zona de esa barra.

**En el final de una importación** va sobre la tarjeta noche, con una marca por jugador importado y dos estados propios: `lona` (lima) los que entraron nuevos al padrón y `pizarra-400` los que ya estaban, cada grupo con su cuenta debajo. Al llegar desde Importar o Confirmar, las marcas se llenan de izquierda a derecha en poco más de medio segundo; con «reducir movimiento», aparecen quietas ([decisión 208](decisiones/208-el-final-de-la-importacion-se-puede-comprobar.md)). En el final de un torneo importado, la barra vuelve a ser de partidos, en un bloque por zona como en el tablero, con dos estados sobre noche: `papel` el que entró con su resultado y punteada `pizarra-400` el que falta, que sigue siendo *pendiente*. Con más de 8 zonas, en el celular van en cuatro columnas ([decisión 209](decisiones/209-el-final-del-torneo-importado-se-compara-con-el-pdf.md)).

### Matriz de zona

La fase de grupos como todos contra todos. Fila = el jugador, columna = el rival.

- Ganó: fondo `lona-fondo`, marcador en peso 600
- Perdió: marcador en `pizarra-450`
- Con fecha: la fecha corta en mono `pizarra-500`
- Sin coordinar: recuadro punteado 1,5px `pizarra-500`, vacío
- Diagonal: `linea-suave`, sin contenido

En escritorio se le suman columnas de `pg`, `sets` y `games` a la derecha. En móvil se muestra sola y las posiciones van abajo.

### Tabla de posiciones

Fila de 52–60. Punto de 7px a la izquierda del nombre: `lona-texto` si clasifica, `linea` si no. La línea de corte es una regla de 1px `noche` con el texto centrado encima. Debajo de la tabla, **el desempate explicado en palabras**: "Juan Bustos y Raúl Ledesma están igualados en partidos y sets. Desempata games ganados: 23 contra 17."

**El ranking de un torneo terminado** va en una tarjeta `papel` al lado del marcador. El buscador es la primera línea de la tabla: una lupa, el campo sin caja y una X para borrar (también Escape), con la línea de abajo en `noche` al enfocarlo. Cada fila es un botón con el puesto, el nombre, una flecha con cuántos puestos subió (`noche`) o bajó (`pizarra-450`), nunca en rojo, y los puntos: 5 en la compu y 3 en el celular. Debajo, una nota dice qué se está viendo y el botón principal abre el ranking completo. Sin ranking, desde 1024 px y sin buscar, la tarjeta lista por apellido a todos los que jugaron, sin puesto ni puntos, deslizando adentro; en el celular queda solo el buscador. Al elegir a alguien, la tabla muestra hasta dónde llegó y sus partidos, y la tarjeta no cambia de alto en la compu ([decisión 222](decisiones/222-el-torneo-terminado-muestra-quien-gano.md)).

### Cuadro eliminatorio

Columnas por ronda con rótulo en minúscula. Tarjeta de 190×62 con dos filas de 31; el ganador con fondo `lona-fondo` y peso 600. **En las tarjetas va el resultado en sets (2-0, 2-1), no el marcador completo**: es lo que hace legible un cuadro de 16. Las llaves se dibujan con codos de 1px `linea`. La final pendiente del cuadro principal lleva borde 2px `noche` y una franja `lona-fondo` con la fecha y la hora en `lona-texto`; la del consuelo, borde `borde-campo` y franja `linea-suave`. El partido elegido en *Cargar resultado* suma un anillo de 2–3px `lona-borde`. En *Cargar resultado* la carga se abre en un panel `papel` de 460 con borde 1px `noche`, al lado del partido elegido y unido a él por un trazo de 1px `noche`; debajo de 1280 va en el modal de Confirmación ([decisión 172](decisiones/172-la-carga-se-abre-junto-al-partido.md)). Donde hubo un bye no hay partido: el lugar lleva una tarjeta del mismo alto, sin fondo, con el nombre de quien pasa directo en `pizarra-500` y el rótulo "pasa directo a semis" en `pizarra-400` ([decisión 083](decisiones/083-el-bye-se-ve-en-el-cuadro.md)). **En un torneo terminado** cada tarjeta suma a la derecha una columna con el día ("dom / 6 dic", o "sin fecha" si solo a ese le falta; sin columna si ningún partido tiene), muestra los games de cada set y no es un botón; los partidos del jugador buscado, o la final si no hay ninguno, llevan borde `noche`. Las columnas miden 245 como mínimo y el encabezado de cada cuadro dice quién ganó ([decisión 222](decisiones/222-el-torneo-terminado-muestra-quien-gano.md)).

### Errores

El rojo es solo vencimiento: un error no es rojo ([decisión 099](decisiones/099-los-errores-no-son-rojos.md)). Un solo componente para toda la web y el flujo del jugador:

- **Aviso**: bloque con borde 1px `noche`, radio 8–12, texto 15 `noche`. Para el error de un formulario entero o de una acción ("No pudimos ingresar"). Sobre una tarjeta noche, relleno `noche-2`, borde `borde-noche` y texto blanco: más claro que los campos, para que no se confunda con uno enfocado. La primera frase puede ir en negrita: "**Ese código no es.** Revisá que sea el último que te mandamos".
- **Mensaje de error**: una línea en `noche`, peso 500, debajo del campo o de la acción que falló. El campo lo nombra en su `aria-describedby`.

Lo que hay que revisar, como una fila de la importación, se marca con borde `noche`, como la marca "para revisar" de *Revisar vinculación*.

### Confirmación

Para lo que no se deshace: cerrar la inscripción, confirmar el sorteo, cerrar las zonas, rechazar una solicitud, dar de baja y quitar un club de *Tu circuito* ([decisión 096](decisiones/096-confirmar-lo-que-no-se-deshace.md)). Un modal de hasta 560 de ancho, radio 20, borde 1px `linea` y sin sombra, sobre un fondo `noche` al 40 % desenfocado 4 px. Arriba, el título con la acción y a quién afecta ("Dar de baja a Diego Antileo"); debajo, lo que va a pasar, una línea por consecuencia y con los números del torneo. Al pie, sobre `niebla`, Cancelar y la acción en el botón principal del organizador, con el mismo texto que el botón que lo abrió. Se cancela con Escape o con un clic en el fondo, y el foco nunca arranca en la acción.

**Cambiar la contraseña** usa el mismo modal con un formulario adentro: contraseña actual, nueva y su confirmación, con "Guardar la contraseña" al pie ([decisión 162](decisiones/162-cambiar-la-contrasena-desde-las-iniciales.md)). Enter en un campo también guarda, porque nada de lo que hace se pierde. Al guardar, el modal dice que se cambió y queda solo "Listo".

### Esqueleto de carga

Mientras una pantalla espera a la API no se escribe "Cargando…": va un esqueleto de barras `linea` con radio 6, que late entre opacidad 1 y 0,5 (quieto con "reducir movimiento"). **Aparece recién a los 200 ms**, así que una respuesta rápida no hace parpadear nada. Formas en la web: `pagina`, `lista` y `bloque`; en la app, `tarjeta` y `lista`. Para el lector de pantalla dice "Cargando" ([decisión 093](decisiones/093-esqueleto-de-carga.md)).

### La pelota que pica

En las esperas largas, donde la pantalla ya se ve y se espera algo de afuera, pica una pelota en lugar de un spinner: leyendo una planilla con IA (debajo del texto, con los segundos que van) y confirmando el pago con Mercado Pago ([decisión 199](decisiones/199-la-pelota-en-las-esperas-largas.md)). Solo en la web: en la app, tirar para actualizar usa el círculo de Android ([decisión 202](decisiones/202-la-app-vuelve-al-circulo-de-android.md)). Cae acelerando, se aplasta contra una línea de piso, deja una onda y gira media vuelta; repite cada 0,95 s. La pelota es siempre `pelota` con las costuras `noche-900`: sobre fondos claros lleva un borde `noche` y el piso, la sombra y la onda van en `noche`; sobre noche, sin borde, con el piso `borde-noche`. Con "reducir movimiento", queda quieta sobre el piso.

### Hero de la landing

El único lugar con atmósfera. Sobre `noche-900`, un marco de radio 20 con un filete interior `cal` al 20 %, que nunca es más ancho que alto, con la pintura del club de noche anclada abajo. **El cielo de la pintura es un azul pizarra más claro que la pared** (arriba, unas 1,4 veces su luminancia), para que el marco se despegue de la página: nunca baja a `noche-900`. Sin velo en la compu: el titular blanco tiene más de 10:1 sobre el cielo. En el celular el texto baja hasta la cancha, y lleva un velo `noche-900` solo detrás de la bajada y el botón, transparente arriba para no tapar el borde ([decisión 145](decisiones/145-la-pintura-se-despega-de-la-pagina.md)). La pintura es código: está en `docs/pintura/`, con cómo se exporta. Adentro: el titular en Newsreader, la bajada en `cal` y un solo botón, "Crear mi circuito", el principal dado vuelta sobre la noche: `papel` con texto `noche-900`. Debajo, el demo del producto, con la única sombra del sistema (`shadow-demo`). Después del marco, todo el contenido va en una sola hoja `niebla` de radio 20 sobre la pared `noche-900`: *Cada uno ve lo que necesita*, las funciones (en filas, no en tarjetas) y las preguntas. El pie vuelve a la pared oscura. El demo es el **único momento de animación** del sitio: recorre el flujo real (Tablero, Cargar resultado y de vuelta), se puede pausar, arranca recién cuando está a la vista y con "reducir movimiento" queda quieto en la vista previa de la zona.

---

## 7. Vocabulario de estados

### Partido

| Estado | Cómo se ve |
|---|---|
| `pendiente` (sin coordinar) | Marca punteada; en una fila, la píldora `sin fecha` punteada y los días que quedan |
| `anotada` / `confirmada` | Marca azul; en una fila, la píldora de fecha en azul: `sáb 14 nov · 10:00` |
| `jugada` | Marca noche. Marcador en tinta, ganador en peso 600, perdedor en pizarra |
| `vencida` | Rojo. En una fila, un punto rojo antes de la zona, y la zona y el plazo en `rojo-texto`. El fondo `rojo-fondo` va en el encabezado del grupo de vencidos, no en cada fila |

### Inscripción

`reservando` (marca azul, con reloj de 15 minutos corriendo, en rojo cuando queda poco) · `pagada` (marca noche; punto `lona-texto` en las listas) · `en lista de espera` (numerada por orden de llegada) · `libre` (marca punteada) · `solicitud` (torneo con aprobación: punto hueco con borde `pizarra-400`, con "Aprobar" y "Rechazar" en la fila; no ocupa lugar en la barra de marcas hasta que paga).

Desde la [decisión 054](decisiones/054-perfil-pendiente.md), la solicitud tiene tres momentos. Para el jugador se escriben en minúscula al lado de un punto:

| Estado | Cómo se ve |
|---|---|
| `en revisión` | El mismo punto hueco con borde `pizarra-400` de la solicitud |
| `aprobada` | Punto lleno `noche`, con "Pagar". **No es lona**: la lona es de `pagada`, y todavía no pagó |
| `no aprobada` | Sin punto ni color: se avisa una vez, con un texto, y desaparece |

Una reserva vencida se avisa igual que una no aprobada: una vez, con texto, sin rojo. El rojo es para lo que vence mientras se mira, no para lo que ya pasó.

### Perfil pendiente

Un perfil `pendiente` (de una solicitud o una reserva de alguien que no estaba en el padrón) **no se muestra en el padrón ni en ninguna pantalla pública**: solo aparece en las solicitudes de la pantalla Inscripciones de la organización, con su nombre y su email. Un perfil `descartado` no se muestra en ningún lado.

### Vinculación

Cómo está conectado un perfil del padrón con la persona ([04-flujo-jugador.md](04-flujo-jugador.md) §5). Se ve en el padrón y en las inscripciones, nunca en una pantalla pública.

| Estado | Cómo se ve |
|---|---|
| Sin vincular | Rótulo en `pizarra-500` debajo del nombre: `sin vincular`. Es el estado de todo el padrón importado, no un problema |
| Vinculado | El email de la cuenta en `pizarra-500` debajo del nombre. Para el jugador que busca su perfil, el rótulo `vinculado` al lado del nombre, sin el email. Si es largo se corta con elipsis; el chip «con cuenta» y el «desde…» no van en la fila ([decisión 154](decisiones/154-la-vinculacion-en-el-padron.md)) |
| `nueva` | Chip `lona-fondo` con texto `lona-texto` en minúscula, el mismo de "nuevo" en el padrón: la vinculación se hizo desde la última visita de la organización |
| `para revisar` | Chip en minúscula con borde 1px `noche`, sin relleno. **No es rojo**: no venció nada, es un caso dudoso que espera una decisión |

**Motivos de revisión.** Debajo del chip, o en la lista "Para revisar", va el motivo en palabras: *"hay otro Juan Pérez en Tercera"* (posible homónimo) o *"otra cuenta dice que es suyo"* (perfil reclamado).

### Torneo

`borrador` · `inscripción abierta` · `inscripción cerrada` · `zonas generadas` · `grupos en curso` · `cuadros` · `finalizado`. Se muestran como chip en minúscula, con un solo componente (`EstadoDelTorneo`), en la franja del torneo.

**Etiqueta de etapa.** En el inicio, el estado se agrupa en seis etapas, y cada una tiene su etiqueta: una píldora en minúscula con un círculo de 12 px que se llena con la etapa, vacío y punteado a medio armar y lleno al terminar. El círculo y el texto dicen la etapa sin depender del color ([decisión 193](decisiones/193-el-inicio-como-linea-de-etapas.md)).

| Etapa | Estados | Etiqueta |
|---|---|---|
| `a medio armar` | borrador | Borde punteado `amarillo`, sin relleno, texto `noche` |
| `inscripción abierta` | publicado | `lona` con texto `noche-900` |
| `para sortear` | inscripciones cerradas | `amarillo-claro` con texto `noche-900` |
| `zonas` | zonas generadas, grupos en curso | `azul` con texto blanco |
| `cuadros` | cuadros | `noche` con texto blanco |
| `terminado` | finalizado | `linea-suave` con texto `pizarra-700` |

El mismo color marca la estación en la cabecera de la línea, que hace de leyenda, y el anillo de la etapa actual, con un contorno de 1 px `noche`.

---

## 8. Cómo se escriben los datos

| Dato | Formato | Ejemplo |
|---|---|---|
| Nombre de un jugador | nombre y apellido; si no entra, se abrevia de a poco | `Tomas Agustin Mengon`, `Tomas A. Mengon`, `T. Mengon` |
| Jugador en una oración | primer nombre y apellido | `Ganó Tomas Mengon` |
| Fecha corta | día y mes abreviados, minúscula ([decisión 224](decisiones/224-la-fecha-corta-lleva-el-mes.md)). Sin el mes solo en la tira de *Esta semana* y en las celdas de la zona de la app, donde no entra | `sáb 14 nov` |
| Fecha y hora | separados por punto medio | `sáb 14 nov · 10:00` |
| Fecha larga | día de semana completo | `domingo 22 de septiembre` |
| Marcador de set | guion simple, espacio entre sets | `6-4 3-6 10-8` |
| Marcador en cuadro | sets ganados | `2-1` |
| Sets y games en tabla | par con guion | `4-0`, `26-15` |
| Puntos | número solo, la palabra al lado | `95 puntos` |
| Dinero | punto como separador de miles | `$45.000` |
| Plazo | en días, no en fechas | `quedan 6 días` |
| Torneo del calendario abreviado | tres letras minúscula; en las barras de la ficha de la app, con los dos últimos números del año del casillero debajo, si tiene puntos | `pri` `ver` `pre` `oto` `inv`; `inv` sobre `26` |
| Código de verificación | mono, seis dígitos en dos grupos de tres | `482 913` |
| Número de inscripción | mono, sin puntos ni numeral | `100482` |

**El nombre se abrevia solo si no entra**, midiendo el lugar, y nunca se corta con «…» mientras quede una forma más corta. El apellido va siempre entero, y los dos de un partido se abrevian a la vez. Lo hace `NombreJugador`, en la web y en la app; no se arma el nombre a mano en cada pantalla ([decisión 218](decisiones/218-nombre-completo-y-abreviado-si-no-entra.md)).

**El email no se enmascara.** Lo ven su dueño, que lo verificó o lo acaba de escribir, y las organizaciones en las que se inscribió, para contactarlo. Nunca aparece en una pantalla pública.

---

## 9. Voz

Español rioplatense, voseo, sentence case. Se le habla al usuario de vos y en presente.

- **Sí:** "Anotá la fecha", "Te falta coordinar", "Quedan 4 lugares", "Todavía nadie anotó la fecha"
- **No:** "Registrar encuentro", "Partidos pendientes de coordinación", "Cupos disponibles: 4"

Cada pantalla dice la consecuencia, no solo la acción: *"Pablo recibe un aviso y confirma con un toque. Recién ahí queda agendado para los dos."*

Nada de emoji en producto.

### Vocabulario

La interfaz usa términos genéricos, no los del código ni los de un circuito en particular ([devolucion-25.md](devolucion-25.md), cambios A3 y D). Equivalencia completa con el código en [02-dominio.md](02-dominio.md) §0.

| Se dice | No se dice | Nota |
|---|---|---|
| **Torneo del calendario** | Etapa | "El Primavera es un torneo del calendario" |
| **Edición** | Torneo (para una categoría de un torneo del calendario) | "Primavera 26 · Tercera". Un torneo suelto es un "torneo suelto", y la convocatoria que crea varias categorías es un "torneo" ([decisión 129](decisiones/129-nombres-que-quedaban-abiertos.md)) |
| **Cuadro consuelo**, o el nombre que configure la organización | Complementaria | POLENTA lo configura como "Complementaria"; en sus pantallas se ve así |
| Campeonato | — | Queda así ([decisión 129](decisiones/129-nombres-que-quedaban-abiertos.md)) |
| Jugadores | Padrón | En el menú, las migas y el título de la pantalla. En las frases sigue "padrón" ([decisión 129](decisiones/129-nombres-que-quedaban-abiertos.md)) |

**Estado.** Las pantallas implementadas ya usan estos términos, y el cuadro consuelo usa el nombre que configura cada organización ([decisión 120](decisiones/120-nombre-del-cuadro-consuelo.md)). Los HTML de referencia no se rehacen y conservan los términos viejos: cuáles, en [pantallas/README.md](pantallas/README.md).

### Ayuda en contexto

([devolucion-25.md](devolucion-25.md), cambio H; [decisión 134](decisiones/134-primeros-pasos-y-ayuda-en-contexto.md)). **No hay tutorial** que resalte pasos en pantalla: es caro de hacer y la gente lo saltea. La explicación aparece donde hace falta:

- Debajo del campo o la sección que explica, en `pizarra-500`, cuerpo 13–14 en escritorio. Una o dos oraciones que digan la consecuencia, como el resto de la voz: *"Cada torneo del calendario es un casillero del ranking. Cuando se juega Primavera 26, sus puntos reemplazan los de Primavera 25."*
- Para explicaciones largas, una caja `niebla` con radio de tarjeta, sin ícono de ayuda ni signo de pregunta.
- **Qué es un dato, cuando el rótulo no alcanza:** una "i" en un círculo al lado del rótulo, en su color, que se toca en 44. Al tocarla, la explicación se abre entre el rótulo y el campo, en `pizarra-500` de 13, y otro toque la cierra. Nunca un "!", que se lee como error ([decisión 150](decisiones/150-ayuda-con-la-i-en-los-campos.md)).
- **Tarjeta "Primeros pasos"** en el inicio del organizador: tres pasos con check (*Importá tus jugadores · Creá tu primer torneo · Compartí el link de inscripción*) que **se tildan solos** cuando se cumplen. Borde `linea`, no tarjeta noche: no es el dato principal de la pantalla. Desaparece cuando están los tres. "Compartí el link" se tilda con la primera inscripción pagada.

---

## 10. Iconos

SVG en línea, trazo de 1.7–1.9, grilla de 16/18/20/24, `stroke-linecap: round`, con el color de un token (`stroke-pizarra-500`, `currentColor`), nunca un hex. Nunca emoji ni glifos unicode como ícono. El set actual: búsqueda, chevron, reloj, cámara, compartir, mensaje, check, cuadro, calendario, tarjeta, archivo, barras, engranaje, tacho, información, los de los botones (menú, cerrar, eslabones, flecha hacia afuera, tres puntos, lápiz, renovar, unir, candado, puerta, y la flecha que entra o sale de una bandeja para bajar o subir un archivo), y los cinco de las pantallas del torneo: inscripciones (una persona que se suma), zonas (la matriz con la diagonal), tablero (la barra de marcas con un partido pendiente), resultados (el marcador) y cierre (la copa).

**Una acción lleva siempre el mismo dibujo**, y los de los botones viven en un solo archivo, `components/Iconos.tsx` ([decisión 219](decisiones/219-iconos-en-los-botones.md)). El engranaje abre la configuración de algo: hoy, *Editar el torneo*, desde su fila en el inicio y desde la franja del torneo ([decisión 101](decisiones/101-engranaje-para-editar.md)). El lápiz corrige los datos de alguien. La X cierra lo que se abrió o quita un renglón; el tacho borra algo que se lleva otras cosas, como un club con sus canchas.

Un ícono sin texto dice qué hace en `aria-label` y en la etiqueta de §6 (Botones), no en el `title` del navegador, y tiene un área de toque de 44 aunque el dibujo sea de 20. En las filas del tablero y del historial de importaciones, desde 768, baja a 36.

---

## 11. Pantallas y features

El canvas *Verde pelota* tiene **21 pantallas**, en el orden en que se usan, con el sistema anterior. Las **5 del rediseño de la inscripción y la vinculación** (octubre de 2026, [decisiones 049 a 051](decisiones/049-identidad-e-ingreso-con-codigo.md)) están solo en HTML, en [pantallas/](pantallas/README.md), y van marcadas con *nueva*. El artifact *Última luz v2* redibuja con el sistema nuevo la landing, el Tablero, Cargar resultado y Cuándo juego.

| Pantalla | Superficie | Feature |
|---|---|---|
| Cuándo juego | App del jugador | F11 |
| Mi zona | App del jugador | F07, F11 |
| Ranking | App del jugador | F09 |
| Anotar la fecha | App del jugador | F14 |
| El torneo | Web del jugador (por link) y app | F12 |
| Identificación · *nueva* | Web del jugador (por link) y app, con el código | F12 |
| Link personal · *nueva* | Web del jugador (por link) | F02, F12 |
| Inscripción y pago | Web del jugador (por link) y app | F12 |
| Código · *nueva* | Email | F12 |
| Comprobante · *nueva* | Email | F12 |
| Cuenta e ingreso | App del jugador: ingresar con email y código | F02, F12 |
| Qué está en juego | Web pública ([decisión 131](decisiones/131-las-proyecciones-en-la-web-publica.md)) | F20 |
| Registrar la organización | Web del organizador | F01 |
| Tu circuito | Web del organizador | F01 |
| Padrón | Web del organizador | F02 |
| Revisar vinculación · *nueva* | Web del organizador | F02 |
| Tablero del torneo | Web del organizador | F15 |
| Cargar resultado | Web del organizador | F06, F07 |
| Cerrar el torneo | Web del organizador | F16 |
| Inscripciones | Web del organizador | F13 |
| Sorteo de zonas | Web del organizador | F05 |
| Importar padrón | Web del organizador | F03 |
| Nuevo torneo | Web del organizador | F04 |
| Landing | Web pública | — |
| Los dos cuadros | Web pública | F08, F10 |
| Ficha y cara a cara | Web pública | F17, F18 |

**Sin pantalla:** F19, registro de resultados a partir de mensajes. Está condicionada al tiempo y a confirmar con el profesor ([devolucion-25.md](devolucion-25.md), cambio I); se diseña solo si se confirma. Además, la importación por excepción (F03) cambia la pantalla *Importar padrón*, que hay que rediseñar: hoy muestra todas las filas para decidir.

---

## 12. Implementación

### Tokens en la web

La web usa Tailwind 4: los tokens están en el bloque `@theme` de `apps/web/src/index.css`, y **el nombre de la clase es el nombre del token**: `bg-noche`, `text-pizarra-500`, `border-linea`, `bg-lona-fondo`, `font-display`, `rounded-tarjeta`. Nunca un hex en un componente.

```css
@theme {
  --color-noche-900: #0B1220;
  --color-noche: #101A2C;
  --color-noche-2: #1A2740;
  --color-borde-noche: #2E3D5A;
  --color-pizarra-700: #3B4659;
  --color-pizarra-500: #4A5468;
  --color-pizarra-450: #586275;
  --color-pizarra-400: #9AA5B8;
  --color-borde-campo: #878FA1;
  --color-linea: #D8DCE5;
  --color-linea-suave: #ECEEF3;
  --color-niebla: #F4F5F8;
  --color-papel: #FFFFFF;
  --color-cal: #E9E2D6;
  --color-lona: #CDF546;
  --color-lona-borde: #CDF546;
  --color-lona-fondo: #F0FCC8;
  --color-lona-texto: #101A2C;
  --color-pelota: #CDF546;
  --color-azul: #3567D6;
  --color-azul-texto: #2A55BC;
  --color-azul-fondo: #E5EDFE;
  --color-azul-borde: #8DAAEC;
  --color-amarillo: #B7801F;
  --color-amarillo-fondo: #FDF7E6;
  --color-amarillo-borde: #E6CF94;
  --color-amarillo-claro: #D9A441;
  --color-azul-claro: #6F97F0;
  --color-rojo: #E5484D;
  --color-rojo-texto: #C62A2F;
  --color-rojo-fondo: #FEF6F6;
  --color-rojo-linea: #F3D3D4;
  --color-ambar: #8F5200;
  --color-ambar-fondo: #FDF3E3;
  --color-petroleo: #0F6170;
  --color-petroleo-fondo: #E5F4F6;

  --font-sans: "Instrument Sans", "Helvetica Neue", Arial, sans-serif;
  --font-display: "Funnel Display", "Helvetica Neue", Arial, sans-serif;
  --font-serif: "Newsreader", Georgia, serif;
  --font-mono: "Geist Mono", ui-monospace, "SF Mono", Consolas, monospace;

  --radius-control: 8px;
  --radius-tarjeta: 12px;
  --radius-superficie: 20px;
}
```

El texto sobre noche usa el `text-white` de Tailwind: es el mismo valor que `papel`, con otro rol.

### Tokens en React Native

La app tiene su copia de los tokens en `apps/mobile/src/lib/tokens.ts`, con los mismos valores que `apps/web/src/index.css` ([decisión 034](decisiones/034-tokens-de-la-app.md)), en camelCase: `colores.noche`, `colores.pizarra500`, `colores.lonaFondo`. Si cambia un valor de este documento, cambia en los dos archivos. La lona de la app pasó al lima con la [decisión 181](decisiones/181-barra-flotante-y-franja-noche-en-la-app.md). Los estilos se escriben con `StyleSheet` y esos tokens ([decisión 035](decisiones/035-estilos-de-la-app.md)).

- **Las fuentes van dentro de la app**, porque en el celular no hay Google Fonts. Salen de los paquetes `@expo-google-fonts/instrument-sans`, `@expo-google-fonts/geist-mono` y `@expo-google-fonts/funnel-display`, se cargan con `useFonts` en `src/app/_layout.tsx` y la splash espera a que estén. Es en tiempo de ejecución y no con el plugin de `expo-font` porque Expo Go no lee el plugin. Newsreader no está en la app: es solo de la landing.
- **El peso se elige con la familia, nunca con `fontWeight`.** En Android cada peso es una fuente aparte: `fontFamily: fuentes.display[600]`, no `fontWeight: '600'`.
- **`tabular-nums` se escribe `fontVariant: ['tabular-nums']`**, que en los tokens es `tabular`.
- **`papel` y `blanco` valen lo mismo**: `papel` es la superficie y `blanco`, el texto sobre noche.
- **Las medidas de la escala móvil también son tokens** (`medidas.toque` = 56, `medidas.margen` = 16), porque en la app se repiten en cada pantalla.

### Notas para quien implemente

- La tarjeta noche no lleva sombra ni gradiente. Si parece plana, es correcto.
- Las tarjetas y las tablas llevan fondo `papel` explícito: el fondo de la página es `papel` o `niebla`, y las tarjetas se separan con su borde `linea`. Sin el borde se funden con el papel.
- Toda tabla y toda matriz usan `tabular-nums`. Sin eso, las columnas bailan.
- El cuadro eliminatorio se arma con columnas de altura fija y `justify-content: space-around` anidado: cada par de partidos queda centrado respecto del siguiente, y los codos son bordes de 1px con `border-left: none`.
- Nada de scroll horizontal en móvil. Si una tabla no entra, se reorganiza (así se resolvieron los cinco casilleros del ranking). Desde 1024 px el ranking público se ve como planilla, con una columna por casillero, y la ficha en dos columnas ([decisión 155](decisiones/155-ranking-y-ficha-en-la-compu.md)).

---

## 13. Decisiones de diseño abiertas

- La matriz de zona está pensada para grupos de 4. Desde la [decisión 180](decisiones/180-jugadores-por-grupo-del-torneo.md) el torneo admite zonas de 3 a 6, y las de 5 o 6 necesitan otro tratamiento de esa tabla.
- Falta la versión móvil del tablero del organizador. Hoy es solo escritorio, que es lo que el reparto web/móvil define, pero conviene revisarlo con el organizador real.
