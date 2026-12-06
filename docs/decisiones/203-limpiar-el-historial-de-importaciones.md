# 203 — Limpiar el historial de importaciones

**Estado:** aceptada — 6 de diciembre de 2026. Completa la [171](171-historial-de-importaciones.md).

## Contexto

La sección «Importaciones» de *Jugadores* ([decisión 171](171-historial-de-importaciones.md)) lista las últimas 10. Al probar la importación, la lista se llena de intentos que no sirven: la misma planilla con error tres veces, descartadas, lecturas que quedaron en revisión. No había forma de sacarlas, y empujaban fuera de la lista a las que sí importan.

Una importación aplicada o confirmada es distinta: ya creó jugadores, puntos o torneos, y su fila es lo único que permite deshacerla ([decisión 118](118-importacion-por-excepcion.md)). Si se borra, lo que creó queda en el circuito, porque el schema deja sus referencias en null, pero ya no se puede deshacer.

## Opciones consideradas

1. **Borrar solo las que no dejaron nada en el circuito**: en revisión, descartadas, con error y deshechas.
   - En contra: una confirmada vieja no sale nunca de la lista.
2. **Borrar cualquiera, solo de la lista**: lo que creó queda.
   - En contra: una aplicada borrada ya no se puede deshacer, y nada en la pantalla lo diría después.
3. **Borrar cualquiera, deshaciendo primero las aplicadas.**
   - En contra: «Limpiar el historial» podría vaciar de una vez el ranking importado, con un botón que parece de orden.

## Decisión

Opción 1, la que eligió el grupo.

- **Cada fila que se puede borrar tiene una X** a la derecha de «Abrir». Borra al toque; la que está en revisión pide confirmar antes, porque se pierde lo que faltaba revisar. En las confirmadas y aplicadas, en su lugar queda un hueco, para que los «Abrir» sigan alineados.
- **«Limpiar el historial»**, arriba a la derecha de la sección, borra todas las que no dejaron nada, también las que no entran entre las 10, con el modal de siempre ([decisión 096](096-confirmar-lo-que-no-se-deshace.md)). Aparece solo si hay alguna para borrar.
- **La API** suma `DELETE /importaciones` y `DELETE /importaciones/:id`; la segunda responde `409 IMPORTACION_CON_EFECTO` con una aplicada sin deshacer. Las dos filtran por organización.

## Por qué

- **No se pierde nada del circuito ni la posibilidad de deshacer.** Lo que se borra es una lectura que nunca entró, o una que ya se deshizo.
- **La regla es una sola** para la X, la limpieza y la API: aplicada y sin deshacer, queda.

## Qué se resigna

- **Una importación confirmada queda en la lista** hasta que la empujen 10 más nuevas.
- **Borrar no se deshace**: para volver a ver una lectura borrada hay que subir la planilla otra vez.
