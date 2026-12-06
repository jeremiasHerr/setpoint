# 202 — La app vuelve al círculo de Android al tirar para actualizar

**Estado:** aceptada — 6 de diciembre de 2026. Reemplaza a la [201](201-el-pago-vuelve-al-aro.md) y en parte a la [199](199-la-pelota-en-las-esperas-largas.md): la pelota que pica sale de la app y vuelve a *Confirmando el pago* en la web.

## Contexto

La [199](199-la-pelota-en-las-esperas-largas.md) puso la pelota que pica en tres esperas: *Importar planilla* y *Confirmando el pago* en la web, y en la app al tirar para actualizar. Al probar el APK, el grupo pidió sacar la pelota del celular y volver a lo que había. La [201](201-el-pago-vuelve-al-aro.md) la sacó de *Confirmando el pago*, que era otra pantalla: el pedido era para la app.

## Opciones consideradas

1. **El círculo de Android, como antes de la 199.**
   - En contra: es el dibujo del sistema, sin nada del circuito.
2. **Un aro propio, gris con un arco lima, arriba sobre la franja noche**, donde picaba la pelota.
   - En contra: como la pelota, aparece recién al soltar, y es un dibujo más que mantener.

## Decisión

Opción 1, la que eligió el grupo.

- **En la app**, tirar para actualizar vuelve a usar el `RefreshControl` de Android sin cambios, en las once pantallas. Se borran la pelota de la app y lo que la ponía arriba de la pantalla.
- **En la web**, *Confirmando el pago* vuelve a la pelota que pica, como dejó la 199. *Importar planilla* sigue igual.

## Por qué

- **Es lo que se espera en un celular**: el círculo baja mientras se tira, así se ve que el gesto funciona antes de soltar, y lo dibuja el sistema.
- **La 201 cambió la pantalla equivocada**, y vuelve como estaba.

## Qué se resigna

- **La app no tiene la pelota en ninguna espera**; la web la tiene en la planilla y en el pago.
- **Llega con el próximo APK.**
