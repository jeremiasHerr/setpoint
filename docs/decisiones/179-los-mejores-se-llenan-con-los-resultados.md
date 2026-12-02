# 179 — Los mejores y las zonas se llenan con los resultados

**Estado:** aceptada — 2 de diciembre de 2026. Reemplaza en parte a la [decisión 164](164-mejores-terceros-completan-el-campeonato.md): cómo se muestran los mejores del puesto siguiente mientras se juegan las zonas. Cómo se arma el Campeonato al cerrarlas no cambia.

## Contexto

Con `completarCampeonato` encendido, la página en vivo mostraba «Mejores terceros» desde antes del primer partido: todas las filas en 0-0, en el orden del ranking, con los dos primeros marcados como los que entran. Cada zona decía además «Fernández está clasificando a Campeonato. Sack, por ahora, como el mejor segundo. Fontaine queda afuera.» sin que nadie hubiera jugado. Era un orden de siembra presentado como si fuera un resultado, y el circuito lo leía como tal.

## Opciones consideradas

1. **Ocultar la tabla hasta el primer resultado.**
   - En contra: al principio no se ve cómo se completa el Campeonato, que es justo lo que el circuito quiere saber de su regla.
2. **Mostrar todas las filas con guiones, sin marcar quién entra.**
   - En contra: el orden de la lista seguiría saliendo del ranking, que es lo que molestaba.
3. **La tabla se ve desde el principio, vacía, y cada zona suma su fila cuando tiene un resultado.** La elegida.

## Decisión

Opción 3.

- **La tabla de mejores** muestra «Se llena con los resultados de las zonas.» mientras ninguna zona tiene un resultado. Cada zona suma su segundo o tercero del momento recién cuando tiene al menos un partido de zona con resultado: jugado, W.O., abandono o doble W.O. Quién entra al Campeonato se calcula solo entre esas zonas; los lugares que hay (`entran`) siguen siendo los del formato.
- **Una zona sin resultados no dice quién clasifica**: sin el punto ni la negrita, y en lugar de «X está clasificando…» dice «Todavía no se jugó ningún partido de la zona.». Vale para la página en vivo y para el tablero de la organización.
- **La regla vive en la API**: `mejoresDelPuestoSiguiente` recibe `soloConResultados`, que usan solo las vistas (`mejoresEnVivo` y las posiciones). El armado de los cuadros (`siembrasDeLosCuadros`) no lo usa, y con las zonas cerradas, donde todas tienen resultados, da lo mismo que antes. La web solo decide, con `zonaConResultados` de `packages/shared`, si una zona muestra su corte.
- **Arreglo de texto:** con 1 clasificado por zona decía «Los 1 primeros de cada zona y el mejor segundo van…»; ahora «El primero de cada zona y el mejor segundo van…».

## Por qué

- **No se muestra como resultado lo que es un sorteo.** Antes del primer partido no hay nadie «clasificando».
- **La tabla explica la regla desde el principio** y se llena sola, sin que la organización haga nada.
- **Un solo lugar para la cuenta**, la misma función que arma los cuadros, con un parámetro: no hay dos cálculos que se desalineen.

## Qué se resigna

- **Con pocas zonas jugadas, la tabla compara pocas filas**, y un segundo o tercero puede «entrar» con un solo partido jugado.
- **La app móvil sigue mostrando el corte de la zona desde antes del primer partido**, hasta el próximo APK.
