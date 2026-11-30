# 166 — El abandono importado vale como lo cuenta la planilla

**Estado:** aceptada — 30 de noviembre de 2026. Reemplaza en parte a la [059](059-abandono-sin-sets.md), para los abandonos importados.

## Contexto

Con la [decisión 059](059-abandono-sin-sets.md), un abandono se guarda sin sets y cuenta como un W.O.: 6-0 6-0 para quien siguió. Lo pidió la organización al probar *Cargar resultado*: elegir quién siguió, nada más.

La planilla de zonas de POLENTA, que importa la [decisión 165](165-importar-un-torneo-en-curso.md), cuenta el abandono distinto: **completa lo que faltaba a favor de quien siguió**.

- «6/3 2/0 Wo», donde siguió el de la fila, lo cuenta como 6-3 6-0.
- «6/3 4/6 Wo», donde siguió el rival, lo cuenta como 6-3 4-6 y el super tie-break para el rival: un set y un game.

Con la 059 en la importación, la Dif SET y la Dif game de esas filas no coincidían con las del sistema, y la 165 lo resolvía aceptando tres formas de contar y guardando siempre el abandono como W.O. El resultado era que una zona sin errores de la planilla igual mostraba diferencias, y el torneo importado tenía en la tabla números distintos de los que el circuito ya tenía escritos.

## Opciones consideradas

- **A. Solo en la importación.** El abandono vale como lo cuenta la planilla, siempre que los números den bien; si una fila da mal porque la planilla la calculó mal, se avisa. Elegida.
- **B. La regla general «completar», en lugar de la 059, para toda carga.**
  - En contra: deshacía lo que pidió la organización al probar la carga (no cargar el marcador hasta el abandono).
  - En contra: cambiaba *Cargar resultado* y la carga desde la app, y la app necesitaría otro APK.
- **C. Dejar la 059 también en la importación**, con las tres formas aceptadas (la 165 tal como estaba).
  - En contra: las tablas del torneo importado no coinciden con las de la planilla, y la revisión pide aceptar una diferencia que no es un error.

## Decisión

Opción A.

- **En la cuenta:** un partido `ABANDONO` **con sets que cierran el partido** (todos terminados y el que siguió con más) se cuenta con esos sets y su ganador, igual que uno jugado. Cualquier otro `ABANDONO` sigue como en la 059: 6-0 6-0. Eso incluye el que no tiene sets, que es lo que guardan *Cargar resultado* y la app, y el de antes de la 059, que guardó el marcador hasta el abandono («6-3 2-1») y nunca contó: tampoco empieza a contar ahora.
- **En la importación**, la auditoría decide para cada cruce con abandono cómo se guarda:
  - Si la forma «completar» explica la fila de alguno de los dos jugadores (la Dif SET y la Dif game juntas), el partido se guarda como `ABANDONO` **con los sets completados**. Así la cuenta del sistema da lo mismo que la planilla.
  - Cómo se completa: el set sin terminar, a favor de quien siguió, a 6 contra los games del otro (7-5 o 7-6 si el otro tenía 5 o 6); si después quedan un set para cada uno, se agrega el super tie-break 10-0 para quien siguió; si el abandono fue en el primer set, se agrega un segundo set 6-0 para quien siguió.
  - Los sets completados tienen que pasar las reglas del torneo, como un partido jugado; si no, el partido se crea sin resultado, como cualquier otro que no pasa.
  - Si ninguna fila se explica con «completar» (la planilla contó solo lo jugado, o las dos filas están mal), el partido se guarda sin sets, como en la 059, y las filas que no coinciden quedan marcadas como un problema común.
- **Control C3 de la auditoría:** la cuenta del sistema se hace con lo que se va a guardar. Ya no hace falta aceptar «cualquiera de las tres formas», y los problemas de una fila con abandono son como los demás: «la Dif SET dice -2 y da -3. Se guarda -3.»
- **Corregir** un abandono importado desde *Cargar resultado* lo deja como la carga a mano: sin sets ([decisión 028](028-correccion-de-resultados.md)).
- **En las pantallas**, un abandono con sets se ve con su marcador y la marca «ab.», como ya se dibujaba el de antes de la 059. La ficha lo cuenta como jugado ([decisión 073](073-el-wo-no-cuenta-en-la-ficha.md)).

## Por qué

- **La planilla es la fuente de lo que el circuito ya cree.** Si «completar» explica los totales de una fila, esa es la regla con la que POLENTA los calculó, y guardarlo así hace que el torneo importado muestre las tablas que ellos tenían.
- **Solo si los números dan bien.** Completar un abandono sin que los totales lo confirmen sería inventar un marcador. Lo explican los totales de la planilla, no un supuesto nuestro.
- **No tocar la carga a mano ni la app.** La 059 la pidió la organización y funciona; cambiarla suma un APK a días de la entrega por un caso que solo existe al importar.
- **Un caso donde la planilla está mal sigue visible.** Si ninguna forma explica la fila, el abandono queda como W.O. y las filas que no coinciden se marcan: la organización decide.

## Qué se resigna

- **Conviven dos reglas.** El mismo abandono cuenta distinto si se importó que si se cargó a mano.
- **La ficha muestra el marcador completado**, no el que había cuando se abandonó: «6/3 2/0 Wo» figura como 6-3 6-0.
- **Si la planilla contó solo lo jugado**, eso no se puede guardar como sets, y el abandono queda como W.O. con aviso.
- **La regla mira el marcador, no de dónde vino.** Un abandono cargado de otra forma con un marcador que cierra el partido también contaría con sus sets. Hoy no hay cómo cargarlo: *Cargar resultado* y la app guardan el abandono sin sets.
