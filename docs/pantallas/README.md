# Pantallas de referencia

Una pantalla por archivo, en HTML autónomo: se abre con doble clic en el navegador y es exactamente lo que está en el canvas **SetPoint — Verde pelota**, salvo las del rediseño de la inscripción, que están solo acá. Si una pantalla tiene varios estados, van en el mismo archivo, rotulados. El sistema visual (colores, tipografía, componentes, voz) está en [../design.md](../design.md).

**Los colores y las tipografías de estos archivos son los del sistema anterior.** Desde la [decisión 105](../decisiones/105-sistema-visual-ultima-luz.md) el sistema es *Última luz*: de cada pantalla valen la estructura, las medidas y los textos; los colores y las fuentes salen de design.md. Los archivos no se rehacen. Para leerlos:

| En estos archivos | En design.md |
|---|---|
| `--negro`, `--carbon`, `--borde-oscuro` | `noche`, `noche-2`, `borde-noche` |
| `--gris-700`, `--gris-500`, `--gris-400` | `pizarra-700`, `pizarra-500`, `pizarra-400` |
| `--gris-300` (borde de campo) | `borde-campo` |
| `--fondo`, `--fondo-tabla` | `niebla` |
| `--lima` en un botón o un relleno | `lona` |
| `--lima` en un punto o un texto sobre blanco | `lona-texto` |
| `--lima` como número sobre negro | blanco |
| `--lima-tenue` | `lona-fondo` |
| Título de pantalla en Instrument Sans | Funnel Display |

Todos los nombres de personas son ficticios.

## Para qué sirven

Son **la referencia visual** de cada feature, no código para copiar. Están escritas con estilos en línea y datos fijos para que se vean bien; el código de verdad se escribe en React, con los componentes y los tokens del sistema de diseño, y los datos vienen de la API.

Al pedirle una pantalla a la IA, se le pasa **el archivo de esa pantalla y nada más**. Así lee medidas, colores y textos exactos, en vez de adivinarlos a partir de una captura.

## Índice

Ordenado por entrega.

