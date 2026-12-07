# 209 — El final de un torneo importado muestra cada zona al lado del PDF

**Estado:** aceptada — 7 de diciembre de 2026.

## Contexto

Al importar un torneo que ya empezó ([decisión 165](165-importar-un-torneo-en-curso.md)), *Importar planilla* terminaba en una tarjeta por torneo creado ([decisión 171](171-historial-de-importaciones.md)): el nombre, cuántos inscriptos, partidos con resultado y para jugar, y dos botones noche, «Abrir el tablero» y «Ver en vivo». No decía si las zonas habían quedado como en el PDF, que es lo primero que la organización quiere saber: la auditoría encuentra errores en la planilla, y vale lo que calcula el sistema. Un jugador que abre el link y se ve en otro puesto le pregunta a la organización, y la organización no tenía dónde verlo sin abrir la planilla y el tablero, zona por zona.

El final de una importación con puntos ya se puede comprobar contra el archivo ([decisión 208](208-el-final-de-la-importacion-se-puede-comprobar.md)). El de un torneo no.

## Opciones consideradas

1. **El final muestra el torneo y lo compara con el PDF.** La tarjeta noche con los partidos de zona que entraron con su resultado, una marca por partido; debajo, cada zona como quedó, con el puesto que tenía en el PDF al margen y, si cambia, por qué. Al costado, el tablero, el link en vivo y lo que sigue. Deshacer, al final.
2. **Ir directo al tablero**, con un aviso que se ve una sola vez: «Importamos Primavera 26 · Segunda: 42 de 48 partidos». Es un paso menos y el tablero es donde se sigue el torneo, pero el tablero no sabe qué decía el PDF, y el aviso desaparece.
3. **Ordenar la tarjeta de siempre**: las cifras más grandes y un solo botón principal. Se ve mejor, pero sigue sin poder comprobarse nada.

## Decisión

La opción 1, para toda importación confirmada que creó torneos y no trae planillas de ranking. En un lote mixto manda el final del ranking, y debajo van, por cada torneo, su tarjeta y su comparación.

- **El título** dice dónde quedó: «Primavera 2026 · Segunda ya está en Setpoint», o «Tus 2 torneos ya están en Setpoint». Con varios, se elige el torneo con un botón por cada uno.
- **La tarjeta noche** tiene los partidos de zona con su resultado sobre el total, en grande, y la barra de marcas con una marca por partido, en un bloque por zona: `papel` los que entraron con su resultado y punteada `pizarra-400` los que faltan, que es *pendiente* en todo el sistema. Debajo, tres datos: inscriptos y cuántos entraron nuevos al padrón, con el punto lima; cuántas zonas y quiénes pasan al Campeonato, con la misma cuenta que arma los cuadros; y cuántas zonas quedaron distintas del PDF.
- **Compará con tu PDF.** Una tabla por zona, con un botón por zona que dice si es igual o distinta. Tiene a la izquierda una columna gris con el puesto que tenía en el PDF, la misma forma que la fila de la planilla del final del ranking; en noche si cambia. Al lado, el puesto, los partidos ganados, los sets, la diferencia de sets, los games y la diferencia de games del sistema; si el PDF decía otro total, va debajo, chico. Abre en la primera zona con un jugador que cambia de puesto, que es lo que se nota en el link.
- **Por qué.** Debajo de la zona, una línea por cada diferencia: en negrita lo que dice el PDF, y después por qué. Un total distinto es que los resultados de la grilla dan otro número. Dos jugadores al revés se explican con la misma frase del tablero y del torneo en vivo, el criterio de la cascada que los separa con las cifras de cada uno. Si no los separa ninguno, quedan en el orden de los renglones del PDF, porque el ranking al inicio del torneo no existía.
- **Lo que guarda la importación.** Para explicar un puesto hacen falta los sets y los games ganados, que el PDF no tiene: la auditoría guarda la fila de la zona que calcula el sistema, con el criterio que la separa del siguiente. Y el resumen de cada hoja guarda el torneo que creó, para saber de qué PDF salió cada torneo.
- **Es el torneo al importarlo**, no el de ahora: lo que se compara es el PDF. Lo de después se sigue en el tablero.
- **El botón principal es abrir el tablero**, que es donde se cargan los partidos que faltan y se cierran las zonas. El link en vivo se copia desde su tarjeta.

## Por qué

Importar un torneo es pasarlo de la planilla a Setpoint a mitad de camino, y el final es cuando la organización decide si lo comparte con el grupo. Con el puesto del PDF al lado del que vale, y una línea que dice por qué cambió, puede contestarle a un jugador antes de que pregunte. El tablero (opción 2) no sabe qué decía el PDF, y una tarjeta mejor ordenada (opción 3) dice cuánto, pero no qué.

Es la misma forma que el final del ranking: una tarjeta noche con lo que pasó, una tabla para comprobarlo contra el archivo y lo que sigue al costado. Quien importa las dos planillas ve una sola pantalla.

## Qué se resigna

- Una pantalla más larga y con más piezas que la tarjeta de antes.
- La comparación es una foto del momento de importar: si después se carga o se corrige un resultado, no cambia.
- Las importaciones de antes de esta decisión no tienen los sets ni los games ganados: la tabla no los muestra y un puesto distinto se explica con una frase general. La que no se puede emparejar con su PDF muestra solo la tarjeta noche, sin zonas.
