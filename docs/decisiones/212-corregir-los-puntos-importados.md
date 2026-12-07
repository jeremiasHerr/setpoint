# 212 — Corregir los puntos importados

**Estado:** aceptada — 7 de diciembre de 2026.

## Contexto

Los puntos de un jugador no se podían cambiar. El ranking es la suma de sus casilleros, uno por torneo del calendario, y cada casillero es el movimiento más reciente de ese torneo ([decisión 001](001-calculo-del-ranking.md)). Los movimientos salen de dos lugares: la importación de la planilla y el cierre de un torneo jugado en Setpoint.

Un error del segundo ya tiene arreglo: se corrige el resultado y los puntos se recalculan ([decisión 055](055-correccion-despues-del-cierre.md)). Uno del primero, no: si la planilla tenía un número mal, o la importación lo leyó mal, la única salida era deshacer la importación entera y volver a subirla. Y eso solo mientras nadie hubiera tocado lo que creó.

El schema tenía desde el principio un motivo `AJUSTE_MANUAL`, pensado como un movimiento sin casillero que se suma al total. Ninguna pantalla lo creaba.

## Opciones consideradas

1. **Corregir un casillero:** cambiar los puntos de un torneo del calendario, con un movimiento nuevo de ese mismo casillero.
   - En contra: si el casillero salió de un torneo jugado en Setpoint, el número queda distinto del resultado, y una corrección posterior del resultado no se vería.
2. **Un ajuste sobre el total, sin casillero,** con un motivo.
   - En contra: no vence nunca, porque no hay casillero que lo reemplace; y el total deja de ser la suma de los casilleros de la planilla. La 055 ya lo descartaba como arreglo: «un ajuste manual que nadie entiende después».
3. **Pisar el total.**
   - En contra: no hay dónde guardarlo sin volver al campo de puntos mutable que descarta 02-dominio §7.3, y el próximo reemplazo de un casillero lo desarmaría.

## Decisión

La opción 1, solo para los casilleros que no salieron de un torneo jugado en Setpoint, elegida por el grupo. Se corrige en cualquier momento desde *Jugadores*, no solo al importar.

- **Dónde:** una sección «Puntos en la categoría» en el panel del jugador, con un renglón por torneo del calendario: los puntos, de dónde salieron y «Corregir» (o «Cargar», si está vacío). Se corrige de a uno; Enter guarda y Escape cancela.
- **Qué se puede corregir:** un casillero que vino de la planilla, uno corregido antes y uno vacío. No el de un torneo jugado en Setpoint, que dice de qué torneo salió y que se corrige desde su resultado; ni uno vacío de una edición que se jugó en Setpoint, porque no la jugó.
- **Cómo se guarda:** un movimiento `AJUSTE_MANUAL` con la etapa del casillero y **la fecha del movimiento que corrige**. Con la misma fecha gana el de id más alto, así que reemplaza al corregido, sigue siendo la misma edición («Primavera 25») y el próximo torneo de ese calendario que se cierre lo reemplaza. El corregido queda guardado, y de ahí sale el «antes».
- **Un casillero vacío** toma la fecha de esa edición en la categoría: la de los demás jugadores. Si nadie tiene puntos en ese torneo del calendario, el 1° de enero del año de la planilla importada, como los importados ([decisión 008](008-fecha-de-los-movimientos-importados.md)).
- **Deshacer la importación borra la corrección** de un casillero suyo: la corrección hereda la importación del movimiento que corrige ([decisión 118](118-importacion-por-excepcion.md)). La de un casillero vacío no tiene importación y queda.
- **Solo con ranking:** sin ranking en el circuito, de baja o sin categoría, el panel no muestra la sección y la API responde `JUGADOR_SIN_RANKING`.

## Por qué

- **El error que no tenía arreglo es el de la planilla:** el del torneo ya se corrige desde el resultado, y así cada número se arregla donde nació.
- **Corregir el casillero mantiene el modelo:** el total sigue siendo la suma de los casilleros, y la corrección vence como cualquier otro, cuando vuelve el torneo.
- **Nada se pisa:** el movimiento corregido queda, y el panel dice qué había antes.
- **No hace falta migración:** `AJUSTE_MANUAL` ya existía, y el cálculo del ranking ya tomaba el más reciente de cada casillero.

## Qué se resigna

- **Dar o sacar puntos por algo que no es un torneo,** como una sanción. El reglamento de POLENTA no lo prevé; si hiciera falta, es la opción 2, con sus contras.
- **Corregir a mano un casillero de un torneo jugado:** hay que ir al resultado, aunque el error sea de la tabla de puntos.
- **Quién corrigió no se ve:** el movimiento dice «Corregido a mano», sin el administrador.
