# 188 — En la app, un set cargado que no puede terminar así va en rojo

**Estado:** aceptada — 2 de diciembre de 2026. Reemplaza en parte a la [099](099-los-errores-no-son-rojos.md), solo para los sets de *Cargar el resultado* en la app.

## Contexto

Con los sets en vertical ([decisión 183](183-los-sets-se-cargan-en-vertical.md)), la fila de quien tenía más games pasaba a lima en cuanto había dos números distintos, aunque el set no pudiera terminar así: un 4-1 se veía "lo ganaste vos", en lima, y el error recién aparecía abajo, en texto negro, lejos de la tarjeta. Al probar el APK, el grupo pidió que se vea en rojo hasta que el resultado sea válido.

## Opciones consideradas

1. **La tarjeta del set en rojo** (borde `rojo`, fondo `rojo-fondo` y "todavía no es un set terminado" en `rojo-texto`) mientras el set tenga los dos números y no sea un resultado posible; en lima el ganador recién cuando lo es.
   - En contra: design.md reserva el rojo para lo vencido, y la [decisión 099](099-los-errores-no-son-rojos.md) deja los errores en negro.
2. **Sin color hasta que el set sea válido**, y el error en negro, como dice la 099.
   - En contra: es lo que el grupo pidió cambiar: el set mal cargado no se distingue de uno a medio cargar.

## Decisión

La opción 1. Lo pidió el grupo.

- **Cada set se evalúa solo**, con `setBienTerminado` de `packages/shared`, que usa las mismas reglas que el schema del resultado: a G games, G a G−2 o menos, G+1 a G−1 o G+1 a G; el super tie-break, P a P−1 como máximo.
- **Con un número vacío, la tarjeta queda neutra.** Con los dos y válido, la fila del ganador va en lima claro y el encabezado dice quién lo ganó.
- **El mensaje de abajo y el botón no cambian**: el resultado entero se sigue validando con el schema del torneo.

## Por qué

- **El error se ve donde está**, en la tarjeta del set, y el lima ya no dice "ganaste" de un set que no existe.

## Qué se resigna

- **El rojo deja de ser solo "vencido"** en esta pantalla de la app. La web sigue con los errores en negro.
