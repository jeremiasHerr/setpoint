# 213 — Las opciones de la importación dicen qué hacen

**Estado:** aceptada — 7 de diciembre de 2026.

## Contexto

Cuando una fila de la planilla va a revisión, *Importar planilla* ofrece tres opciones: vincularla con un jugador del padrón, darla de alta o no importarla. Las tarjetas decían el nombre del jugador del padrón con su categoría y sus partidos, «Es otro, darlo de alta · como Dante Valdivia» y «No importarlo · la fila queda afuera». No decían qué pasaba con los puntos, y al probar la importación no se entendía qué hacía cada una.

Había además una trampa. Vincular carga los puntos de la fila en la categoría de la planilla, pero no cambia la categoría del jugador, y cada ranking lista solo a los jugadores de su categoría. Si se vincula con alguien de otra categoría, o sin categoría, los puntos quedan guardados y no aparecen en ningún ranking. Pasa justo cuando un jugador figura en las planillas de dos categorías, el caso en que la revisión sugiere vincular.

## Opciones consideradas

1. **Solo avisarlo.** Cada opción dice lo que hace con los puntos, y la de vincular avisa cuando el jugador está en otra categoría.
   - En contra: la trampa sigue ahí; solo queda a la vista.
2. **Vincular también pasa al jugador a la categoría de la planilla,** con un aviso.
   - En contra: vincular haría más que cargar puntos, y toca el cambio de categoría, que sigue abierto (abierta 7 del README): qué pasa con los puntos que ya tenía en la otra.

## Decisión

Solo avisarlo, elegido por el grupo.

- **Vincular:** «Es Dante Valdivia, del padrón», con su categoría y sus partidos, y «Le suma 100 puntos en Tercera». Si está en otra categoría o en ninguna, en negro: «Está en Segunda: estos puntos de Tercera no se van a ver en ningún ranking». Lo mismo debajo de la lista para elegir otro jugador.
- **Dar de alta:** «Es otra persona: darlo de alta», con «Jugador nuevo en Tercera, como Dante Valdivia, con 100 puntos».
- **No importar:** «No importar esta fila», con «No se crea nadie y sus 100 puntos no se cargan».
- **El problema de las dos planillas** termina con lo que hay que hacer: «Juega en una sola categoría: elegí en cuál queda, y en la otra no lo importes».

## Por qué

- **La organización elige sabiendo adónde van los puntos,** que es lo único que cambia entre las tres.
- **No adelanta la respuesta a la abierta 7.** Mover de categoría al vincular decidiría qué pasa con los puntos de la otra sin haberlo consultado con el organizador.

## Qué se resigna

- **Se puede seguir vinculando con alguien de otra categoría,** y los puntos quedan sin verse hasta que se le cambia la categoría en *Jugadores*.
- **Tarjetas más altas,** con dos o tres líneas en lugar de una.