| Entrega | Feature | Pantalla | Superficie | Ancho |
|---|---|---|---|---|
| 25% | F01 | [Registrar la organización](organizador/registro.html) | Web organizador. Suma "Confirmá la contraseña", que la referencia no tiene, como la pantalla para elegir una contraseña nueva: un error de tipeo dejaba una cuenta con una contraseña que nadie conocía | 870 px |
| 25% | F01 | [Inicio del organizador](organizador/home.html) | Web organizador. Con torneos, el circuito arriba y los torneos en cuatro columnas ([decisión 094](../decisiones/094-inicio-en-columnas.md)), redibujado en noviembre de 2026 desde el boceto B del canvas *Landing SetPoint*. Desde diciembre los torneos van en una línea de etapas con el panel del circuito ([decisión 193](../decisiones/193-el-inicio-como-linea-de-etapas.md)); la referencia de esa versión es la [segunda hoja](https://claude.ai/artifact/UzcxnsGTtLa3pFTnepvGwE) | 1280 px |
| 25% | F01 | [Tu circuito](organizador/tu-circuito.html) | Web organizador | 1280 px |
| 25% · 75% | F02 | [Padrón](organizador/padron.html) | Web organizador · dos estados: compartir el link personal, y las vinculaciones nuevas con "Desvincular" (75%). Implementada con los dos estados: el filtro "Nuevas" cuenta desde la última visita de cada administrador ([decisión 083](../decisiones/083-ultima-visita-al-padron.md)). El panel de la derecha queda fijo al bajar, como en Nuevo torneo, y "Editar jugador" lleva el foco a Nombre: con 77 jugadores, el que se edita puede estar al final de la tabla | 1280 px |
| 25% | F03 | [Importar padrón](organizador/importar-padron.html) | Web organizador | 1280 px |
| 25% | F04 | [Nuevo torneo](organizador/nuevo-torneo.html) | Web organizador | 1280 px |
| 50% | F05 | [Sorteo de zonas](organizador/sorteo.html) | Web organizador | 1280 px |
| 50% | F06, F07 | [Cargar resultado](organizador/cargar-resultado.html) | Web organizador. Arriba de la carga suma "Elegí el partido", con una pestaña por zona y una por cuadro y los cuadros dibujados como rama, sin referencia ([decisión 070](../decisiones/070-elegir-el-partido-desde-el-cuadro.md)) | 1280 px |
| 50% | F07, F11 | [Mi zona](jugador/mi-zona.html) | App jugador | 390 px |
| 50% | F08, F10 | [Los dos cuadros](publico/cuadros.html) | Web pública. Es la pestaña Cuadros de *El torneo en vivo* (`/c/:slug/torneos/:id/en-vivo`), que suma las pestañas Zonas y Calendario, sin referencia: armadas con las piezas del tablero ([decisión 069](../decisiones/069-torneo-en-vivo-en-una-pagina.md)). La referencia no tiene byes: quien pasa directo va en una tarjeta propia en el lugar vacío ([decisión 083](../decisiones/083-el-bye-se-ve-en-el-cuadro.md)) | 1860 px |
| 50% | F09 | [Ranking](jugador/ranking.html) | App jugador, y web pública en `/c/:slug/ranking` ([decisión 033](../decisiones/033-ranking-publico.md)). En la app, sin el "+15" ([decisión 043](../decisiones/043-ranking-sin-el-cambio-del-ultimo-torneo.md)) | 390 px |
| 50% | F11 | [Cuándo juego](jugador/cuando-juego.html) | App jugador. Con F14 suma, arriba de todo, "Te falta confirmar" para la fecha que anotó el rival, y "Cambiar la fecha" o "Reprogramar" en el próximo partido ([decisión 068](../decisiones/068-la-confirmacion-en-cuando-juego.md)). Sin referencia: armado con las piezas de la pantalla | 390 px |
| 50% · 75% | F02, F12 | [Cuenta e ingreso](jugador/cuenta-e-ingreso.html) | App jugador · ingresar con email y código, los errores del código y quien solo administra. Implementado con código (F12) ([decisión 049](../decisiones/049-identidad-e-ingreso-con-codigo.md)) | 1290 px |
| 75% | F12, F13 | [El torneo](jugador/el-torneo.html) | Web jugador por link, y app · cuatro estados. Implementada en la web en `/c/:slug/torneos/:id`, sin el estado con sesión, que llega con la identificación. El estado 4, el cupo completo con "Anotarme en la lista de espera", es de F13. En la app, el estado con sesión está en la pantalla del torneo de *Tus torneos* (`/torneo/:id`): el botón dice con qué nombre se inscribe y abre MercadoPago, y el cupo lleno ofrece la lista ([decisión 198](../decisiones/198-la-inscripcion-desde-la-app.md)) | 1290 px |
| 75% | F12 | [Identificación](jugador/identificacion.html) · *nueva* | Web jugador por link, y app · quince estados: email y código, encontrar el perfil, perfil vinculado a otra cuenta, no está en la lista según el modo, y quien vuelve. Implementada en la web en `/c/:slug/torneos/:id/inscripcion`, con los modos con aprobación y abierto ([decisión 054](../decisiones/054-perfil-pendiente.md)) | 1290 px |
| 75% | F02, F12 | [Link personal](jugador/link-personal.html) · *nueva* | Web jugador por link · cinco estados | 1290 px |
| 75% | F02, F12 | [Inscripciones en curso](jugador/inscripciones-en-curso.html) · *nueva* | App jugador · seis estados: sin circuitos con una solicitud en revisión, aprobada, reserva sin pagar o nada en curso; el aviso único de una solicitud no aprobada o una reserva vencida; y el aviso arriba de Cuándo juego para quien ya juega en otro circuito ([decisión 054](../decisiones/054-perfil-pendiente.md)). Implementada en la app, en `/inscripciones`; "Pagar" abre el checkout en vez de la pantalla de pago. Suma un estado que no está dibujado: en la lista de espera, con el puesto en la marca ([decisión 132](../decisiones/132-la-lista-de-espera-en-la-app.md)) | 1290 px |
| 75% | F12, F13 | [Inscripción y pago](jugador/inscripcion-y-pago.html) | Web jugador por link, y app · seis estados: la espera, listo, pago rechazado, reserva vencida y, con F13, en la lista de espera y "se liberó un lugar". Implementada en la web en `/c/:slug/inscripciones/:id`, con un estado más antes del checkout, y el pago simulado sin credenciales. En la app, la espera, listo, rechazado, vencida y la lista de espera van en la pantalla del torneo, debajo de los datos, al volver de MercadoPago ([decisión 198](../decisiones/198-la-inscripcion-desde-la-app.md)) ([decisión 053](../decisiones/053-pago-sin-credenciales.md)) | 1290 px |
| 75% | F12 | [Código](email/codigo.html) · *nueva* | Email · el código para inscribirse y para entrar a la app, en HTML para email | 600 px por email |
| 75% | F12 | [Comprobante](email/comprobante.html) · *nueva* | Email · el comprobante al confirmarse el pago, en HTML para email | 600 px |
| 75% | F13 | [Se liberó un lugar](email/lugar-liberado.html) · *nueva* | Email · el aviso al primero de la lista de espera, con 24 horas para pagar. "Recordarle" usa el mismo email con otro título | 600 px |
| 75% | F13 | [Inscripciones](organizador/inscripciones.html) | Web organizador · cinco estados: una vinculación para revisar; las solicitudes de un torneo con aprobación; dar de baja, diciendo si corresponde devolución; después de la baja, con el lugar del primero de la lista y la devolución pendiente; e inscribir a mano. Implementada en la web, en `/torneos/:id/inscripciones`, con los cinco estados, salvo la marca "para revisar" del estado 1. La columna de la derecha va al costado desde 1280 px; en una notebook de 1024 pasa abajo, para que la tabla tenga el ancho de los nombres. Dar de baja, rechazar una solicitud y cerrar la inscripción se confirman en un modal, no debajo de la fila ([decisión 096](../decisiones/096-confirmar-lo-que-no-se-deshace.md)) | 1280 px |
| 75% | F02 | [Revisar vinculación](organizador/revisar-vinculacion.html) · *nueva* | Web organizador · dos estados: posible homónimo y perfil reclamado por otra cuenta | 1280 px |
| 75% | F14 | [Anotar la fecha](jugador/anotar-fecha.html) | App jugador. Implementada en la app, en `/partido/:id/fecha`, desde "Anotar la fecha" en *Cuándo juego*. La misma pantalla cambia una fecha sin confirmar y reprograma una confirmada ([decisión 065](../decisiones/065-cambiar-una-fecha-sin-confirmar.md)). La hora y el club se eligen de una lista que sube desde abajo; sin los íconos de reloj e info, que pedirían react-native-svg | 390 px |
| 75% | F15 | [Tablero del torneo](organizador/tablero.html) | Web organizador. Con F14, "Anotar fecha" abre debajo de la fila el día, la hora y la sede, como Escribirles: la referencia no dibuja ese formulario. Los partidos con fecha se despliegan desde el pie de "Lo que falta", para cambiarlos o confirmarlos | 1280 px |
| 75% | F16 | [Cerrar el torneo](organizador/cierre.html) | Web organizador | 1280 px |
| 75% · 100% | F17, F18 | [Ficha y cara a cara](publico/ficha-y-cara-a-cara.html) | Web pública. La ficha está implementada en `/c/:slug/jugadores/:id`, con una sección Torneos que la referencia no dibuja, armada con las piezas de *Partidos* ([decisión 071](../decisiones/071-la-ficha-suma-los-torneos.md)), y todos los partidos detrás de "Ver los N partidos". "Compartir" va con texto, como en las otras páginas públicas, y "Comparar con otro jugador" abre el cara a cara (F18), sin los chips de superficie ni la frase de cierre ([decisión 122](../decisiones/122-cara-a-cara-sin-superficie.md)) | 870 px |
| 100% | F20 | [Qué está en juego](jugador/que-esta-en-juego.html) | Web pública, no la app ([decisión 131](../decisiones/131-las-proyecciones-en-la-web-publica.md)). Implementada en `/c/:slug/torneos/:id/en-juego/:jugadorId`, desde "Ver qué tiene en juego" en la sección Torneos de la ficha. En tercera persona, porque la abre cualquiera, y con una aclaración debajo de los escenarios: el puesto cuenta solo lo que los demás ya tienen asegurado. "Ver el cuadro" sigue al contenido, no va pegado abajo | 390 px |
| — | — | [Landing](publico/landing.html) | Web pública, en `/`. Sin "Ver un torneo de ejemplo" ni contacto hasta que haya un torneo publicado y un email que reciba consultas | 1280 px |

Sin pantalla: **F19** (resultados desde mensajes), condicionada al tiempo y a confirmar con el profesor.

**Rediseño de la inscripción y la vinculación** (octubre de 2026, [04-flujo-jugador.md](../04-flujo-jugador.md) §5, [decisiones 049 a 051](../decisiones/049-identidad-e-ingreso-con-codigo.md)). El jugador se identifica con su email y un código, sin contraseña ni DNI. Las marcadas *nueva* están solo en HTML, no en el canvas. Se actualizaron *El torneo*, *Inscripción y pago* (su panel "Quién sos" pasó a *Identificación*), *Cuenta e ingreso* (ahora es el ingreso con código), *Padrón*, *Inscripciones* y el *Inicio del organizador* ("Necesita tu atención" suma las vinculaciones para revisar). Estas pantallas ya usan los términos nuevos de la interfaz. Sin dibujar: el email de la solicitud aprobada. El cupo completo con la lista de espera se dibujó con F13 completa (noviembre de 2026), en *El torneo*, *Inscripción y pago*, *Inscripciones* y el email *Se liberó un lugar*.

Implementada sin referencia: **Tus circuitos**, en la app (`apps/mobile/src/app/circuitos.tsx`). Es la elección del circuito al entrar, si el jugador juega en varios, y el menú que abre el nombre del circuito en el encabezado, con "Cerrar sesión" ([decisión 040](../decisiones/040-jugador-en-varios-circuitos.md)). Está armada con los componentes de [design.md](../design.md).

> Los anchos son los del diseño: 390 es un celular, 1280 un escritorio. Las pantallas del organizador tienen que funcionar también en una notebook de 1024; las del jugador, en cualquier celular.

## Términos viejos en las pantallas

Desde la devolución del 25% ([../devolucion-25.md](../devolucion-25.md)) la interfaz dice **"torneo del calendario"** en lugar de "etapa", **"edición"** para un `Torneo` de un torneo del calendario, y **"cuadro consuelo"** (nombre configurable) en lugar de "Complementaria". Vocabulario completo en [../design.md](../design.md) §9.

**Los HTML de referencia no se rehacen**: se mantienen como referencia visual. Al implementar o tocar una de estas pantallas, se usan los términos nuevos, no los del HTML.

| Pantalla | Término viejo | Dónde | En la web |
|---|---|---|---|
| [Inicio del organizador](organizador/home.html) | "etapas" | Tarjeta de ranking: "Cargá tus categorías, etapas y la tabla de puntos" | Actualizado (`InicioSinTorneos`) |
| [Tu circuito](organizador/tu-circuito.html) | "Etapas del calendario", "Cada etapa es un casillero", "Etapas por año" | Sección de ranking y resumen | Actualizado (`SeccionRanking`, `ResumenCircuito`, mensaje de repetidos en `packages/shared`) |
| [Nuevo torneo](organizador/nuevo-torneo.html) | "Etapa del calendario", "Cuadro Complementaria", "Clasifican a Campeonato" | Datos básicos, formato y panel *Cómo queda* | Actualizado (`SeccionBasico`, `SeccionFormato`, `PanelComoQueda`), salvo "Campeonato": decisión abierta 16 |
| [Importar padrón](organizador/importar-padron.html) | "una columna por etapa", "ETAPA INVIERNO 26" | Ayuda de la subida y encabezado de ejemplo de la planilla (este es un dato del archivo, puede quedar) | Actualizado (`FormularioSubida`, `EstadoProcesando`, error `SIN_ETAPAS` de la API) |
| [Cargar resultado](organizador/cargar-resultado.html) | "va a Complementaria" | Vista previa de la tabla | Actualizado (`vistaPreviaDeLaZona()` en `features/resultados/resultado.ts`) |
| [Tablero del torneo](organizador/tablero.html) | "Complementaria" | Explicación de la línea de corte | Sin implementar |
| [Cerrar el torneo](organizador/cierre.html) | "complementaria" | Rótulo de cuadro | Sin implementar |
| [Los dos cuadros](publico/cuadros.html) | "Complementaria" | Título del segundo cuadro y bajada | Actualizado (`NOMBRE_DEL_CUADRO` y `bajada()` en `features/cuadros/cuadro.ts`), salvo "Campeonato": decisión abierta 16 |
| [Ficha y cara a cara](publico/ficha-y-cara-a-cara.html) | "Puntos por etapa" | Título de la sección de casilleros | Actualizado: "Puntos por torneo del calendario" (`PuntosPorTorneo`) |
| [Landing](publico/landing.html) | "Campeonato y Complementaria", "cada etapa tiene su casillero" | Bloques de funcionalidades | Actualizado (`LandingPage`) |

"Campeonato" queda en *Tu circuito* (tabla de puntos) y *Nuevo torneo* ([decisión 129](../decisiones/129-nombres-que-quedaban-abiertos.md)). "Cuadro consuelo" está escrito fijo: que salga del nombre configurado por la organización llega con ese campo ([07](../07-configurabilidad.md) §1.2).

> Las pantallas que muestran a **POLENTA** con sus datos pueden decir "Complementaria", porque es el nombre que esa organización configuró. Lo que cambia es el texto por defecto y que el nombre salga de la configuración, no de un literal.

Además, la **importación por excepción** cambia el planteo de [Importar padrón](organizador/importar-padron.html): hoy la pantalla es la revisión de todas las filas; pasa a ser el resultado ("Importamos 74 jugadores. Revisá estos 3") con solo las filas a revisar. Hay que rediseñarla antes de implementar el cambio. Y la tarjeta **"Primeros pasos"** (propuesta) se suma al [inicio del organizador](organizador/home.html).

## Cómo se trabaja una pantalla

**Una pantalla, una rama, un PR.** Nada de pedir un módulo entero de una vez.

1. **Rama:** `feat/web-padron`, `feat/mobile-cuando-juego`.
2. **Primero el plan, después el código.** En Claude Code, arrancar en modo plan (`Shift+Tab`), pasarle el prompt de abajo y leer el plan antes de aprobarlo. Es el momento de decir "este componente ya existe, usá ese" o "esto no, todavía no".
3. **Por partes dentro de la pantalla.** Primero la estructura con datos de ejemplo; después separar componentes; después conectar con la API. Un commit por paso.
4. **Quien la pidió la tiene que poder explicar.** Antes de abrir el PR, recorrer el código y entender cada archivo. Si hay algo que no se entiende, se pregunta o se reescribe. En la defensa van a preguntar por el código, no por el prompt.
5. **PR con captura** de la pantalla implementada al lado de la de referencia. El que revisa las compara.

## Prompt base

Copiar, completar lo que está entre `<>` y borrar lo que no aplique.

```
Implementá la pantalla <nombre> de la feature <Fxx>.

Referencia visual: docs/pantallas/<carpeta>/<archivo>.html
Sistema de diseño: docs/design.md
Reglas de la feature: docs/10-features.md, sección <Fxx>

Alcance de esta tarea:
- Solo esta pantalla. No crees otras pantallas ni rutas que no pido.
- Datos de ejemplo en un archivo aparte (mock), todavía sin llamar a la API.
- Reutilizá los componentes que ya existen en <apps/web/src/components>
  antes de crear uno nuevo. Si hace falta uno nuevo, genérico, va ahí;
  si es de dominio, va en features/<modulo>/.
- Colores y fuentes desde los tokens de design.md, no con hex sueltos.

No hagas:
- Lógica de backend, llamadas a la API ni validaciones de negocio.
- Otras pantallas del mismo flujo.

Antes de escribir código, mostrame el plan: qué componentes vas a crear,
dónde va cada archivo y qué vas a reutilizar.
```

Cuando la pantalla ya está y toca conectarla:

```
Conectá la pantalla <nombre> con el endpoint <GET /api/...>.
El schema de la respuesta está en packages/shared/src/schemas/<archivo>.ts.
Reemplazá el mock por una consulta con TanStack Query.
Agregá los estados de carga, vacío y error siguiendo design.md §7 y §9.
```

## Orden sugerido para la entrega del 25%

1. **Base compartida** (una sola vez, los tres juntos): tokens, fuentes y los componentes que aparecen en casi todo — encabezado del organizador, botón, campo, chip, tarjeta. Sin esto, cada pantalla reinventa el botón.
2. `registro` → `tu-circuito` → `padron` → `nuevo-torneo`
3. `importar-padron`, que depende de la funcionalidad de IA y conviene dejar para el final de la entrega.
