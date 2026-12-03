# 192 — La ficha del jugador, sin la columna del torneo

**Estado:** aceptada — 3 de diciembre de 2026. Reemplaza en parte a la [190](190-la-ficha-con-el-encabezado-del-organizador.md).

## Contexto

Con la [decisión 190](190-la-ficha-con-el-encabezado-del-organizador.md), quien administra el circuito y llega a la ficha desde un torneo la veía con la columna de las pantallas de ese torneo al costado, o sus pestañas en el celular. Al probarla, el grupo pidió sacarla: la ficha es de un jugador, no una pantalla del torneo, y la columna le quitaba ancho sin llevar a nada de la ficha.

## Opciones consideradas

1. **Sin la columna ni las pestañas**, con el encabezado del organizador y las migas «Inicio › el torneo › el jugador», que ya vuelven al torneo.
   - En contra: para ir a otra pantalla del torneo hay que pasar por él.
2. **Dejar la columna** como decía la 190.
   - En contra: es lo que el grupo pidió sacar.

## Decisión

La opción 1. Lo pidió el grupo.

- `EncabezadoDelTorneo` suma `sinPantallas`: sin la columna, sin las pestañas del celular y sin el margen para la columna. La ficha lo usa, y su página ya no deja `md:pl-16`.
- El resto de la 190 sigue: el encabezado del organizador, el fondo blanco, las migas hasta el jugador y la tarjeta noche.

## Por qué

- **La ficha usa todo el ancho**, y lo que se busca en ella no está en las pantallas del torneo.
- **Volver al torneo sigue a un clic**, desde las migas.

## Qué se resigna

- **Pasar de la ficha a otra pantalla del torneo** lleva un paso más.
