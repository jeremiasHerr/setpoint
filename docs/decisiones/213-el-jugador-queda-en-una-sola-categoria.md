# 213 — En la importación, el jugador queda en una sola categoría

**Estado:** aceptada — 7 de diciembre de 2026.

## Contexto

Cuando una fila de la planilla va a revisión, *Importar planilla* ofrece vincularla con un jugador del padrón, darla de alta o no importarla. Las tarjetas decían el nombre del jugador con su categoría y sus partidos, «Es otro, darlo de alta · como Dante Valdivia» y «No importarlo · la fila queda afuera». No decían qué pasaba con los puntos, y al probar la importación no se entendía qué hacía cada una.

Había además una trampa. Vincular cargaba los puntos de la fila en la categoría de la planilla, pero no cambiaba la categoría del jugador, y cada ranking lista solo a los jugadores de su categoría. Si se vinculaba con alguien de otra categoría, los puntos quedaban guardados y no aparecían en ningún ranking. Pasa justo cuando un jugador figura en las planillas de dos categorías: Dante Valdivia, 7.º en Tercera y 43.º en Segunda.

El grupo confirmó que un jugador queda en una sola categoría: si queda en una, sus puntos de la otra se borran.

## Opciones consideradas

1. **Solo avisarlo:** cada opción dice lo que hace con los puntos, y la de vincular avisa cuando el jugador está en otra categoría.
   - En contra: se puede seguir vinculando así, y los puntos quedan sin verse.
2. **Preguntar en qué categoría queda:** vincular lo pasa a la de la planilla y le borra los puntos de la otra; quedarse en la suya es no importar la fila.
   - En contra: vincular hace más que cargar puntos, y deshacer la importación tiene que devolverle la categoría y los puntos.

Se eligió primero la 1. Al saber que un jugador queda en una sola categoría, el grupo pasó a la 2.

## Decisión

- **Cada opción dice lo que hace,** con los números de la fila:
  - «Le suma 100 puntos en Tercera».
  - «Jugador nuevo en Tercera, como Dante Valdivia, con 100 puntos».
  - «No se crea nadie. Sus 100 puntos en Tercera no se cargan».
- **Si el jugador sugerido está en otra categoría,** la fila pregunta en cuál queda:
  - «Queda en Tercera»: pasa de Segunda a Tercera, le suma los puntos de la fila y en negro dice «Se borran sus 50 puntos de Segunda».
  - «Queda en Segunda»: esta fila no se importa.
  - «Es otra persona: darlo de alta».
  - Abajo sigue la lista para reemplazarlo por otro jugador del padrón, que dice lo mismo si el elegido está en otra categoría.
- **Arranca en «Queda en Segunda»,** la categoría que ya tiene: nada se borra sin que alguien lo elija. Por lo mismo, esa fila nunca se importa sola, aunque la coincidencia sea segura.
- **Las filas de las dos planillas quedan atadas.** Elegir «Queda en Tercera» deja sin importar su fila de Segunda; elegir «Queda en Segunda» vincula esa fila con él. Dar de alta también deja sin importar la otra.
- **Al confirmar,** el jugador pasa a la categoría de la planilla y se borran todos sus movimientos de la otra. La importación guarda en el resumen de la hoja la categoría que tenía y los movimientos borrados.
- **Deshacer la importación** lo devuelve a su categoría con esos movimientos, y el aviso de «Deshacer» lo dice.
- Quien no tiene categoría no pregunta nada: vincularlo le asigna la de la planilla.

## Por qué

- **Es la regla del circuito:** un jugador juega en una sola categoría. Quedarse con los puntos de las dos no tiene sentido si solo se ve un ranking.
- **Con los números a la vista** la organización elige sabiendo adónde van los puntos y qué se borra.
- **Que las filas queden atadas** evita la contradicción de vincularlo en las dos planillas, que la API rechazaba recién al confirmar.
- **Guardar lo borrado** mantiene la promesa de que la importación entera se puede deshacer ([decisión 118](118-importacion-por-excepcion.md)).

## Qué se resigna

- **Se borran también los puntos de torneos cerrados en la otra categoría,** no solo los importados. El cierre de ese torneo deja de mostrar los de ese jugador, salvo que se deshaga la importación.
- **Solo vale al importar.** Cambiar la categoría desde *Jugadores* no borra nada; lo que pasa con los puntos en ese caso sigue abierto (abierta 7).
- **Tarjetas más altas,** con dos o tres líneas en lugar de una.
