# 208 — El final de la importación muestra el ranking como quedó, con la fila de la planilla

**Estado:** aceptada — 6 de diciembre de 2026.

## Contexto

Al confirmar una importación con puntos, *Importar planilla* terminaba en una tarjeta angosta: «Listo, el padrón quedó actualizado», una oración con cuántos jugadores entraron solos y tres botones (Ver el padrón, Importar otra planilla, Deshacer la importación). No decía qué había pasado con el ranking, que es lo que la organización acaba de subir, ni le daba forma de comprobarlo contra su archivo sin salir de la pantalla. Lo que la importación hace sola ([decisión 118](118-importacion-por-excepcion.md)) solo da confianza si se puede mirar.

## Opciones consideradas

1. **El final muestra el resultado.** Una tarjeta noche con cuántos jugadores entraron, una marca por cada uno (nuevos y que ya estaban), los torneos del calendario y los casilleros cargados; abajo, el ranking como quedó, con la fila de la planilla de cada jugador a la izquierda; al costado, el link del ranking para compartir y lo que sigue. Deshacer, al final.
2. **Ir directo al padrón**, con un aviso que se ve una sola vez: «Importamos 42 jugadores». Es un paso menos, pero el padrón no muestra puntos ni de qué fila salió cada uno, y el aviso desaparece.
3. **Mantener la tarjeta y sumarle cifras**: casilleros, torneos del calendario, el link. Más información, pero sigue sin poder comprobarse nada.

## Decisión

La opción 1, para toda importación confirmada que dejó puntos en el ranking. La que solo crea torneos o solo trae jugadores sin puntos sigue con el final de siempre, y en un lote mixto las tarjetas de los torneos creados van debajo del ranking.

- **La fila de la planilla.** La tabla tiene a la izquierda una columna gris con la forma del margen numerado del Excel: el número de fila de donde salió cada jugador. En un PDF o un texto pegado, que no muestran la fila, se llama «Renglón» y lleva su posición. Para eso, la importación guarda en el resumen de cada hoja qué jugador quedó en cada fila y si lo dio de alta ella; las importaciones de antes lo reconstruyen con los jugadores que crearon y la coincidencia de cada fila.
- **El ranking es el real**, el mismo del link público: puesto, casilleros y puntos calculados por el sistema, no los de la planilla. Si no coinciden, es lo que hay que ver.
- **Lima y pizarra.** En la tarjeta noche, la barra de marcas tiene una marca por jugador: lima los que entraron nuevos al padrón y `pizarra-400` los que ya estaban. Cada fila de la tabla lleva un punto del mismo color. Es un uso nuevo de la barra, no un estado más del tablero.
- **La llegada.** Al llegar desde Leer la planilla, Importar o Confirmar, las marcas se llenan de izquierda a derecha en poco más de medio segundo. Al volver a la página, o con «reducir movimiento», aparecen quietas.
- **El botón principal es copiar el link del ranking**, que es lo que la organización hace después en el grupo.

## Por qué

La importación es lo primero que hace un circuito que ya existe, y su final es cuando decide si confía en lo que hizo la IA. Con la fila al lado del puesto, se compara con el archivo abierto, renglón por renglón, sin buscar a nadie. El padrón (opción 2) no tiene puntos, y una tarjeta con más cifras (opción 3) dice cuánto, pero no qué.

## Qué se resigna

Una pantalla más larga y con más piezas que la tarjeta de antes, y un pedido más a la API: el ranking público. La tabla muestra los primeros 8 y el resto se abre con «Ver los N». Un jugador que se dio de baja después de importar ya no aparece en la tabla, aunque cuente en el resumen.
