# 215 — Después del cierre de la inscripción se siguen editando el nombre, las sedes y los cuadros

**Estado:** aceptada — 8 de diciembre de 2026.

## Contexto

Un torneo se editaba entero en borrador y con la inscripción abierta. Al cerrarse la inscripción en alguna categoría, «Editar el torneo» desaparecía y la API rechazaba cualquier cambio. El grupo quería cambiar el nombre de un torneo que ya se estaba jugando y activar «Completar el Campeonato con los mejores del puesto siguiente» ([decisión 164](164-mejores-terceros-completan-el-campeonato.md)) después del sorteo, y no había forma.

La edición se cerraba entera porque el formato lo usa el sorteo. Pero no todo lo del torneo se usa en ese momento: el cuadro consuelo y «Completar el Campeonato» recién se leen al cerrar las zonas, y el nombre y las sedes no cambian ningún partido.

## Opciones consideradas

1. **Abrir la misma edición con los campos que todavía se pueden cambiar,** y el resto fijo.
   - En contra: hay que decidir campo por campo hasta cuándo se puede.
2. **Un panel aparte, «Cambiar datos del torneo»,** desde el encabezado del torneo, con el nombre y el interruptor.
   - En contra: dos lugares para editar un torneo y una pantalla más.
3. **Solo el nombre y el interruptor,** en la edición de siempre.
   - En contra: el próximo dato que haga falta obliga a volver a tocarlo.

Se eligió la 1.

## Decisión

- **Qué se cambia en cada momento** lo dice la API en `queSeEdita`:
  - `completa`, en borrador o con la inscripción abierta en todas las categorías: todo, como antes.
  - `sin_cuadros`, con la inscripción cerrada y sin cuadros: el nombre, la descripción, las sedes, el cuadro consuelo y «Completar el Campeonato».
  - `datos`, con los cuadros armados en alguna categoría: el nombre, la descripción y las sedes.
  - Un torneo cancelado no se edita.
- **La API guarda solo esos campos** y lo demás de lo que llega se ignora. La web manda la convocatoria entera, como siempre.
- **«Editar el torneo» aparece en el encabezado del torneo en cualquier etapa.**
- **La página de edición muestra solo lo que se puede cambiar.** Arriba dice qué quedó fijo y por qué. El formato se lee en una línea, y con los cuadros armados los interruptores se ven apagados.
- El nombre cambia en todas las pantallas, pero no el link del torneo, que se armó al publicar ([decisión 140](140-el-link-del-torneo-lleva-su-nombre.md)).

## Por qué

- **Lo demás ya se usó:**
  - las categorías, el cupo y el precio, en las inscripciones;
  - las zonas, en el sorteo;
  - el sistema de juego, en los resultados cargados;
  - los plazos, en la fecha límite de cada partido;
  - el torneo del calendario, en el casillero del ranking.

  Cambiarlos dejaría lo guardado en contra de lo que dice el torneo.
- **Los cuadros se arman recién al cerrar las zonas,** y hasta ahí el cuadro consuelo y «Completar el Campeonato» solo cambian lo que muestran las tablas.
- **Una sola página de edición** se sigue encontrando donde siempre.

## Qué se resigna

- **Los plazos no se cambian para todos los partidos a la vez.** Para alargar uno está «Extender el plazo» en el tablero ([decisión 135](135-mas-acciones-del-tablero.md)).
- **Cambiar el cuadro consuelo en la fase de zonas no avisa a nadie.** Las tablas de zona cambian a quién mandan al consuelo, y los jugadores lo ven al abrirlas.
