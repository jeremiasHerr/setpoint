# 196 — El cara a cara con el encabezado del organizador y el récord contra cada rival

**Estado:** aceptada — 4 de diciembre de 2026.

## Contexto

Con la [decisión 190](190-la-ficha-con-el-encabezado-del-organizador.md), quien administra el circuito ve la ficha del jugador con su encabezado. Pero «Comparar con otro jugador» lo llevaba al cara a cara (`/c/:slug/jugadores/:id/cara-a-cara`), que seguía con la banda pública: perdía el menú (Inicio, Circuito y Jugadores) y el fondo blanco, como pasaba antes con la ficha. Además, la lista para elegir rival era una columna de 480 px con el nombre y «1 partido» en cada fila. En la compu quedaba casi toda la pantalla vacía, y la lista no decía nada del cruce hasta que se abría.

## Opciones consideradas

1. **La tarjeta noche de la ficha y el récord contra cada rival.** La pregunta va como título de la tarjeta, con los puntos y el puesto del jugador. Cada rival muestra cuántas veces le ganó y le perdió, y quién va ganando, en palabras. Desde 1024 px, la lista va en dos columnas. La API suma `ganados` y `perdidos` a cada rival.
   - En contra: toca la API y `packages/shared`.
2. **La lista y la comparativa juntas en la compu**: los rivales a la izquierda y el cara a cara del elegido a la derecha.
   - En contra: es el cambio más grande, y la ficha arma sus dos columnas de otra forma.
3. **Solo el ancho y la tarjeta**, sin tocar la API.
   - En contra: la lista sigue diciendo solo «1 partido».

## Decisión

La opción 1. La eligió el grupo.

- **Quien administra el circuito** ve el cara a cara con su encabezado en Jugadores, sobre fondo blanco, con las migas «Jugadores › el jugador › Cara a cara» y, con un rival, «… › Cara a cara › el rival». Con las migas no hace falta el link de vuelta. El encabezado es el mismo de la ficha, `EncabezadoDeJugadores`, que ahora comparten las dos páginas.
- **Cualquier otra persona** lo sigue viendo con la banda del circuito, ahora con el ancho de la ficha.
- **Ganados y perdidos se cuentan como el resumen del cara a cara:** el W.O. suma en la cantidad de partidos, pero no como ganado ni perdido, porque no se jugó ([decisión 073](073-el-wo-no-cuenta-en-la-ficha.md)). Un rival con el que solo hubo W.O. dice «Solo un W.O.».
- **Los puntos y el puesto de la tarjeta salen de la ficha**, con la misma consulta de la web. Se llega desde la ficha, así que casi siempre ya está en la caché.
- **La comparativa con un rival** queda en 720 px de ancho, con el panel más grande en la compu y el mismo radio que la tarjeta de la ficha.

## Por qué

- **Quien administra no sale de su web** al comparar, como ya pasaba con la ficha.
- **La lista ya dice cómo le fue con cada rival** antes de abrirlo, que es lo que se viene a buscar.
- **Los campos nuevos no rompen la app**, que usa la misma ruta y sigue leyendo `partidos`.

## Qué se resigna

- **La misma página se ve distinta según quién la mira**, como la ficha.
- **Un pedido más** cuando se entra al cara a cara sin pasar por la ficha, desde un link compartido.
