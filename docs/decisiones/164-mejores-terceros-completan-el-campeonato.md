# 164 — Los mejores terceros pueden completar el Campeonato

**Estado:** aceptada — 29 de noviembre de 2026. Reemplazada en parte por la [179](179-los-mejores-se-llenan-con-los-resultados.md): mientras se juegan las zonas, los mejores se calculan solo entre las zonas con algún resultado.

## Contexto

Con 7 zonas y 2 clasificados por zona, el Campeonato tiene 14 jugadores. Hasta ahora el cuadro de 16 se completaba con 2 byes ([decisión 023](023-byes-sin-partido.md)).

POLENTA, el circuito con el que se valida el sistema, no lo hace así. En su planilla real (Verano 2026, Tercera, 7 zonas de 4) completa el Campeonato a 16 con los **2 mejores terceros**, y los terceros y cuartos que quedan, 12 jugadores, van al cuadro consuelo. Con la regla de antes, los dos mejores terceros jugaban el consuelo, y la Tercera de POLENTA no se podía jugar como la juegan.

La regla sale de la planilla, no del reglamento escrito: está en las preguntas pendientes para el organizador ([README](../README.md)).

## Opciones consideradas

A. **Un parámetro del torneo, apagado por defecto.** Quien lo enciende completa el Campeonato con los mejores del puesto siguiente.

B. **Una regla fija para todos los circuitos.**
   - En contra: cambia lo que pasa hoy en los circuitos que usan byes. Y [07-configurabilidad.md](../07-configurabilidad.md) pide que sea configurable lo que varía entre circuitos.

C. **No cambiar los cuadros.**
   - En contra: la Tercera de POLENTA, que es el caso de validación, no se podía jugar como la juegan, porque Martinez y Daher iban al consuelo.

## Decisión

Opción A. `Torneo.completarCampeonato`, apagado por defecto, se elige en *Nuevo torneo*, en Formato.

Encendido:

- Si `zonas × clasificanPorGrupo` ya es potencia de 2, no cambia nada.
- Si no, el Campeonato se completa hasta la potencia de 2 siguiente con los mejores del puesto `clasificanPorGrupo + 1`, comparados entre zonas con la cascada de siempre ([decisión 018](018-comparar-zonas-de-distinto-tamano.md)).
- Si los de ese puesto no alcanzan para llenar el cuadro (5 zonas: 10 + 5 = 15 de 16), entran todos y los lugares que faltan son byes, como hasta ahora.
- En la siembra del Campeonato, los que entran así van después de todos los del puesto `clasificanPorGrupo`, en el orden de la comparación.
- Los de ese puesto que no entran van al consuelo, sembrados antes que los del puesto siguiente. Sin consuelo, quedan afuera.
- La pantalla solo ofrece el interruptor cuando hace falta: los clasificados no son potencia de 2 y existe un puesto siguiente.

En la Tercera de POLENTA queda así: Campeonato con 14 + 2 = 16, sin byes; consuelo con los 5 terceros restantes y los 7 cuartos, 12 en total, con 4 byes para los mejores sembrados.

## Cómo se muestran durante las zonas

Los cuadros se arman al cerrar las zonas, pero la página pública, el tablero y la app muestran antes a quién va cada uno. Con la regla nueva, saber quiénes son los mejores terceros depende de los resultados de todas las zonas.

A. **Calcularlo en vivo, con los resultados del momento (la elegida).** Los N mejores del puesto siguiente llevan `destino: campeonato` y `porMejorTercero` en su fila, y la pestaña Zonas suma la tabla «Mejores terceros», en el orden de la comparación entre zonas. Es lo que POLENTA ya publica en su planilla.
   - Se usa la misma función que arma los cuadros (`mejoresDelPuestoSiguiente` en `cuadros.ts`): si los resultados no cambian, lo que se ve es lo que pasa al cerrar las zonas.

B. **Marcar a todos los terceros como «pelea un lugar», sin decir quién.**
   - En contra: no dice lo que el circuito mira, que es quién está adentro hoy.

C. **Dejarlo como estaba, con los terceros yendo al consuelo.**
   - En contra: la página pública contradecía a los cuadros que se armaban al cerrar.

Como el destino ya viaja en cada fila, la app no cambia: lee `destino` de la API y muestra a los mejores terceros como clasificados.

## Por qué

- **Es lo que hace el circuito que validamos**, y a los demás no les cambia nada: apagado, todo sigue como en la decisión 023.
- **Es una sola regla en un solo lugar.** `siembrasDeLosCuadros` arma las siembras al cerrar las zonas y también decide si una corrección de resultados cambia los cuadros ([decisión 028](028-correccion-de-resultados.md)): las dos quedan alineadas sin tocar la corrección.
- **Los que sobran en el puesto siguiente no se pierden:** el consuelo los recibe antes que a los del puesto de abajo, como ya pasaba con los puestos.

## Qué se resigna

- **Un campo más en *Nuevo torneo*.** Solo aparece cuando hace falta.
- **La regla sale de la planilla de POLENTA y no del reglamento escrito.** Hay que confirmarla con el organizador, y también cómo arman el consuelo cuando quedan 12.
- **Si los del puesto siguiente no alcanzan, sigue habiendo byes.** La decisión 023 sigue valiendo para los lugares que no se completan.
- **La marca de un tercero puede cambiar mientras se juegan las zonas**, con resultados de otras zonas que no son la suya. Recién con las zonas cerradas queda fija.
