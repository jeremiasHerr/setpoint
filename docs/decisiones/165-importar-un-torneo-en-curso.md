# 165 — Importar un torneo en curso desde la planilla de zonas

**Estado:** aceptada — 29 de noviembre de 2026.

## Contexto

Un circuito que ya existe no tiene solo un ranking: tiene un torneo jugándose. POLENTA lleva el de Verano 2026 en un PDF con las zonas, los marcadores de cada cruce y los totales de cada jugador. Importar solo el ranking dejaba a la organización cargando a mano 28 jugadores, 7 zonas y 42 partidos para llegar al punto donde el sistema ya sabe trabajar: el tablero, el cierre de zonas y los cuadros.

La importación del ranking ([decisión 009](009-importacion-extraccion-completa-con-ia.md), [118](118-importacion-por-excepcion.md)) ya resuelve cómo leer una planilla con IA sin confiar en ella. Esta decisión la extiende a la planilla de zonas, y deja tomadas las preguntas que aparecieron en el camino.

Las planillas reales no son confiables. En la de Verano 2026, la Segunda manda a revisión las zonas D, F y H, y la Tercera las F y G: marcadores que no coinciden entre los dos lados de un cruce, totales que no salen de los partidos. Además, la planilla ordena cada zona por partidos ganados, Dif SET y Dif game, sin los criterios 2 y 4 del reglamento ([02-dominio.md](../02-dominio.md) §6).

## Opciones consideradas

### Cómo se valida lo que lee la IA

1. **Confiar en lo que lee el modelo**, y mostrar la planilla solo si algo no cierra.
   - En contra: un solo número inventado cambia quién clasifica, y nadie se entera.
2. **Auditar zona por zona contra la planilla y contra el sistema**, y mandar a revisión la zona que tenga cualquier problema. Elegida.
3. **Pedirle a la organización que confirme cada partido.**
   - En contra: son 42 por categoría. Es la revisión fila por fila que la [decisión 118](118-importacion-por-excepcion.md) descartó.

### Dónde se piden las fechas

Un torneo en curso con partidos sin jugar necesita saber hasta cuándo se juegan.

- **A.** En la revisión, con «Las zonas se juegan hasta…», obligatoria solo si quedan partidos sin resultado. Elegida.
- **B.** Un segundo paso después de confirmar, con el torneo «con fechas por aclarar» y avisos hasta que se completen.
  - En contra: suma un estado del torneo, avisos, otra pantalla y otro PR.

### Qué se guarda en el schema

- **Solo `Torneo.importacionId`.** Elegida.
- Además, `importadoEn` y `fechasPorAclarar`.
  - En contra: el primero sale de la importación; el segundo desapareció con la opción A.

## Decisión

- **Auditoría por zona entera, con IA y auditada contra la planilla**, como la 009, y por excepción, como la 118. Cinco controles: C1, cada marcador está escrito en el texto de su celda; C2, los dos lados de un cruce cuentan lo mismo (un «Wo» de un solo lado no es un problema); C3, partidos ganados, Dif SET, Dif game y puesto recalculados con la cascada real de la API; C4, la zona suma cero; C5, la estructura. Una zona sin problemas entra sola. Una con problemas va a revisión, donde se ve la planilla al lado de lo que calcula el sistema. **Vale lo que calcula el sistema.**
- **Si un partido es W.O. o abandono lo dicen las marcas escritas, no la IA.** «Wo», «(g)» y «(P)» se leen con código, en las dos celdas del cruce, y el tipo es del partido entero. Por qué: lo que se puede leer sin un modelo no se le pregunta. En el eval, Haiku leía algunos 6/0 6/0 sin marca como W.O. y mandaba zonas a revisión de más. Además, la celda del que perdió un W.O. casi nunca tiene la marca, y el partido se creaba como un jugado 0-6 0-6. Con esto, el eval da 15 / 15 zonas ([06-ia](../06-ia.md) §1).
- **Fechas, opción A.** La revisión pide «Las zonas se juegan hasta…» solo si quedan partidos sin resultado, y de ahí salen las fechas límite.
- **Schema: solo `Torneo.importacionId`.**
- **Una celda con problema crea el partido sin resultado**, para cargarlo a mano, y lo mismo un resultado que no pasa la validación del partido.
- **Emparejamiento de jugadores.** Se vincula con el padrón por las mismas palabras en cualquier orden. Si una palabra coincide con un apellido del padrón, va a revisión. Si no, se crea un jugador nuevo con `importacionId`.
- **Se crea todo en la transacción del lote**, junto con el ranking: el torneo en grupos en curso con su slug, inscripción cerrada y precio 0; las inscripciones, pagadas por fuera con monto 0; las zonas como sorteo confirmado, con la siembra del ranking recién importado y los empates al azar ([decisión 013](013-empates-en-la-siembra.md)); y los partidos con sus resultados. Si la planilla trae la tabla de mejores terceros, se activa `completarCampeonato` ([decisión 164](164-mejores-terceros-completan-el-campeonato.md)).
- **Un abandono se guarda como lo cuenta la planilla, si los números dan bien** ([decisión 166](166-el-abandono-importado-vale-como-la-planilla.md), que reemplaza en esto a la [059](059-abandono-sin-sets.md)). Si no, se guarda como W.O. y la revisión marca las filas que no coinciden.
- **Deshacer** ([decisión 118](118-importacion-por-excepcion.md)) también deshace los torneos:
  - **Primero se evalúan y se borran los torneos, y después los jugadores**, con la regla que ya existía. Un jugador que solo estaba inscripto en un torneo borrado queda sin actividad y se borra.
  - **Un torneo se borra solo si no tuvo actividad después de la importación.** Cuenta como actividad: un resultado cargado o corregido después de confirmar (`Partido.actualizadoEn` contra `ImportacionPadron.confirmadaEn`, con 5 segundos de margen); una fecha coordinada; un resultado propuesto por un jugador; un evento de coordinación; el cierre de zonas, un partido de cuadro o el cierre del torneo; un pago real (MercadoPago o con monto mayor a 0); y puntos dados al ranking.
  - **El resultado dice qué torneos se borraron y cuáles quedaron, con el motivo.**
  - Lo que se creó en el circuito (categorías, torneos del calendario) queda, como antes.

