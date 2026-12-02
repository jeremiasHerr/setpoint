# 177 — Desde 768 px, las pantallas del torneo van en una columna de íconos

**Estado:** aceptada — 2 de diciembre de 2026. Reemplaza en parte a la [decisión 095](095-navegacion-del-torneo.md): desde 768 px, las pestañas de la franja pasan a una columna. Lo demás de la 095 sigue: las cinco pantallas, qué se abre, el motivo de las apagadas, las migas y "Editar el torneo". Debajo de 768 px no cambia nada, y la [decisión 110](110-pestanas-del-torneo-en-el-celular.md) sigue vigente.

## Contexto

Las pantallas de un torneo (Inscripciones, Zonas, Tablero, Resultados y Cierre) se recorren con las pestañas de la franja que está debajo del encabezado ([decisión 095](095-navegacion-del-torneo.md)). En el tablero, en *Cargar resultado* y en el Sorteo, que son largas, al bajar la franja se pierde, y para pasar a otra pantalla hay que volver a subir. Con los cuadros a todo el ancho ([decisión 172](172-la-carga-se-abre-junto-al-partido.md)), es justamente donde más se baja.

Se probó en un prototipo de dos maneras: primero, pestañas que se pliegan en una columna al bajar y vuelven al subir; después, una columna fija y fina, de íconos, que se abre con los nombres al acercar el mouse. El grupo eligió la segunda.

## Opciones consideradas

Cómo se navega en la compu:

1. **Pestañas que se pliegan en una columna al bajar** y vuelven a ser pestañas al subir.
   - En contra: la misma navegación tiene dos formas en una pantalla, y el contenido cambia de ancho al plegarse.
2. **Una columna fija de 64 px con íconos, que se abre a 232 px con los nombres** al acercar el mouse o llegar con Tab.
   - En contra: cerrada, hay que reconocer los íconos o pasar el mouse para leer los nombres. Ocupa 64 px del ancho todo el tiempo.
3. **Dejar las pestañas y fijarlas arriba al bajar**, debajo del encabezado.
   - En contra: suma 44 px fijos arriba a los 60 del encabezado, en pantallas que ya usan todo el alto.

En el celular, donde no hay mouse para abrir la columna:

- **a. Las pestañas en grilla de hoy** ([decisión 110](110-pestanas-del-torneo-en-el-celular.md)).
  - En contra: la navegación se ve distinta en la compu y en el celular.
- **b. Una barra abajo con íconos**, como en la app.
  - En contra: tapa 64 px abajo y choca con los botones fijos al pie, como el del Sorteo, y con el teclado.
- **c. La columna también en el celular.**
  - En contra: le saca un 18% del ancho a una pantalla de 360.

## Decisión

Opciones 2 y a, elegidas por el grupo.

- **Desde 768 px, la columna:** noche, fija a la izquierda debajo del encabezado, de 64 px, con un ícono por pantalla en el orden de siempre. La pantalla actual lleva el ícono en `lona` y una rayita `lona` al borde; las disponibles, `pizarra-400`; las apagadas, más tenues.
- **Se abre a 232 px por encima del contenido, sin correrlo,** al acercar el mouse o al llegar con Tab, y muestra los nombres. Al salir vuelve a 64. Cada ícono lleva su nombre en `aria-label` y `title`.
- **Una apagada sigue sin ser un link:** al tocarla, la misma línea debajo de la franja dice por qué.
- **La franja se queda** con las migas, el estado y "Editar el torneo"; pierde las pestañas.
- **Debajo de 768 px, las pestañas de siempre**: en fila desde 640, en grilla de tres columnas debajo (decisión 110).
- **Los íconos** son nuevos y siguen design.md §10: una persona que se suma (Inscripciones), la matriz de zona (Zonas), la barra de marcas con un partido pendiente (Tablero), el marcador (Resultados) y la copa (Cierre).

## Por qué

- **Las pantallas quedan a un clic desde cualquier punto de la página**, que era lo que faltaba en las pantallas largas.
- **El contenido no salta:** la columna abierta va por encima, y cerrada ocupa siempre lo mismo.
- **Es una sola pieza** en las cinco pantallas, como pedía la 095, y la regla de qué se abre sigue en la API.
- **En el celular no se toca lo que ya funciona**, y no aparece una barra fija abajo en la web.

## Qué se resigna

- **64 px del ancho en la compu**, todo el tiempo.
- **Los nombres a la vista:** con la columna cerrada se leen solo los íconos.
- **Una sola forma en todos los tamaños:** la compu tiene columna y el celular, pestañas.
- **Los contadores y "Ver el torneo en vivo"** que dibujaba el prototipo en la columna: los contadores ya se habían descartado en la 095, y el link en vivo ya está en el tablero ([decisión 084](084-ida-y-vuelta-a-la-pagina-en-vivo.md)).
