# 176 — La dirección del circuito es la de sus links

**Estado:** aceptada — 30 de noviembre de 2026. **Reemplazada en parte por la [226](226-la-pagina-del-circuito.md):** `setpoint.com.ar/<circuito>` existe, y es la que muestran el registro y *Tu circuito*.

## Contexto

Al registrar una organización, debajo del nombre, la pantalla decía `setpoint.com.ar/tu-circuito · así lo van a ver los jugadores`, y *Tu circuito* mostraba una caja "Dirección pública" con `/polenta`. Esa dirección no existe: la web no tiene una ruta `/:slug`, y `setpoint.com.ar/polenta` cae en "No encontramos esa página".

El slug de la organización solo aparece en los links que se comparten: el del torneo, `setpoint.com.ar/inscripcion/<slug>/<torneo>` ([decisión 140](140-el-link-del-torneo-lleva-su-nombre.md)), y el del ranking, `setpoint.com.ar/c/<slug>/ranking` ([decisión 033](033-ranking-publico.md)). Lo encontró la revisión de la web del 30 de noviembre.

## Opciones consideradas

1. **Corregir el texto para que muestre los links reales.**
   - En contra: la dirección queda larga y menos linda para compartir.
2. **Que `setpoint.com.ar/tu-circuito` exista**, con una ruta `/:slug` que lleve al ranking si el circuito tiene, o a una página nueva con sus torneos abiertos.
   - En contra: una pantalla y un endpoint nuevos. Además hay que reservar los nombres que ya son rutas (`inicio`, `padron`, `circuito`, `ingresar`, `registro`, `torneos`, `c`, `i`, `inscripcion`…) y revisar los slugs que ya existen.

## Decisión

Opción 1, elegida por el grupo.

- **En el registro**, debajo del nombre: "Va en tus links: setpoint.com.ar/inscripcion/tu-circuito/…", con el slug que se va armando con el nombre.
- **En *Tu circuito***, la caja "Dirección pública" sale, porque el slug no se edita: lo asigna la API al registrar. Debajo del nombre va la misma ayuda, con el link del torneo y, si el circuito lleva ranking, el del ranking.

## Por qué

- **Dice lo que pasa hoy.** No promete una página que no existe, y quien prueba la dirección no termina en un error.
- **La ruta se puede sumar después** sin cambiar ningún link ya compartido.

## Qué se resigna

- **Una dirección corta para el circuito.** Para mandar a alguien al circuito, se comparte el link del ranking o el de un torneo.