## Por qué

- **Las planillas reales se equivocan, y el sistema no puede heredar el error.** Si valía la planilla, el ranking de la zona F de la Segunda quedaba con Ceccani 3.º y no con Michieletto, que ganó más games y le ganó el cruce. Con la auditoría, vale lo que calcula el sistema con el reglamento, y la organización ve las dos versiones al lado antes de decidir.
- **Por excepción, porque la revisión de todo es el costo que la 118 ya descartó.** Las zonas buenas entran solas; la persona mira las que tienen un problema.
- **No adivinar cuál lado de un cruce es el correcto.** Una celda que no cierra se crea como partido sin resultado: la organización lo carga con el marcador que le confirmen los jugadores, y nada entra a las tablas con un dato dudoso.
- **Opción A para las fechas:** quien importa un torneo en curso sabe hasta cuándo se juegan las zonas. Un partido con resultado no necesita fecha, y las fechas de los cuadros salen del cierre de zonas, no de la fecha de inicio. B sumaba un estado, avisos, otra pantalla y otro PR para preguntar lo que la organización ya sabe.
- **Solo `importacionId`:** el momento de la importación ya está en la importación, y `fechasPorAclarar` no existe sin la opción B. Menos columnas que mantener.
- **El emparejamiento por palabras sin orden**, porque las planillas escriben los nombres en los dos órdenes («Hernández, Francisco», «Suazo Rodolfo»). Crear de más duplica jugadores en el padrón, que es lo que la 118 quiere evitar. Quien comparte un apellido con alguien del padrón puede ser otra persona, y eso se pregunta.
- **El abandono, como la planilla**, porque la planilla es lo que el circuito ya tiene escrito; el porqué está en la [decisión 166](166-el-abandono-importado-vale-como-la-planilla.md).
- **Deshacer los torneos solo sin actividad**, porque borrar un torneo con resultados cargados por la organización o pagos reales destruye trabajo que la importación no hizo. Un torneo recién importado y sin tocar es tan descartable como los jugadores que creó. **Torneos primero**, porque sus inscripciones eran lo que mantenía a los jugadores con actividad. Y **que el resultado diga qué quedó y por qué**, para que la organización sepa qué borrar a mano si quiere.

## Qué se resigna

- **El Excel con la grilla de zonas no se detecta, solo el PDF.** Pasa por el camino del ranking y no crea un torneo.
- **Un torneo que ya está en los cuadros no se puede importar.** La planilla de zonas es el último estado de las zonas, y no trae los cuadros.
- **Qué palabra es el apellido en un nombre sin coma lo decide el modelo** («Quiroga Lautaro»). Una conjetura equivocada se ve en la revisión si choca con el padrón, y si no, el jugador se crea con el orden al revés.
- **Los totales de la planilla no se guardan.** Se usan para auditar y se descartan: el sistema los recalcula.
- **Si la organización no sabe hasta cuándo se juegan las zonas, no puede confirmar el lote** cuando quedan partidos sin resultado.
- **El margen de 5 segundos** no ve una corrección hecha en los primeros segundos después de confirmar: si deshacen en ese instante, el torneo se borra con ella adentro. Es una ventana mínima, y el costo de achicarla es confundir lo que escribió la propia importación con una corrección.
- **Un torneo que queda al deshacer sigue su camino como cualquier otro:** la importación ya no lo borra, y si sobra se maneja desde su pantalla.
- **El marcador real de un abandono no se guarda**: o se completa como la planilla o queda como W.O. ([decisión 166](166-el-abandono-importado-vale-como-la-planilla.md)).
