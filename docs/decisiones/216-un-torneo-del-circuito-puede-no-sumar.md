# 216 — Un torneo del circuito puede no sumar al ranking, si se elige

**Estado:** aceptada — 7 de diciembre de 2026. Reemplaza en parte a la [decisión 207](207-el-torneo-del-circuito-suma-al-ranking.md).

## Contexto

El organizador de POLENTA confirmó que el Master no suma puntos al ranking, pero se siembra con él: es un torneo de Segunda, para los jugadores de Segunda, y los cabezas de serie salen del ranking de Segunda.

Con la [decisión 207](207-el-torneo-del-circuito-suma-al-ranking.md), un torneo del circuito con el ranking prendido no se publicaba sin un torneo del calendario, y el que no suma tenía que ser suelto. Pero el suelto es ajeno al circuito ([decisión 089](089-torneo-suelto-ajeno-al-circuito.md)): se juega en una categoría propia, "General", que no tiene ranking. El Master 26 de Segunda se armó así, y su siembra salió al azar: el primer cabeza de serie fue uno de los dos últimos del ranking de Segunda entre los inscriptos. La 207 ya lo anotaba como lo que se resignaba: "un torneo con las categorías del circuito que no suma al ranking".

Un torneo del circuito sin torneo del calendario ya hacía lo que pide el Master: el sorteo lo siembra con el ranking de su categoría, y el cierre da puntos solo si tiene torneo del calendario. Lo que faltaba era poder publicarlo así.

## Opciones consideradas

1. **Un torneo del circuito puede no sumar, si se elige.** La lista de torneos del calendario suma "Ninguno: no suma puntos". Nada viene elegido, como en la 207.
   - En contra: deshace en parte la 207, y vuelve el riesgo de que no sume por error, aunque ya no venga elegido.
2. **El torneo suelto elige con qué ranking se siembra.**
   - En contra: el suelto deja de ser ajeno al circuito, y se puede anotar alguien de otra categoría, que en ese ranking tiene 0.
3. **Un botón en el orden de siembra a mano que lo llene con el ranking de una categoría.**
   - En contra: es una vuelta en cada Master, y el torneo sigue sin decir en ningún lado de qué categoría es.

## Decisión

La opción 1, elegida por el grupo.

- En *Nuevo torneo*, con el ranking prendido, el campo "Torneo del calendario" de un torneo del circuito ofrece al final "Ninguno: no suma puntos". Elegido, debajo dice que se siembra con el ranking de su categoría y no le da puntos a nadie.
- El campo sigue arrancando en "Elegí el torneo del calendario", y publicar sin elegir nada sigue devolviendo "Elegí a qué torneo del calendario suma".
- El torneo guarda que se eligió no sumar (`Torneo.sumaAlRanking`). Hace falta porque un borrador sin torneo del calendario puede ser uno que todavía no lo eligió, que no se publica.
- Los torneos del circuito ya publicados sin torneo del calendario, en un circuito con ranking, quedan marcados como que no suman: es lo que ya pasaba con ellos.
- La descripción de "Del circuito" pasa de "Suma al ranking" a "Se siembra con el ranking", que vale para los dos casos.

## Por qué

- **Es lo que el Master es:** un torneo de una categoría del circuito, solo para los de esa categoría, sembrado con su ranking y sin puntos. Como suelto, perdía la categoría y con ella la siembra.
- **La 207 sigue cumpliéndose en lo importante:** que no sume es una elección, no lo que queda por no tocar el campo.
- **No hay lógica nueva de sorteo ni de cierre:** solo cambian la regla de publicar y el formulario.

## Qué se resigna

- **Un campo y una migración** en `Torneo`.
- **Volver a tener en la lista una opción que no es un torneo del calendario,** que era una de las críticas que llevaron a la 207. Va al final y dice qué hace.
