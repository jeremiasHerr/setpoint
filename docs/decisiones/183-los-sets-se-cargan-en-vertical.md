# 183 — En la app, los sets se cargan en vertical

**Estado:** aceptada — 2 de diciembre de 2026

## Contexto

*Cargar el resultado* en la app ([decisión 127](127-resultados-de-los-jugadores.md)) era una grilla de casilleros: una fila por set y dos columnas, "Vos" y el rival, de 72 px cada una. Para cargar un set había que tocar un casillero, escribir con el teclado numérico, tocar el de al lado y volver a escribir, con el teclado tapando la mitad de la pantalla. El nombre del rival se cortaba en la columna, y no se veía quién había ganado cada set hasta mandar.

## Opciones consideradas

1. **Una tarjeta por set, con el jugador arriba y el rival abajo**, y en cada uno − y + a los costados del número, que también se puede escribir.
   - En contra: ocupa más alto; con el super tie-break son tres tarjetas.
2. **La grilla de hoy, con los casilleros más grandes.**
   - En contra: el teclado y el nombre cortado siguen igual.

## Decisión

La opción 1. Lo eligió el grupo, sobre el lienzo *Setpoint app — rediseño*.

- **Cada set es una tarjeta** con su nombre ("Set 1", "Super tie-break") y, debajo, dos filas: "Vos" y el nombre del rival, cada una con −, el número y +. Con los dos números, la fila de quien ganó el set pasa a lima claro y el encabezado dice "lo ganaste vos" o "lo ganó Santiago".
- **Los botones llegan hasta lo que permite el set**: los games más uno, o los puntos del super tie-break más uno. Escribiendo se puede poner otro número, y la validación de siempre dice qué está mal.
- **Las tarjetas aparecen cuando hacen falta**, como las filas de antes: la del super tie-break, con un set para cada uno.
- **El rival y la instancia van en la franja noche** de arriba ([decisión 181](181-barra-flotante-y-franja-noche-en-la-app.md)).

No cambia nada de lo que se manda ni de cómo se valida.

## Por qué

- **Un resultado típico se carga con toques, sin abrir el teclado**: 6-3 son nueve toques en el mismo lugar de la pantalla.
- **El nombre del rival entra entero**, y el lima dice de un vistazo si el set quedó cargado al revés.

## Qué se resigna

- **La pantalla es más alta**: con tres sets hay que bajar para llegar al botón.
- **Un número alto se carga más rápido escribiéndolo** que con +; por eso el número sigue siendo un campo.
