# 168 — Los buscadores filtran desde la tercera letra y toleran errores de tipeo

> **Reemplazada en parte por la [decisión 186](186-el-parecido-va-a-revision.md):** lo que propone el sistema en la importación sigue sin vincular a nadie por un parecido, pero ya no crea al jugador sin preguntar: un nombre parecido va a revisión.

**Estado:** aceptada — 30 de noviembre de 2026. Reemplaza en parte a la [decisión 146](146-buscar-por-nombre-y-apellido.md): la búsqueda sigue siendo por nombre, apellido o los dos, pero deja de ser exacta.

## Contexto

Con la 146, cada palabra escrita tenía que estar tal cual dentro del nombre. Un error de tipeo, algo común en el celular, dejaba la lista vacía: "tpmas" no encontraba a Tomás, y quien no sabía si el apellido era "Pérez" o "Peres" no encontraba a nadie. Además los buscadores filtraban desde la primera letra (Inscribir a mano, desde la segunda), y con una o dos letras casi todos coinciden: la lista saltaba sin acotar nada.

Los buscadores son los de Jugadores, Inscripciones, Inscribir a mano y el ranking público en la web; la búsqueda de la inscripción del jugador en la API; y Comparar y los partidos de la ficha en la app.

## Opciones consideradas

1. **Errores por palabra:** cada palabra escrita puede tener errores contra el comienzo de alguna del nombre. Un error es una letra cambiada, de más, de menos o dos vecinas invertidas.
   - En contra: con 3 o 4 letras aparece algún nombre parecido de más.
2. **Errores y fonética:** lo mismo, y además b/v, s/z/c, y/ll y la h muda cuentan como iguales.
   - En contra: más falsos parecidos, y una regla más difícil de explicar.
3. **Solo fonética.**
   - En contra: no tolera los tipeos de teclas vecinas, que son los más comunes en el celular.

## Decisión

Opción 1, elegida por el grupo.

- **Hasta la tercera letra no se filtra.** Las listas (Jugadores, Inscripciones, ranking, la app) se ven enteras; Inscribir a mano y la inscripción del jugador no muestran nada.
- **Errores permitidos por palabra escrita:** ninguno con menos de 3 letras, 1 de 3 a 5 y 2 desde 6. Una palabra que está tal cual dentro del nombre no tiene errores, como antes.
- **Se compara con el comienzo de cada palabra del nombre,** así tolera errores mientras se escribe: "tpm" ya encuentra a Tomás.
- **Una sola regla en `packages/shared`,** `coincideConLaBusqueda`, para la web, la app y la API. Donde se elige uno de una lista corta (Inscribir a mano, la inscripción del jugador), primero van los que tienen menos errores. Las listas largas conservan su orden: el ranking sigue por puesto.
- **No tolera errores lo que propone el sistema:** el "¿Sos…?" de la inscripción sigue buscando el apellido de la cuenta tal cual, y la importación sigue con `coincideConElNombre`, exacta. Ahí nadie tipeó nada, y un parecido podría vincular a otra persona.

## Por qué

- **Un error de tipeo no deja la lista vacía,** que era el caso más frustrante en el celular.
- **Tres letras ya acotan:** antes, la lista cambiaba con cada letra sin ayudar a encontrar a nadie.
- **Es una regla que se explica en una frase** y se prueba con tests unitarios, sin un listado de sonidos equivalentes.

## Qué se resigna

- **Con 3 o 4 letras aparecen parecidos de más:** "ana" también trae a quien empieza con "ama". Se resuelve escribiendo una letra más.
- **Una palabra de hasta 5 letras con dos errores no encuentra a nadie:** "Peses" no encuentra a Pérez.
- **Con una o dos letras no se filtra,** aunque alguien quiera ver solo los que empiezan con "Z".
- **Los buscadores de la app cambian recién con un APK nuevo.**
