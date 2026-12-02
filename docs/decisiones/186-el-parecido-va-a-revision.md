# 186 — Un nombre que se parece a alguien del padrón va a revisión

**Estado:** aceptada — 2 de diciembre de 2026. Reemplaza en parte a la [decisión 168](168-los-buscadores-toleran-errores.md): lo que propone el sistema en la importación sigue sin vincular a nadie por un parecido, pero ya no crea al jugador sin preguntar.

## Contexto

En la base publicada aparecieron jugadores repetidos, con un error de tipeo entre uno y otro y en la misma categoría: «Marcelo Luconi» tiene los puntos del ranking importado y «Marcelo Lucconi» los 3 partidos del torneo importado después; lo mismo con «Marcelo Tomasela» y «Marcelo Tomasella», y con «Javier Villarruel» y «Javier Villarroel».

La causa es que la importación es exacta (decisiones 118 y 168), para que un parecido no vincule a nadie solo. El efecto no buscado es que tampoco pregunta:

- **Torneo en curso:** el emparejamiento vincula si el nombre es exacto y manda a revisión si lo contiene o si el apellido es idéntico. Si no, crea un jugador nuevo.
- **Ranking:** el código confía en el modelo, y si dice que es nuevo solo lo frena un apellido idéntico en el padrón.

## Opciones consideradas

1. **El parecido va a revisión.** Nunca se vincula ni se crea solo.
   - En contra: más filas para revisar.
2. **Vincular solo si es casi igual y de la misma categoría.**
   - En contra: puede juntar a dos personas reales distintas sin que nadie lo vea, y va contra la decisión 118.
3. **Dejarlo exacto y arreglar los repetidos después.**
   - En contra: cada repetido parte el ranking y las fichas hasta que alguien lo nota.

## Decisión

Opción 1.

- **Qué es «se parece».** Cada palabra significativa del nombre importado se parece a alguna palabra entera del nombre del padrón, sin tildes ni mayúsculas y en cualquier orden. La tolerancia es la de la 168 (1 error hasta 5 letras y 2 desde 6), medida contra la más corta de las dos palabras. No es el prefijo de los buscadores: ese existe para escribir de a poco. Las palabras de menos de 3 letras (de, la, iniciales) no cuentan; si no queda ninguna, tienen que ser iguales.
- **Torneo en curso:** si no hay coincidencia exacta ni por contener el nombre, y hay parecidos, la fila va a revisión con el motivo «Se parece a Marcelo Luconi, del padrón» y los parecidos como candidatos.
- **Ranking:** si el modelo no la vincula y hay un parecido entre los jugadores activos, la fila va a revisión con el mismo motivo, y la revisión ofrece al parecido para vincularlo con un clic.
- **No cambia:** lo exacto se sigue vinculando solo, la IA sigue proponiendo, y los buscadores de la web y la app son los mismos.

## Por qué

- **Un repetido cuesta más que un clic.** Parte el ranking y la ficha en dos, y arreglarlo después es trabajo de la organización.
- **El sistema no puede saber si son la misma persona.** Preguntar es lo único que no se equivoca: la 118 ya dijo que un parecido no vincula, y ahora tampoco se crea sin preguntar.
- **Comparar palabras enteras** evita que «Marcelo Luc» o un nombre de pila compartido llenen la revisión: el apellido también tiene que parecerse.

## Qué se resigna

- **Más filas para revisar.** Dos personas distintas con nombres parecidos piden un clic.
- **Los apellidos muy distintos** («Ríos» y «Rivas») no se detectan: la tolerancia es corta a propósito.

Los repetidos que ya existen se arreglan con «Unir con…» en el padrón, que va en otro cambio con su propia decisión.
