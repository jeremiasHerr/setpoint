# 190 — Quien administra el circuito ve la ficha del jugador con su encabezado

**Estado:** aceptada — 3 de diciembre de 2026. Reemplazada en parte por la [192](192-la-ficha-sin-la-columna-del-torneo.md): la ficha ya no lleva la columna del torneo.

## Contexto

La ficha del jugador (`/c/:slug/jugadores/:id`) es una página pública ([decisión 074](074-entrada-a-la-ficha.md)): lleva la banda del circuito ([decisión 158](158-banda-del-circuito.md)) y el fondo niebla. Quien administra el circuito llega a ella desde las zonas del torneo en vivo y desde el ranking. Al entrar perdía el menú (Inicio, Circuito y Jugadores), la columna de las pantallas del torneo ([decisión 177](177-las-pestanas-del-torneo-en-una-columna.md)) y el fondo blanco de sus pantallas: parecía otra web. La ficha además apilaba tres tarjetas iguales para jugados, ganados y perdidos, y el gráfico de puntos quedaba suelto.

## Opciones consideradas

**Qué torneo muestra la columna del costado**

1. **El torneo desde el que se llegó**: el link de las zonas en vivo lo manda en el estado de la navegación, junto con la vuelta ([decisión 102](102-la-ficha-vuelve-a-donde-se-llego.md)). Sin torneo de contexto (desde Jugadores o desde el ranking), no hay columna.
   - En contra: un link compartido no la muestra.
2. **Siempre el torneo en juego del jugador.**
   - En contra: la API pública tendría que devolver el estado de cada pantalla del torneo, que es dato del organizador, y un jugador en dos torneos no tiene uno solo.

## Decisión

La opción 1. La eligió el grupo, sobre el lienzo *Ficha del jugador — rediseño*.

- **Quien administra ese circuito** (la sesión de la web es de su organización, el mismo chequeo de la [decisión 156](156-el-torneo-en-la-compu-y-su-vuelta.md)) ve la ficha sobre el fondo blanco. Con un torneo de contexto, el encabezado es el de las pantallas del torneo: el del organizador, las migas «Inicio › el torneo › el jugador» y la columna desde 768 px, o las pestañas debajo. Sin torneo, el del organizador en Jugadores, con «Jugadores › el jugador». `EncabezadoDelTorneo` suma `aqui`, la última miga, para una página que no es una de sus cinco pantallas.
- **Cualquier otra persona** la sigue viendo con la banda del circuito, como siempre.
- **Para todos**, la ficha abre con una tarjeta noche: la categoría, el nombre, los puntos, el puesto en lima y los puntos por torneo del calendario, con el mejor casillero en lima. Jugados, ganados y perdidos van en una franja con divisiones, y «Comparar con otro jugador» pasa a botón principal.

## Por qué

- **Quien administra no sale de su web** para mirar a un jugador: el menú, la columna y el fondo siguen ahí.
- **No hace falta nada nuevo en la API**: el torneo viaja con la vuelta, y la columna usa la consulta que ya tienen las pantallas del torneo.

## Qué se resigna

- **Desde un link compartido, quien administra ve la ficha sin la columna**, aunque el jugador esté en un torneo.
- **La misma página se ve distinta según quién la mira.**
